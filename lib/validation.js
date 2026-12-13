export const DEFAULT_MODEL = {
  a: 0.19790643606970335,
  b: 3.700729823966581,
  updated_at: "2026-01-01T00:00:00.000Z",
};

export const BASE_DATA_COUNT = 497;

export function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export async function readJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function parseFiniteNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim().replace(",", ".");
    if (!trimmed) return null;
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

export function validateSubmissionInput(body) {
  if (!body || typeof body !== "object") {
    return { error: "Dữ liệu gửi lên không hợp lệ." };
  }

  const hours = parseFiniteNumber(body.hours);
  const actualScore = parseFiniteNumber(body.actual_score);
  const rawNote = typeof body.note === "string" ? body.note.trim() : "";

  if (hours === null || hours < 0 || hours > 168) {
    return { error: "Số giờ tự học phải là số hợp lệ từ 0 đến 168." };
  }

  if (actualScore === null || actualScore < 0 || actualScore > 10) {
    return { error: "Điểm thực tế phải là số hợp lệ từ 0 đến 10." };
  }

  if (rawNote.length > 120) {
    return { error: "Ghi chú tối đa 120 ký tự." };
  }

  return {
    value: {
      hours: Math.round(hours * 100) / 100,
      actual_score: Math.round(actualScore * 100) / 100,
      note: rawNote,
    },
  };
}

export function validateModelParams(body) {
  if (!body || typeof body !== "object") {
    return { error: "Dữ liệu tham số không hợp lệ." };
  }

  const a = parseFiniteNumber(body.a);
  const b = parseFiniteNumber(body.b);

  if (a === null || b === null) {
    return { error: "Tham số a và b phải là các số thực hợp lệ." };
  }

  if (Math.abs(a) > 1e6 || Math.abs(b) > 1e6) {
    return { error: "Giá trị tham số a hoặc b nằm ngoài phạm vi hợp lệ." };
  }

  return { value: { a, b } };
}
