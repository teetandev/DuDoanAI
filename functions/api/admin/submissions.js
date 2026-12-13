import { requireAdmin } from "../../../lib/auth.js";
import {
  createSubmission,
  hasDatabase,
  listSubmissions,
} from "../../../lib/db.js";
import {
  jsonResponse,
  readJsonBody,
  validateSubmissionInput,
} from "../../../lib/validation.js";

export async function onRequestGet(context) {
  if (!(await requireAdmin(context.request, context.env))) {
    return jsonResponse({ error: "Chưa đăng nhập hoặc phiên đã hết hạn." }, 401);
  }

  if (!hasDatabase(context.env)) {
    return jsonResponse(
      {
        submissions: [],
        count: 0,
        db_connected: false,
      },
      200
    );
  }

  try {
    const submissions = await listSubmissions(context.env);
    return jsonResponse(
      {
        submissions,
        count: submissions.length,
        db_connected: true,
      },
      200
    );
  } catch (err) {
    return jsonResponse(
      { error: "Không thể tải danh sách dữ liệu.", detail: String(err?.message || err) },
      500
    );
  }
}

export async function onRequestPost(context) {
  if (!(await requireAdmin(context.request, context.env))) {
    return jsonResponse({ error: "Chưa đăng nhập hoặc phiên đã hết hạn." }, 401);
  }

  if (!hasDatabase(context.env)) {
    return jsonResponse(
      { error: "Chưa kết nối Cloudflare D1 (binding tên DB)." },
      503
    );
  }

  const body = await readJsonBody(context.request);
  const validated = validateSubmissionInput(body);
  if (validated.error) {
    return jsonResponse({ error: validated.error }, 400);
  }

  try {
    const submission = await createSubmission(context.env, validated.value);
    return jsonResponse({ ok: true, submission }, 201);
  } catch (err) {
    return jsonResponse(
      { error: "Không thể thêm dữ liệu.", detail: String(err?.message || err) },
      500
    );
  }
}
