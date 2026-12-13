import { requireAdmin } from "../../../../lib/auth.js";
import { deleteSubmission, hasDatabase } from "../../../../lib/db.js";
import { jsonResponse } from "../../../../lib/validation.js";

export async function onRequestDelete(context) {
  if (!(await requireAdmin(context.request, context.env))) {
    return jsonResponse({ error: "Chưa đăng nhập hoặc phiên đã hết hạn." }, 401);
  }

  if (!hasDatabase(context.env)) {
    return jsonResponse(
      { error: "Chưa kết nối Cloudflare D1 (binding tên DB)." },
      503
    );
  }

  const rawId = context.params?.id;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return jsonResponse({ error: "ID dữ liệu không hợp lệ." }, 400);
  }

  try {
    const deleted = await deleteSubmission(context.env, id);
    if (!deleted) {
      return jsonResponse({ error: "Không tìm thấy dòng dữ liệu cần xóa." }, 404);
    }
    return jsonResponse({ ok: true, id }, 200);
  } catch (err) {
    return jsonResponse(
      { error: "Không thể xóa dữ liệu.", detail: String(err?.message || err) },
      500
    );
  }
}
