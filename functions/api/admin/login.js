import { createAdminToken, verifyPassword } from "../../../lib/auth.js";
import { jsonResponse, readJsonBody } from "../../../lib/validation.js";

export async function onRequestPost(context) {
  const body = await readJsonBody(context.request);
  const password = body && typeof body.password === "string" ? body.password : "";

  if (!verifyPassword(password, context.env)) {
    return jsonResponse({ error: "Mật khẩu quản trị không chính xác." }, 401);
  }

  const token = await createAdminToken(context.env);
  return jsonResponse({ ok: true, token }, 200);
}
