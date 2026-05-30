import crypto from "node:crypto";
import bcrypt from "bcryptjs";

const KEY_LENGTH = 64;
const BCRYPT_ROUNDS = 12;

export async function hashPassword(password: string) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

async function verifyLegacyScryptPassword(password: string, storedHash: string) {
  const [storedSalt, hash] = storedHash.split(":");
  if (!storedSalt || !hash) return false;

  const derivedKey = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(password, storedSalt, KEY_LENGTH, (error, key) => {
      if (error) reject(error);
      else resolve(key as Buffer);
    });
  });

  const storedKey = Buffer.from(hash, "hex");
  if (storedKey.length !== derivedKey.length) return false;

  return crypto.timingSafeEqual(storedKey, derivedKey);
}

export async function verifyPassword(password: string, storedHash: string) {
  if (storedHash.startsWith("$2a$") || storedHash.startsWith("$2b$") || storedHash.startsWith("$2y$")) {
    return bcrypt.compare(password, storedHash);
  }

  return verifyLegacyScryptPassword(password, storedHash);
}
