import { getModelInfo } from "../../lib/db.js";
import { jsonResponse } from "../../lib/validation.js";

export async function onRequestGet(context) {
  try {
    const info = await getModelInfo(context.env);
    return jsonResponse(info, 200);
  } catch (err) {
    return jsonResponse(
      { error: "Không thể tải tham số mô hình.", detail: String(err?.message || err) },
      500
    );
  }
}
