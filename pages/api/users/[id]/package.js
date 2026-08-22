import dbConnect from "@/lib/dbConnect";
import User from "@/models/User";
import { isAdminRequest } from "@/lib/auth";
import { PACKAGES } from "@/lib/packages";

export default async function handler(req, res) {
  if (!isAdminRequest(req)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  if (req.method !== "PUT") {
    res.setHeader("Allow", ["PUT"]);
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id } = req.query;
  const { packageId, totalMocks } = req.body || {};

  const pkg = PACKAGES.find((p) => p.id === packageId);
  if (!pkg) {
    return res.status(400).json({ error: "Unknown package." });
  }

  const newTotal = totalMocks === undefined ? pkg.defaultMocks : Number(totalMocks);
  if (!Number.isInteger(newTotal) || newTotal < 0) {
    return res.status(400).json({ error: "Mock count must be a non-negative whole number." });
  }

  try {
    await dbConnect();
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    const existing = user.mocks || [];
    const changingPackage = user.package?.packageId && user.package.packageId !== pkg.id;
    let mocks;

    if (newTotal >= existing.length && !changingPackage) {
      // Grow (or first assignment): keep every existing mock untouched. This
      // alone is the "Tactical Expansion top-up" mechanism — re-assigning
      // the same package with a larger count just appends pending mocks.
      const additions = [];
      for (let n = existing.length + 1; n <= newTotal; n++) {
        additions.push({ number: n, status: "pending", answers: [], mentorAlert: { triggered: false, reason: "" } });
      }
      mocks = [...existing, ...additions];
    } else {
      // Shrinking the count, or switching to a different package entirely:
      // both can silently discard a student's uploaded photo or analyzed
      // diagnostic, so only allow it if nothing beyond "pending" is at risk.
      const atRisk = changingPackage ? existing : existing.filter((m) => m.number > newTotal);
      const touched = atRisk.find((m) => m.status !== "pending");
      if (touched) {
        return res.status(409).json({
          error: `Can't reassign — mock #${touched.number} already has ${touched.status} progress. Remove that progress first if you're sure.`,
        });
      }
      mocks = changingPackage
        ? Array.from({ length: newTotal }, (_, i) => ({
            number: i + 1,
            status: "pending",
            answers: [],
            mentorAlert: { triggered: false, reason: "" },
          }))
        : existing.filter((m) => m.number <= newTotal);
    }

    user.package = { packageId: pkg.id, name: pkg.name, totalMocks: newTotal, assignedAt: new Date() };
    user.mocks = mocks;
    await user.save();

    const { passwordHash: _omit, ...safeUser } = user.toObject();
    return res.status(200).json({ user: safeUser });
  } catch (err) {
    console.error("Admin package assignment error:", err);
    return res.status(500).json({ error: "Something went wrong." });
  }
}
