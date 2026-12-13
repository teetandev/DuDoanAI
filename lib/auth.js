const DEFAULT_ADMIN_PASSWORD = "teetan1402";
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

export function getAdminPassword(env) {
  const configured = env && typeof env.ADMIN_PASSWORD === "string"
    ? env.ADMIN_PASSWORD.trim()
    : "";
  return configured || DEFAULT_ADMIN_PASSWORD;
}

function toBase64Url(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/")
    + "=".repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function timingSafeEqual(aBytes, bBytes) {
  if (aBytes.length !== bBytes.length) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

export function verifyPassword(inputPassword, env) {
  if (typeof inputPassword !== "string") return false;
  const encoder = new TextEncoder();
  return timingSafeEqual(
    encoder.encode(inputPassword),
    encoder.encode(getAdminPassword(env))
  );
}

async function signPayload(payloadB64, secret) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(`teetan-admin-v1:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadB64));
  return new Uint8Array(sig);
}

export async function createAdminToken(env, now = Date.now()) {
  const payload = JSON.stringify({
    role: "admin",
    iat: now,
    exp: now + TOKEN_TTL_MS,
  });
  const payloadB64 = toBase64Url(new TextEncoder().encode(payload));
  const sigBytes = await signPayload(payloadB64, getAdminPassword(env));
  return `${payloadB64}.${toBase64Url(sigBytes)}`;
}

export async function verifyAdminToken(token, env, now = Date.now()) {
  if (typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  try {
    const expectedSig = await signPayload(payloadB64, getAdminPassword(env));
    const actualSig = fromBase64Url(sigB64);
    if (!timingSafeEqual(expectedSig, actualSig)) return false;

    const payloadJson = new TextDecoder().decode(fromBase64Url(payloadB64));
    const payload = JSON.parse(payloadJson);
    if (!payload || payload.role !== "admin" || typeof payload.exp !== "number") {
      return false;
    }
    return payload.exp > now;
  } catch {
    return false;
  }
}

export async function requireAdmin(request, env) {
  const authHeader = request.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return false;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  return verifyAdminToken(token, env);
}
