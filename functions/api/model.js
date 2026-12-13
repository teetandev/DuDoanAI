import { getModelInfo } from "../../lib/db.js";
import { jsonResponse } from "../../lib/validation.js";

// Public status endpoint omits raw parameters (a, b) and exact dataset count
// while providing two curve reference points so the chart line stays synced.
export async function onRequestGet(context) {
  try {
    const info = await getModelInfo(context.env);
    return jsonResponse(
      {
        ready: true,
        db_connected: info.db_connected,
        line: {
          x0: 0,
          y0: Number(info.b.toFixed(4)),
          x1: 30,
          y1: Number((info.a * 30 + info.b).toFixed(4)),
        },
      },
      200
    );
  } catch (err) {
    return jsonResponse(
      { error: "Không thể kiểm tra trạng thái hệ thống.", detail: String(err?.message || err) },
      500
    );
  }
}
