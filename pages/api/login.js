import { signAdminToken, setAdminCookie } from "@/lib/auth";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { username, password } = req.body || {};
  const validUsername = process.env.ADMIN_USERNAME;
  const validPassword = process.env.ADMIN_PASSWORD;

  if (!validUsername || !validPassword) {
    return res.status(500).json({ error: "Admin login is not configured." });
  }

  if (username !== validUsername || password !== validPassword) {
    return res.status(401).json({ error: "Invalid admin credentials." });
  }

  const token = signAdminToken();
  setAdminCookie(res, token);
  return res.status(200).json({ ok: true });
}
