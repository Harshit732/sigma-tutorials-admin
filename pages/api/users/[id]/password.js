import bcrypt from "bcryptjs";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/User";
import { isAdminRequest } from "@/lib/auth";

export default async function handler(req, res) {
  if (!isAdminRequest(req)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  if (req.method !== "PUT") {
    res.setHeader("Allow", ["PUT"]);
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id } = req.query;
  const { password } = req.body || {};

  if (!password || String(password).length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters." });
  }

  try {
    await dbConnect();
    const passwordHash = await bcrypt.hash(password, 10);
    const updated = await User.findByIdAndUpdate(
      id,
      { passwordHash },
      { new: true }
    ).select("-passwordHash");

    if (!updated) {
      return res.status(404).json({ error: "User not found." });
    }
    return res.status(200).json({ user: updated });
  } catch (err) {
    console.error("Admin reset password error:", err);
    return res.status(500).json({ error: "Something went wrong." });
  }
}
