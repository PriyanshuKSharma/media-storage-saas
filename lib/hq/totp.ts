import crypto from "crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const BACKUP_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function getEncryptionKey(): Buffer {
  const seed =
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "nebula-hq-dev-session-secret-change-in-vercel";
  return crypto.createHash("sha256").update(`totp-enc:${seed}`).digest();
}

export function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";

  for (let i = 0; i < buffer.length; i += 1) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function base32Decode(encoded: string): Buffer {
  const clean = encoded.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (let i = 0; i < clean.length; i += 1) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpSecret(byteLength = 20): string {
  return base32Encode(crypto.randomBytes(byteLength));
}

export function buildOtpAuthUri(
  email: string,
  secret: string,
  issuer = "Nebula HQ"
): string {
  const label = encodeURIComponent(`${issuer}:${email}`);
  const encodedIssuer = encodeURIComponent(issuer);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=30`;
}

function hotp(secretBuf: Buffer, counter: number): string {
  const counterBuf = Buffer.alloc(8);
  const high = Math.floor(counter / 0x100000000);
  const low = counter >>> 0;
  counterBuf.writeUInt32BE(high, 0);
  counterBuf.writeUInt32BE(low, 4);

  const hmac = crypto.createHmac("sha1", secretBuf).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, "0");
}

/**
 * Verifies a 6-digit RFC 6238 TOTP code with +/- 1 step (30s) clock drift tolerance.
 */
export function verifyTotpCode(
  secret: string,
  codeInput: string,
  window = 1
): boolean {
  const cleanCode = codeInput.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(cleanCode)) return false;

  const secretBuf = base32Decode(secret);
  const currentStep = Math.floor(Date.now() / 1000 / 30);
  const codeBuf = Buffer.from(cleanCode, "utf8");

  for (let delta = -window; delta <= window; delta += 1) {
    const candidate = hotp(secretBuf, currentStep + delta);
    const candBuf = Buffer.from(candidate, "utf8");
    if (
      codeBuf.length === candBuf.length &&
      crypto.timingSafeEqual(codeBuf, candBuf)
    ) {
      return true;
    }
  }
  return false;
}

export function encryptTotpSecret(secret: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(secret, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `gcm$${iv.toString("hex")}$${tag.toString("hex")}$${encrypted.toString("hex")}`;
}

export function decryptTotpSecret(stored: string): string | null {
  try {
    const parts = stored.split("$");
    if (parts.length !== 4 || parts[0] !== "gcm") return null;
    const [, ivHex, tagHex, dataHex] = parts;
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(ivHex, "hex")
    );
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, "hex")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}

export function generateBackupCodes(count = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const bytes = crypto.randomBytes(8);
    let raw = "";
    for (let j = 0; j < 8; j += 1) {
      raw += BACKUP_ALPHABET[bytes[j] % BACKUP_ALPHABET.length];
    }
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4, 8)}`);
  }
  return codes;
}

export function hashBackupCode(code: string): string {
  const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  return crypto.createHash("sha256").update(`nebula-backup:${normalized}`).digest("hex");
}

export function consumeBackupCode(
  codeInput: string,
  storedHashesJson: string | null | undefined
): { matched: boolean; remainingJson: string } {
  let hashes: string[] = [];
  try {
    const parsed = storedHashesJson ? JSON.parse(storedHashesJson) : [];
    if (Array.isArray(parsed)) hashes = parsed.filter((x) => typeof x === "string");
  } catch {
    hashes = [];
  }

  const target = hashBackupCode(codeInput);
  const idx = hashes.findIndex((h) => {
    const a = Buffer.from(h, "utf8");
    const b = Buffer.from(target, "utf8");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  });

  if (idx === -1) {
    return { matched: false, remainingJson: JSON.stringify(hashes) };
  }

  hashes.splice(idx, 1);
  return { matched: true, remainingJson: JSON.stringify(hashes) };
}
