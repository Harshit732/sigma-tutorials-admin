import dbConnect from "@/lib/dbConnect";
import User from "@/models/User";
import { isAdminRequest } from "@/lib/auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+\d{1,3}\d{10}$/;
const ALLOWED_FIELDS = ["firstName", "lastName", "email", "phone", "dob", "approved", "feedback"];

export default async function handler(req, res) {
  if (!isAdminRequest(req)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { id } = req.query;

  try {
    await dbConnect();

    if (req.method === "PUT") {
      const body = req.body || {};
      const updates = {};

      for (const field of ALLOWED_FIELDS) {
        if (body[field] === undefined) continue;
        if (field === "email" && !EMAIL_RE.test(body.email)) {
          return res.status(400).json({ error: "Enter a valid email address." });
        }
        if (field === "phone" && !PHONE_RE.test(body.phone)) {
          return res.status(400).json({ error: "Enter a valid phone number (country code + 10 digits)." });
        }
        if (field === "dob") {
          updates.dob = new Date(body.dob);
          continue;
        }
        if (field === "email") {
          updates.email = body.email.toLowerCase();
          continue;
        }
        updates[field] = body[field];
      }

      const updated = await User.findByIdAndUpdate(id, updates, {
        new: true,
        runValidators: true,
      }).select("-passwordHash");

      if (!updated) {
        return res.status(404).json({ error: "User not found." });
      }
      return res.status(200).json({ user: updated });
    }

    if (req.method === "DELETE") {
      const deleted = await User.findByIdAndDelete(id);
      if (!deleted) {
        return res.status(404).json({ error: "User not found." });
      }
      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", ["PUT", "DELETE"]);
    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("Admin update/delete user error:", err);
    return res.status(500).json({ error: "Something went wrong." });
  }
}
