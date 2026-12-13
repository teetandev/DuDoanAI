import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_MODEL,
  validateModelParams,
  validateSubmissionInput,
} from "../lib/validation.js";
import {
  createAdminToken,
  verifyAdminToken,
  verifyPassword,
} from "../lib/auth.js";
import { onRequestGet as getModel } from "../functions/api/model.js";
import { onRequestPost as predictScore } from "../functions/api/predict.js";
import { onRequestPost as postSubmission } from "../functions/api/submissions.js";
import { onRequestPost as adminLogin } from "../functions/api/admin/login.js";
import {
  onRequestGet as adminGetModel,
  onRequestPut as adminPutModel,
} from "../functions/api/admin/model.js";
import {
  onRequestGet as adminGetSubmissions,
  onRequestPost as adminPostSubmission,
} from "../functions/api/admin/submissions.js";
import { onRequestDelete as adminDeleteSubmission } from "../functions/api/admin/submissions/[id].js";

function createMockD1() {
  let modelRow = null;
  let nextId = 1;
  const submissions = [];

  return {
    prepare(sql) {
      const normalized = sql.replace(/\s+/g, " ").trim().toUpperCase();
      let bindings = [];
      const stmt = {
        bind(...args) {
          bindings = args;
          return stmt;
        },
        async run() {
          if (normalized.startsWith("CREATE TABLE")) {
            return { success: true, meta: { changes: 0 } };
          }
          if (normalized.startsWith("INSERT OR IGNORE INTO MODEL_PARAMS")) {
            if (!modelRow) {
              modelRow = { a: bindings[0], b: bindings[1], updated_at: bindings[2] };
            }
            return { success: true, meta: { changes: 1 } };
          }
          if (normalized.startsWith("INSERT INTO MODEL_PARAMS")) {
            modelRow = { a: bindings[0], b: bindings[1], updated_at: bindings[2] };
            return { success: true, meta: { changes: 1 } };
          }
          if (normalized.startsWith("INSERT INTO SUBMISSIONS")) {
            const row = {
              id: nextId++,
              hours: bindings[0],
              actual_score: bindings[1],
              note: bindings[2],
              created_at: bindings[3],
            };
            submissions.push(row);
            return { success: true, meta: { last_row_id: row.id, changes: 1 } };
          }
          if (normalized.startsWith("DELETE FROM SUBMISSIONS")) {
            const targetId = bindings[0];
            const idx = submissions.findIndex((r) => r.id === targetId);
            if (idx === -1) {
              return { success: true, meta: { changes: 0 } };
            }
            submissions.splice(idx, 1);
            return { success: true, meta: { changes: 1 } };
          }
          throw new Error(`Unsupported mock SQL run: ${sql}`);
        },
        async first() {
          if (normalized.startsWith("SELECT A, B, UPDATED_AT FROM MODEL_PARAMS")) {
            return modelRow;
          }
          if (normalized.startsWith("SELECT COUNT(*) AS COUNT FROM SUBMISSIONS")) {
            return { count: submissions.length };
          }
          throw new Error(`Unsupported mock SQL first: ${sql}`);
        },
        async all() {
          if (normalized.startsWith("SELECT ID, HOURS, ACTUAL_SCORE")) {
            return { results: [...submissions].sort((a, b) => b.id - a.id) };
          }
          throw new Error(`Unsupported mock SQL all: ${sql}`);
        },
      };
      return stmt;
    },
  };
}

test("validation rejects invalid hours/score and accepts comma decimals", () => {
  assert.ok(validateSubmissionInput({ hours: -1, actual_score: 8 }).error);
  assert.ok(validateSubmissionInput({ hours: 200, actual_score: 8 }).error);
  assert.ok(validateSubmissionInput({ hours: 5, actual_score: 10.5 }).error);
  assert.ok(validateSubmissionInput({ hours: "abc", actual_score: 7 }).error);

  const ok = validateSubmissionInput({ hours: "12,5", actual_score: "8,75", note: "Toán cao cấp" });
  assert.equal(ok.error, undefined);
  assert.deepEqual(ok.value, { hours: 12.5, actual_score: 8.75, note: "Toán cao cấp" });

  assert.ok(validateModelParams({ a: "NaN", b: 1 }).error);
  const okParams = validateModelParams({ a: "0.21", b: "3.5" });
  assert.deepEqual(okParams.value, { a: 0.21, b: 3.5 });
});

