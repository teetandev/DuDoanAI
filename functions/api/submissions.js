import { createSubmission, hasDatabase } from "../../lib/db.js";
import {
  jsonResponse,
  readJsonBody,
  validateSubmissionInput,
} from "../../lib/validation.js";

export async function onRequestPost(context) {
  if (!hasDatabase(context.env)) {
    return jsonResponse(
      {
        error:
          "Chưa kết nối Cloudflare D1 (binding tên DB). Vui lòng gắn D1 database trong Cloudflare Pages Settings.",
      },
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
    return jsonResponse(
      {
        ok: true,
        message: "Cảm ơn bạn đã đóng góp dữ liệu thực tế cho mô hình AI!",
        submission,
      },
      201
    );
  } catch (err) {
    return jsonResponse(
      { error: "Không thể lưu dữ liệu lúc này.", detail: String(err?.message || err) },
      500
    );
  }
}
