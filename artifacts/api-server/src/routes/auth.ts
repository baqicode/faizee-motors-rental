import { Router } from "express";
import { validateAdminCredentials, createSession, destroySession, requireAuth, getSessionToken } from "../lib/session";
import { LoginBody } from "@workspace/api-zod";

const router = Router();

router.post("/auth/login", (req, res) => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const { email, password } = parsed.data;
  if (!validateAdminCredentials(email, password)) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const token = createSession(email);
  res.setHeader(
    "Set-Cookie",
    `session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=86400`
  );
  res.json({ success: true, user: { id: 1, email } });
});

router.get("/auth/me", (req, res) => {
  const email = requireAuth(req, res);
  if (!email) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  res.json({ id: 1, email });
});

router.post("/auth/logout", (req, res) => {
  const token = getSessionToken(req);
  if (token) destroySession(token);
  res.setHeader(
    "Set-Cookie",
    `session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`
  );
  res.json({ success: true, message: "Logged out" });
});

export default router;
