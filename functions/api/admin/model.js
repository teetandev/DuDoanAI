import { requireAdmin } from "../../../lib/auth.js";
import { getModelInfo, hasDatabase, updateModelParams } from "../../../lib/db.js";
import {
  jsonResponse,
  readJsonBody,
  validateModelParams,
} from "../../../lib/validation.js";

export async function onRequestGet(context) {
  if (!(await requireAdmin(context.request, context.env))) {
    return jsonResponse({ error: "Chưa đăng nhập hoặc phiên đã hết hạn." }, 401);
  }

  try {
    const info = await getModelInfo(context.env);
    return jsonResponse(info, 200);
  } catch (err) {
    return jsonResponse(
      { error: "Không thể đọc tham số mô hình.", detail: String(err?.message || err) },
      500
    );
  }
}

export async function onRequestPut(context) {
  if (!(await requireAdmin(context.request, context.env))) {
    return jsonResponse({ error: "Chưa đăng nhập hoặc phiên đã hết hạn." }, 401);
  }

  if (!hasDatabase(context.env)) {
    return jsonResponse(
      {
        error:
          "Chưa gắn Cloudflare D1 (binding tên DB). Hãy tạo D1 database và gắn binding DB trong Cloudflare Pages Settings.",
      },
      503
    );
  }

  const body = await readJsonBody(context.request);
  const validated = validateModelParams(body);
  if (validated.error) {
    return jsonResponse({ error: validated.error }, 400);
  }

  try {
    const updated = await updateModelParams(
      context.env,
      validated.value.a,
      validated.value.b
    );
    return jsonResponse(
      {
        ok: true,
        message: "Đã cập nhật tham số a và b mới thành công!",
        ...updated,
      },
      200
    );
  } catch (err) {
    return jsonResponse(
      { error: "Lỗi khi lưu tham số mới.", detail: String(err?.message || err) },
      500
    );
  }
}
