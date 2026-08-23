import dbConnect from "@/lib/dbConnect";
import User from "@/models/User";
import { isAdminRequest } from "@/lib/auth";
import { QUESTIONS_PER_MOCK } from "@/lib/errorCodes";
import { OPTIONS, buildSealCode, parseSealCode } from "@/lib/mockConfig";

const VALID = new Set(OPTIONS);

/**
 * Parses a pasted answer key.
 *
 * Accepts the shapes a mentor actually produces when copying a key off paper:
 * a bare run of letters, or one-per-line, or comma/space separated, with or
 * without "12." question numbers in front. Rejecting a paste because of a
 * stray separator would just push people into editing text by hand.
 */
export function parseAnswerKey(raw) {
  if (typeof raw !== "string") return { error: "Answer key must be text." };
  const cleaned = raw.toUpperCase().replace(/\d+\s*[.):]/g, " ");
  const letters = cleaned.match(/[ABCD]/g) || [];
  if (letters.length !== QUESTIONS_PER_MOCK) {
    return {
      error: `Expected ${QUESTIONS_PER_MOCK} answers, found ${letters.length}. Every question needs one of A, B, C or D.`,
    };
  }
  return { key: letters.map((correct, i) => ({ q: i + 1, correct })) };
}

export default async function handler(req, res) {
  if (!isAdminRequest(req)) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  if (req.method !== "PUT") {
    res.setHeader("Allow", ["PUT"]);
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id } = req.query;
  const { mockNumber, sealToken, answerKey } = req.body || {};

  if (!Number.isInteger(mockNumber) || mockNumber < 1) {
    return res.status(400).json({ error: "A valid mock number is required." });
  }
  if (sealToken === undefined && answerKey === undefined) {
    return res.status(400).json({ error: "Nothing to update." });
  }

  const update = {};

  if (sealToken !== undefined) {
    const token = String(sealToken).trim().toUpperCase();
    if (token && !/^[A-Z0-9]{4,16}$/.test(token)) {
      return res.status(400).json({
        error: "Seal token must be 4–16 letters or digits. It is the part printed after the mock number.",
      });
    }
    const full = token ? buildSealCode(mockNumber, token) : "";
    // Round-trip what we are about to store: a code the student's scanner
    // cannot parse would be discovered only when they are sitting down to
    // start the mock with a booklet in their hand.
    if (full && !parseSealCode(full)) {
      return res.status(400).json({ error: "That seal token produces a code the scanner cannot read." });
    }
    update["mocks.$[elem].sealCode"] = full;
  }

  if (answerKey !== undefined) {
    if (answerKey === null || answerKey === "") {
      update["mocks.$[elem].answerKey"] = [];
    } else {
      const parsed = parseAnswerKey(answerKey);
      if (parsed.error) return res.status(400).json({ error: parsed.error });
      if (!parsed.key.every((k) => VALID.has(k.correct))) {
        return res.status(400).json({ error: "Answer key may only contain A, B, C or D." });
      }
      update["mocks.$[elem].answerKey"] = parsed.key;
    }
  }

  try {
    await dbConnect();
    const existing = await User.findById(id).select("mocks");
    if (!existing) return res.status(404).json({ error: "User not found." });

    const mock = existing.mocks?.find((m) => m.number === mockNumber);
    if (!mock) return res.status(404).json({ error: "That mock is not assigned to this student." });

    // A closed mock is the student's permanent record. Changing the key under
    // it would silently invalidate a diagnostic that has already been acted on.
    if (mock.locked || mock.status === "analyzed") {
      return res.status(409).json({
        error: "This mock is closed. Its answer key and seal can no longer be changed.",
      });
    }
    if (answerKey !== undefined && mock.status === "uploaded") {
      return res.status(409).json({
        error:
          "This sheet has already been scored against the current key. Changing it now would leave the student's results out of step.",
      });
    }
    if (sealToken !== undefined && mock.status !== "pending") {
      return res.status(409).json({
        error: "This mock has already been started, so its seal cannot be changed.",
      });
    }

    const user = await User.findOneAndUpdate(
      { _id: id, "mocks.number": mockNumber },
      { $set: update },
      { new: true, arrayFilters: [{ "elem.number": mockNumber }] }
    ).select("-passwordHash");

    return res.status(200).json({ user });
  } catch (err) {
    console.error("Mock update error:", err);
    return res.status(500).json({ error: "Something went wrong." });
  }
}
