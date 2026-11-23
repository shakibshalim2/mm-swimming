import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

/**
 * Encrypts API keys before they are stored in the database (AES-256-GCM).
 * The key is derived from AUTH_SECRET, so a database dump alone doesn't reveal them.
 * If AUTH_SECRET changes, stored keys can't be read and must be entered again.
 */

function key(): Buffer {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be set (32+ characters)");
  return Buffer.from(hkdfSync("sha256", secret, "mm-swimming", "integration-secrets-v1", 32));
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), data.toString("base64url")].join(".");
}

/** Returns null when empty or unreadable (e.g. AUTH_SECRET was changed). */
export function decryptSecret(stored: string | null | undefined): string | null {
  if (!stored) return null;
  try {
    const [version, iv, tag, data] = stored.split(".");
    if (version !== "v1" || !iv || !tag || !data) return null;
    const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

/** "••••••a1b2": enough to recognise a key without revealing it. */
export function maskSecret(value: string | null): string | null {
  if (!value) return null;
  return value.length <= 4 ? "••••" : `••••••${value.slice(-4)}`;
}
