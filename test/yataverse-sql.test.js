import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  DEFAULT_YATAVERSE_SQL_ENDPOINT,
  createYataverseSqlClient,
  queryYataverseSql,
  validateReadOnlySql,
  validateYataverseSqlEndpoint,
} from "../src/yataverse-sql.js";
import { fetchHandler } from "../src/worker.js";

// Synthetic fixtures only — zero network access, zero real PII or secrets.
const BASIS_CID = "bafkreidpqs2v47d2vc4rwvw4dwvemrsk677y7b5rkmnefcl4gmjtioz2zq";
const OBSERVED_AT = "2026-12-31T12:00:00.000Z";
const FAKE_EMAIL = ["contact", "example.invalid"].join("@");
const FAKE_SK_TOKEN = ["sk", "ant", "synthetic123456789012"].join("-");
const FAKE_BEARER = ["Bearer", "syntheticTokenValue12345"].join(" ");

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("yataverse-sql positive read-only queries (stubbed fetch)", () => {
  it("executes parameterized SELECT against default HTTPS endpoint without treating quoted colons as params", async () => {
    const calls = [];
    const fetchImpl = async (url, init) => {
      calls.push({ url, init });
      return jsonResponse({
        columns: ["eid", "name", "source_cid"],
        rows: [{ eid: "wave9:hojin/syn-1", name: "Synthetic Corp", source_cid: BASIS_CID }],
      });
    };

    const res = await queryYataverseSql({
      sql: "SELECT eid, name, source_cid FROM entities WHERE class = ':hojin/HojinTookiJittai' AND name = :name LIMIT :limit",
      params: { name: "Synthetic O'Corp", limit: 5 },
      fetchImpl,
    });

    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, DEFAULT_YATAVERSE_SQL_ENDPOINT);
    assert.equal(calls[0].init.method, "POST");
    assert.equal(calls[0].init.headers["content-type"], "application/json");
    const sent = JSON.parse(calls[0].init.body);
    assert.equal(sent.boundSql.includes("'Synthetic O''Corp'"), true);
    assert.equal(sent.boundSql.includes("LIMIT 5"), true);
    assert.equal(sent.boundSql.includes("':hojin/HojinTookiJittai'"), true);

    assert.deepEqual(res, {
      ok: true,
      rows: [{ eid: "wave9:hojin/syn-1", name: "Synthetic Corp", source_cid: BASIS_CID }],
      columns: ["eid", "name", "source_cid"],
      basisCid: BASIS_CID,
      readOnlyVerified: true,
      dataEqualsAuthority: false,
    });
  });

  it("supports WITH CTE queries and PostgreSQL :: type casts", async () => {
    const fetchImpl = async () => jsonResponse({
      basisCid: BASIS_CID,
      data: [{ eid: "wave10:corp/1", cnt: 1 }],
    });
    const res = await queryYataverseSql({
      sql: "WITH c AS (SELECT eid FROM entities WHERE domain = :d) SELECT eid, 1::int AS cnt FROM c LIMIT :n",
      params: { d: "wave10", n: 1 },
      fetchImpl,
    });
    assert.equal(res.ok, true);
    assert.equal(res.readOnlyVerified, true);
    assert.equal(res.dataEqualsAuthority, false);
    assert.equal(res.basisCid, BASIS_CID);
    assert.deepEqual(res.columns, ["eid", "cnt"]);
  });

  it("lookupByExternalRef validates refs before calling fetch and returns read-only rows", async () => {
    let fetchCalls = 0;
    const client = createYataverseSqlClient({
      fetchImpl: async () => {
        fetchCalls += 1;
        return jsonResponse({
          rows: [{ eid: "wave9:hojin/1", source_cid: BASIS_CID }],
        });
      },
    });

    const bad = await client.lookupByExternalRef({
      kind: "email",
      value: FAKE_EMAIL,
      basisCid: BASIS_CID,
      observedAt: OBSERVED_AT,
    });
    assert.equal(bad.ok, false);
    assert.equal(fetchCalls, 0);

    const badLimit = await client.lookupByExternalRef(
      { kind: "lei", value: "5493001KJTIIGC8Y1R12", basisCid: BASIS_CID, observedAt: OBSERVED_AT },
      { limit: 999 },
    );
    assert.equal(badLimit.ok, false);
    assert.equal(badLimit.error, "invalid-limit");
    assert.equal(fetchCalls, 0);

    const good = await client.lookupByExternalRef({
      kind: "lei",
      value: "5493001KJTIIGC8Y1R12",
      basisCid: BASIS_CID,
      observedAt: OBSERVED_AT,
    });
    assert.equal(good.ok, true);
    assert.equal(good.readOnlyVerified, true);
    assert.equal(good.dataEqualsAuthority, false);
    assert.equal(good.basisCid, BASIS_CID);
    assert.equal(fetchCalls, 1);
  });
});