test("admin auth defaults to teetan1402 and rejects tampered or expired tokens", async () => {
  const env = {};
  assert.equal(verifyPassword("teetan1402", env), true);
  assert.equal(verifyPassword("wrong", env), false);

  const token = await createAdminToken(env, 1000);
  assert.equal(await verifyAdminToken(token, env, 2000), true);
  assert.equal(await verifyAdminToken(`${token}x`, env, 2000), false);
  assert.equal(await verifyAdminToken(token, env, 1000 + 25 * 3600 * 1000), false);
});

test("public endpoints do not leak a, b, or base dataset count", async () => {
  const statusRes = await getModel({ env: {} });
  assert.equal(statusRes.status, 200);
  const statusBody = await statusRes.json();
  assert.equal(statusBody.ready, true);
  assert.equal("a" in statusBody, false);
  assert.equal("b" in statusBody, false);
  assert.equal("base_count" in statusBody, false);

  const predRes = await predictScore({
    env: {},
    request: new Request("https://example.pages.dev/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hours: 9 }),
    }),
  });
  assert.equal(predRes.status, 200);
  const predBody = await predRes.json();
  assert.equal(predBody.hours, 9);
  assert.equal(predBody.predicted_score, Number((DEFAULT_MODEL.a * 9 + DEFAULT_MODEL.b).toFixed(2)));
  assert.equal("a" in predBody, false);
  assert.equal("b" in predBody, false);
});

test("full public + admin lifecycle with D1", async () => {
  const env = { DB: createMockD1(), ADMIN_PASSWORD: "teetan1402" };

  // 1. Public prediction with default params
  let res = await predictScore({
    env,
    request: new Request("https://example.pages.dev/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hours: 10 }),
    }),
  });
  let body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.predicted_score, 5.68);

  // 2. Public user submits actual score
  res = await postSubmission({
    env,
    request: new Request("https://example.pages.dev/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hours: 10.5, actual_score: 7.8 }),
    }),
  });
  assert.equal(res.status, 201);
  body = await res.json();
  assert.equal(body.submission.id, 1);

  // 3. Unauthorized admin request fails
  res = await adminGetSubmissions({
    env,
    request: new Request("https://example.pages.dev/api/admin/submissions"),
  });
  assert.equal(res.status, 401);

  // 4. Admin login
  res = await adminLogin({
    env,
    request: new Request("https://example.pages.dev/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: "teetan1402" }),
    }),
  });
  assert.equal(res.status, 200);
  const { token } = await res.json();

  // 5. Admin updates a and b -> public predict reflects new params
  res = await adminPutModel({
    env,
    request: new Request("https://example.pages.dev/api/admin/model", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ a: 0.25, b: 3.2 }),
    }),
  });
  assert.equal(res.status, 200);

  res = await predictScore({
    env,
    request: new Request("https://example.pages.dev/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hours: 10 }),
    }),
  });
  body = await res.json();
  assert.equal(body.predicted_score, 5.7);

  res = await adminGetModel({
    env,
    request: new Request("https://example.pages.dev/api/admin/model", {
      headers: { Authorization: `Bearer ${token}` },
    }),
  });
  body = await res.json();
  assert.equal(body.a, 0.25);
  assert.equal(body.b, 3.2);

  // 6. Admin adds & deletes submissions
  res = await adminPostSubmission({
    env,
    request: new Request("https://example.pages.dev/api/admin/submissions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ hours: 15, actual_score: 8.5 }),
    }),
  });
  assert.equal(res.status, 201);

  res = await adminDeleteSubmission({
    env,
    params: { id: "1" },
    request: new Request("https://example.pages.dev/api/admin/submissions/1", {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }),
  });
  assert.equal(res.status, 200);
});
