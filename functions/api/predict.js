import { getModelInfo } from "../../lib/db.js";
import {
  jsonResponse,
  parseFiniteNumber,
  readJsonBody,
} from "../../lib/validation.js";

export async function onRequestPost(context) {
  const body = await readJsonBody(context.request);
  const hours = parseFiniteNumber(body?.hours);

  if (hours === null || hours < 0 || hours > 168) {
    return jsonResponse(
      { error: "Vui lòng nhập số giờ tự học hợp lệ từ 0 đến 168." },
      400
    );
  }

  try {
    const model = await getModelInfo(context.env);
    // Exact linear regression prediction formula: y = a * x + b
    const rawScore = model.a * hours + model.b;
    const displayScore = Math.max(0, Math.min(10, rawScore));

    return jsonResponse(
      {
        hours,
        predicted_score: Number(displayScore.toFixed(2)),
        capped: rawScore > 10 || rawScore < 0,
      },
      200
    );
  } catch (err) {
    return jsonResponse(
      { error: "Không thể dự đoán lúc này.", detail: String(err?.message || err) },
      500
    );
  }
}