describe("yataverse-sql fail-closed endpoint / SSRF / policy controls", () => {
  it("blocks HTTP, loopback, private/metadata IPs, IPv4-mapped IPv6, *.gftd.*, port 8788, creds, untrusted hosts before fetch", async () => {
    let fetchCalls = 0;
    const spyFetch = async () => {
      fetchCalls += 1;
      return jsonResponse({ rows: [] });
    };

    const blocked = [
      ["http://yataverse.com/ontology/v2/sql", "https-required"],
      ["https://localhost/ontology/v2/sql", "ssrf-host-forbidden"],
      ["https://127.0.0.1/ontology/v2/sql", "ssrf-host-forbidden"],
      ["https://[::1]/ontology/v2/sql", "ssrf-host-forbidden"],
      ["https://[::ffff:127.0.0.1]/ontology/v2/sql", "ssrf-host-forbidden"],
      ["https://10.0.0.1/ontology/v2/sql", "ssrf-host-forbidden"],
      ["https://172.16.0.1/ontology/v2/sql", "ssrf-host-forbidden"],
      ["https://192.168.1.1/ontology/v2/sql", "ssrf-host-forbidden"],
      ["https://100.64.0.1/ontology/v2/sql", "ssrf-host-forbidden"],
      ["https://169.254.169.254/ontology/v2/sql", "ssrf-host-forbidden"],
      ["https://[::ffff:169.254.169.254]/ontology/v2/sql", "ssrf-host-forbidden"],
      ["https://[fc00::1]/ontology/v2/sql", "ssrf-host-forbidden"],
      ["https://[fe80::1]/ontology/v2/sql", "ssrf-host-forbidden"],
      ["https://metadata.google.internal/ontology/v2/sql", "ssrf-host-forbidden"],
      ["https://api.gftd.co.jp/ontology/v2/sql", "excluded-host-forbidden"],
      ["https://gftd.ai/ontology/v2/sql", "excluded-host-forbidden"],
      ["https://yataverse.com:8788/ontology/v2/sql", "port-8788-forbidden"],
      ["http://127.0.0.1:8788/ontology/v2/sql", "port-8788-forbidden"],
      ["https://user:pass@yataverse.com/ontology/v2/sql", "url-credentials-forbidden"],
      ["https://example.invalid/ontology/v2/sql", "untrusted-host-forbidden"],
      ["https://yataverse.com/api/other", "invalid-endpoint-path"],
      ["https://yataverse.com/ontology/v2/sql?x=1", "invalid-endpoint-path"],
    ];

    for (const [endpoint, expectedError] of blocked) {
      const check = validateYataverseSqlEndpoint(endpoint);
      assert.equal(check.ok, false, `expected ${endpoint} blocked`);
      assert.equal(check.error, expectedError, endpoint);
      const res = await queryYataverseSql({
        sql: "SELECT eid FROM entities LIMIT 1",
        endpoint,
        fetchImpl: spyFetch,
      });
      assert.equal(res.ok, false);
      assert.equal(res.readOnlyVerified, false);
      assert.equal(res.dataEqualsAuthority, false);
      assert.deepEqual(res.rows, []);
    }

    assert.equal(fetchCalls, 0);
  });
});

