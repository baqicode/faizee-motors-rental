import { Request, Response } from "express";
import crypto from "crypto";

const ADMIN_EMAIL = process.env["ADMIN_EMAIL"] ?? "faizeemotors@gmail.com";
const ADMIN_PASSWORD = process.env["ADMIN_PASSWORD"] ?? "faizee2025";
const SESSION_SECRET = process.env["SESSION_SECRET"] ?? "dev-secret-change-me";

const activeSessions = new Map<string, { email: string; createdAt: number }>();

export function validateAdminCredentials(email: string, password: string): boolean {
  return email === ADMIN_EMAIL && password === ADMIN_PASSWORD;
}

export function createSession(email: string): string {
  const token = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(`${email}:${Date.now()}:${Math.random()}`)
    .digest("hex");
  activeSessions.set(token, { email, createdAt: Date.now() });
  return token;
}

export function getSessionEmail(token: string): string | null {
  const session = activeSessions.get(token);
  if (!session) return null;
  const oneDay = 24 * 60 * 60 * 1000;
  if (Date.now() - session.createdAt > oneDay) {
    activeSessions.delete(token);
    return null;
  }
  return session.email;
}

export function destroySession(token: string): void {
  activeSessions.delete(token);
}

export function getSessionToken(req: Request): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/session=([^;]+)/);
  return match ? (match[1] ?? null) : null;
}

export function requireAuth(req: Request, res: Response): string | null {
  const token = getSessionToken(req);
  if (!token) return null;
  return getSessionEmail(token);
}
