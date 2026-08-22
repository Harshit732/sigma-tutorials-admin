import bcrypt from "bcryptjs";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/User";
import { isAdminRequest } from "@/lib/auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// A "+" country code (1-3 digits) followed by exactly 10 digits, e.g. +919876543210.
const PHONE_RE = /^\+\d{1,3}\d{10}$/;

export default async function handler(req, res) {
  if (!isAdminRequest(req)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    await dbConnect();

    if (req.method === "GET") {
      const users = await User.find().select("-passwordHash").sort({ createdAt: -1 });
      return res.status(200).json({ users });
    }

    if (req.method === "POST") {
      const { firstName, lastName, email, phone, dob, password, approved } = req.body || {};

      if (!firstName || !lastName || !email || !phone || !dob || !password) {
        return res.status(400).json({ error: "All fields are required." });
      }
      if (!EMAIL_RE.test(email)) {
        return res.status(400).json({ error: "Enter a valid email address." });
      }
      if (!PHONE_RE.test(phone)) {
        return res.status(400).json({ error: "Enter a valid phone number (country code + 10 digits)." });
      }
      if (String(password).length < 8) {
        return res.status(400).json({ error: "Password must be at least 8 characters." });
      }

      const existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) {
        return res.status(409).json({ error: "A student with this email already exists." });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await User.create({
        firstName,
        lastName,
        email: email.toLowerCase(),
        phone,
        dob: new Date(dob),
        passwordHash,
        approved: approved !== false,
      });

      const { passwordHash: _omit, ...safeUser } = user.toObject();
      return res.status(201).json({ user: safeUser });
    }

    res.setHeader("Allow", ["GET", "POST"]);
    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    console.error("Admin users error:", err);
    return res.status(500).json({ error: "Something went wrong." });
  }
}
