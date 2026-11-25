import "server-only";
import { createHmac, hkdfSync, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";
import { prisma } from "@/lib/db";

/**
 * Shop customer login: phone number + one-time SMS code. No passwords.
 * Session = signed cookie with its own key (derived from AUTH_SECRET with a different label than
 * the admin session), so a customer token can never be used as an admin token.
 */

export const CUSTOMER_COOKIE = "mm_customer_session";
const SESSION_DAYS = 30;
export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

function secret(): string {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET must be set (32+ characters)");
  return s;
}

const sessionKey = () => new Uint8Array(hkdfSync("sha256", secret(), "mm-swimming", "customer-session-v1", 32));

export function newOtpCode(): string {
  return String(randomInt(100000, 1000000));
}

/** HMAC of phone + code: the database never holds a usable code. */
export function hashOtp(phone: string, code: string): string {
  return createHmac("sha256", secret()).update(`otp:${phone}:${code}`).digest("base64url");
}

export function otpMatches(phone: string, code: string, storedHash: string): boolean {
  const a = Buffer.from(hashOtp(phone, code));
  const b = Buffer.from(storedHash);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function createCustomerSession(customerId: number, version: number) {
  const token = await new SignJWT({ sub: String(customerId), v: version })
    .setProtectedHeader({ alg: "HS256" })
    .setAudience("customer")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(sessionKey());
  (await cookies()).set(CUSTOMER_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "true",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function deleteCustomerSession() {
  (await cookies()).delete(CUSTOMER_COOKIE);
}

export type CurrentCustomer = { id: number; phone: string; name: string };

/** The logged-in shop customer, or null. */
export async function getCurrentCustomer(): Promise<CurrentCustomer | null> {
  const token = (await cookies()).get(CUSTOMER_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, sessionKey(), { algorithms: ["HS256"], audience: "customer" });
    const id = Number(payload.sub);
    const v = Number(payload.v);
    if (!Number.isInteger(id) || !Number.isInteger(v)) return null;
    const c = await prisma.customer.findUnique({ where: { id }, select: { id: true, phone: true, name: true, sessionVersion: true } });
    return c && c.sessionVersion === v ? { id: c.id, phone: c.phone, name: c.name } : null;
  } catch {
    return null;
  }
}

/** Makes (or updates the name of) the account for an order's phone number. */
export async function ensureCustomer(phone: string, name: string) {
  const clean = name.trim().slice(0, 100) || "Customer";
  return prisma.customer.upsert({ where: { phone }, create: { phone, name: clean }, update: { name: clean } });
}