describe("yataverse-sql fail-closed SQL / PII / secret controls", () => {
  it("rejects multi-statement, comments, unterminated literals, DDL/DML, missing params, secrets, and PII before fetch", async () => {
    let fetchCalls = 0;
    const spyFetch = async () => {
      fetchCalls += 1;
      return jsonResponse({ rows: [] });
    };

    const badQueries = [
      ["", undefined, "invalid-sql"],
      ["SELECT eid FROM entities; DROP TABLE entities", undefined, "multi-statement-forbidden"],
      ["SELECT eid FROM entities;", undefined, "multi-statement-forbidden"],
      ["SELECT eid FROM entities -- comment", undefined, "sql-comment-forbidden"],
      ["SELECT /* comment */ eid FROM entities", undefined, "sql-comment-forbidden"],
      ["SELECT 'unterminated FROM entities", undefined, "unterminated-sql-literal"],
      ["INSERT INTO entities VALUES ('a')", undefined, "read-only-select-required"],
      ["UPDATE entities SET name = 'x'", undefined, "read-only-select-required"],
      ["DELETE FROM entities WHERE eid = '1'", undefined, "read-only-select-required"],
      ["DROP TABLE entities", undefined, "read-only-select-required"],
      ["ALTER TABLE entities ADD COLUMN x TEXT", undefined, "read-only-select-required"],
      ["CREATE TABLE x (id TEXT)", undefined, "read-only-select-required"],
      ["ATTACH 'x.db' AS x", undefined, "read-only-select-required"],
      ["PRAGMA table_info(entities)", undefined, "read-only-select-required"],
      ["MERGE INTO entities USING x ON entities.eid = x.eid", undefined, "read-only-select-required"],
      ["REPLACE INTO entities VALUES ('a')", undefined, "read-only-select-required"],
      ["TRUNCATE TABLE entities", undefined, "read-only-select-required"],
      ["GRANT SELECT ON entities TO x", undefined, "read-only-select-required"],
      ["REVOKE SELECT ON entities FROM x", undefined, "read-only-select-required"],
      ["WITH x AS (SELECT 1) DELETE FROM entities", undefined, "mutation-sql-forbidden"],
      ["SELECT eid FROM entities WHERE name = :missing", {}, "missing-sql-parameter"],
      ["SELECT eid FROM entities WHERE n = :bad", { bad: Number.POSITIVE_INFINITY }, "invalid-sql-parameter"],
      ["SELECT eid FROM entities WHERE name = :x", { apiKey: "synthetic" }, "forbidden-parameter-key"],
      ["SELECT eid FROM entities WHERE name = :x", { token: "synthetic" }, "forbidden-parameter-key"],
      ["SELECT eid FROM entities WHERE name = :x", { password: "synthetic" }, "forbidden-parameter-key"],
      ["SELECT eid FROM entities WHERE name = :x", { email: "synthetic" }, "forbidden-parameter-key"],
      [`SELECT eid FROM entities WHERE name = '${FAKE_SK_TOKEN}'`, undefined, "secret-forbidden"],
      ["SELECT eid FROM entities WHERE name = :v", { v: FAKE_BEARER }, "secret-forbidden"],
      [`SELECT eid FROM entities WHERE name = '${FAKE_EMAIL}'`, undefined, "pii-email-forbidden"],
      ["SELECT eid FROM entities WHERE name = :v", { v: "090-1234-5678" }, "pii-phone-forbidden"],
      ["SELECT eid FROM entities WHERE name = :v", { v: "person:12345" }, "pii-prefix-forbidden"],
    ];

    for (const [sql, params, expectedError] of badQueries) {
      const check = validateReadOnlySql(sql, params);
      assert.equal(check.ok, false, `expected rejected: ${sql}`);
      assert.equal(check.error, expectedError, sql);
      const res = await queryYataverseSql({ sql, params, fetchImpl: spyFetch });
      assert.equal(res.ok, false);
      assert.equal(res.readOnlyVerified, false);
      assert.equal(res.dataEqualsAuthority, false);
    }

    assert.equal(fetchCalls, 0);
  });
});

describe("yataverse-sql zero silent fallback and Worker zero-knowledge guardrails", () => {
  it("fails closed on HTTP errors, network throws, and malformed JSON (no mock fallback)", async () => {
    const http500 = await queryYataverseSql({
      sql: "SELECT eid FROM entities LIMIT 1",
      fetchImpl: async () => jsonResponse({ error: "boom" }, 500),
    });
    assert.deepEqual(http500, {
      ok: false,
      error: "upstream-http-error",
      status: 500,
      rows: [],
      columns: [],
      readOnlyVerified: true,
      dataEqualsAuthority: false,
    });

    const http404 = await queryYataverseSql({
      sql: "SELECT eid FROM entities LIMIT 1",
      fetchImpl: async () => jsonResponse({ error: "missing" }, 404),
    });
    assert.equal(http404.ok, false);
    assert.equal(http404.status, 404);

    const netErr = await queryYataverseSql({
      sql: "SELECT eid FROM entities LIMIT 1",
      fetchImpl: async () => { throw new Error("offline"); },
    });
    assert.deepEqual(netErr, {
      ok: false,
      error: "network-error",
      rows: [],
      columns: [],
      readOnlyVerified: true,
      dataEqualsAuthority: false,
    });

    const badJson = await queryYataverseSql({
      sql: "SELECT eid FROM entities LIMIT 1",
      fetchImpl: async () => new Response("not-json", { status: 200 }),
    });
    assert.equal(badJson.ok, false);
    assert.equal(badJson.error, "invalid-response");

    const missingRows = await queryYataverseSql({
      sql: "SELECT eid FROM entities LIMIT 1",
      fetchImpl: async () => jsonResponse({ hello: "world" }),
    });
    assert.equal(missingRows.ok, false);
    assert.equal(missingRows.error, "invalid-response");
  });

  it("keeps Worker zero-knowledge, wrangler R2-free, and source clean", async () => {
    const sqlRouteRes = await fetchHandler(
      new Request("http://localhost/ontology/v2/sql", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sql: "SELECT 1" }),
      }),
      {},
    );
    assert.equal(sqlRouteRes.status, 404);

    const accountsRes = await fetchHandler(new Request("http://localhost/accounts"), {});
    assert.equal(accountsRes.status, 404);

    const wrangler = readFileSync(new URL("../wrangler.jsonc", import.meta.url), "utf8");
    assert.equal(wrangler.includes('"r2_buckets"'), false);
    assert.equal(wrangler.includes("00000000-0000-0000-0000-000000000000"), true);

    const src = readFileSync(new URL("../src/yataverse-sql.js", import.meta.url), "utf8");
    assert.equal(src.includes("R2."), false);
    assert.equal(src.includes("r2_buckets"), false);
    assert.equal(src.includes("console.log"), false);
  });
});
