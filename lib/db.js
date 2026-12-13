import { BASE_DATA_COUNT, DEFAULT_MODEL } from "./validation.js";

export function hasDatabase(env) {
  return Boolean(env && env.DB && typeof env.DB.prepare === "function");
}

export async function ensureSchema(db) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS model_params (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        a REAL NOT NULL,
        b REAL NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `INSERT OR IGNORE INTO model_params (id, a, b, updated_at)
       VALUES (1, ?, ?, ?)`
    )
    .bind(DEFAULT_MODEL.a, DEFAULT_MODEL.b, DEFAULT_MODEL.updated_at)
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS submissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hours REAL NOT NULL,
        actual_score REAL NOT NULL,
        note TEXT DEFAULT '',
        created_at TEXT NOT NULL
      )`
    )
    .run();
}

export async function getModelInfo(env) {
  if (!hasDatabase(env)) {
    return {
      a: DEFAULT_MODEL.a,
      b: DEFAULT_MODEL.b,
      updated_at: DEFAULT_MODEL.updated_at,
      base_count: BASE_DATA_COUNT,
      submission_count: 0,
      total_count: BASE_DATA_COUNT,
      db_connected: false,
    };
  }

  await ensureSchema(env.DB);

  const paramsRow = await env.DB.prepare(
    "SELECT a, b, updated_at FROM model_params WHERE id = 1"
  ).first();

  const countRow = await env.DB.prepare(
    "SELECT COUNT(*) AS count FROM submissions"
  ).first();

  const submissionCount = Number(countRow?.count || 0);
  const a = paramsRow ? Number(paramsRow.a) : DEFAULT_MODEL.a;
  const b = paramsRow ? Number(paramsRow.b) : DEFAULT_MODEL.b;
  const updatedAt = paramsRow ? paramsRow.updated_at : DEFAULT_MODEL.updated_at;

  return {
    a,
    b,
    updated_at: updatedAt,
    base_count: BASE_DATA_COUNT,
    submission_count: submissionCount,
    total_count: BASE_DATA_COUNT + submissionCount,
    db_connected: true,
  };
}

export async function updateModelParams(env, a, b) {
  await ensureSchema(env.DB);
  const updatedAt = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO model_params (id, a, b, updated_at)
     VALUES (1, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       a = excluded.a,
       b = excluded.b,
       updated_at = excluded.updated_at`
  )
    .bind(a, b, updatedAt)
    .run();

  return { a, b, updated_at: updatedAt };
}

export async function createSubmission(env, { hours, actual_score, note }) {
  await ensureSchema(env.DB);
  const createdAt = new Date().toISOString();
  const result = await env.DB.prepare(
    `INSERT INTO submissions (hours, actual_score, note, created_at)
     VALUES (?, ?, ?, ?)`
  )
    .bind(hours, actual_score, note || "", createdAt)
    .run();

  const insertedId = result?.meta?.last_row_id ?? null;
  return {
    id: insertedId,
    hours,
    actual_score,
    note: note || "",
    created_at: createdAt,
  };
}

export async function listSubmissions(env) {
  await ensureSchema(env.DB);
  const result = await env.DB.prepare(
    `SELECT id, hours, actual_score, note, created_at
     FROM submissions
     ORDER BY id DESC`
  ).all();

  return Array.isArray(result?.results) ? result.results : [];
}

export async function deleteSubmission(env, id) {
  await ensureSchema(env.DB);
  const result = await env.DB.prepare(
    "DELETE FROM submissions WHERE id = ?"
  )
    .bind(id)
    .run();

  return Number(result?.meta?.changes ?? 0) > 0;
}
