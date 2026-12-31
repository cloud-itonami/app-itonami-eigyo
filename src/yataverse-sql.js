// app-itonami-eigyo — client-side read-only Yataverse Ontology SQL helper.
//
// ADR-0038 Slice 4B: queries public corporate entities read-only through
// POST https://yataverse.com/ontology/v2/sql from the client. The Worker
// (src/worker.js) stays strictly zero-knowledge and never proxies SQL.
//
// Guardrails:
//   - HTTPS-only; rejects HTTP, loopback/private/metadata SSRF IPs (incl.
//     IPv4-mapped IPv6), excluded *.gftd.* hosts, and port 8788.
//   - Strictly read-only parameterized SELECT/WITH queries only: rejects
//     multi-statement ';', SQL comments '--' / '/*', DDL/DML keywords,
//     secrets (ADR-0093), and PII-looking literals before any fetch runs.
//   - Zero silent fallback to fake/mock data; always marks
//     dataEqualsAuthority: false.

import {
  detectPiiOrSecret,
  isValidBasisCid,
  validateExternalRef,
} from "./external-refs.js";

export const DEFAULT_YATAVERSE_SQL_ENDPOINT = "https://yataverse.com/ontology/v2/sql";

const MAX_ENDPOINT_LENGTH = 512;
const MAX_SQL_LENGTH = 8192;
const SQL_CONTROL_CHAR_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const STRICT_CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;
const WHITESPACE_RE = /\s/;
const EXCLUDED_HOST_RE = /(?:^|\.)gftd(?:\.|$)/i;
const IDENTIFIER_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const IPV4_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const IPV4_MAPPED_HEX_RE = /^(?:0+:){0,5}ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i;
const IPV4_MAPPED_DOTTED_RE = /^(?:0+:){0,5}ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i;

const FORBIDDEN_SQL_KEYWORDS_RE = /\b(?:INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|ATTACH|DETACH|PRAGMA|MERGE|REPLACE|TRUNCATE|GRANT|REVOKE|VACUUM|COPY|EXEC|EXECUTE|CALL|INTO|LOAD_EXTENSION)\b/i;

const FORBIDDEN_PARAM_KEYS = new Set([
  "secret",
  "secretvalue",
  "token",
  "accesstoken",
  "refreshtoken",
  "bearertoken",
  "idtoken",
  "apikey",
  "password",
  "passphrase",
  "privatekey",
  "rawsecret",
  "cookie",
  "cookies",
  "sessiontoken",
  "authorization",
  "authheader",
  "credential",
  "credentials",
  "email",
  "phone",
  "phonenumber",
  "ssn",
  "personal",
]);

function isPlainObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function safeDecode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return null;
  }
}

function isPrivateOrReservedIpv4(ip) {
  const m = IPV4_RE.exec(ip);
  if (!m) return false;
  const a = Number(m[1]);
  const b = Number(m[2]);
  const c = Number(m[3]);
  const d = Number(m[4]);
  if (a > 255 || b > 255 || c > 255 || d > 255) return true;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateOrReservedHost(bareHost) {
  if (
    bareHost === "localhost" ||
    bareHost.endsWith(".localhost") ||
    bareHost.endsWith(".local") ||
    bareHost.endsWith(".internal") ||
    bareHost === "metadata.google.internal" ||
    bareHost === "metadata.goog" ||
    bareHost === "instance-data"
  ) {
    return true;
  }
  if (IPV4_RE.test(bareHost)) {
    return isPrivateOrReservedIpv4(bareHost);
  }
  if (
    bareHost === "::1" ||
    bareHost === "::" ||
    bareHost === "0:0:0:0:0:0:0:1" ||
    bareHost === "0:0:0:0:0:0:0:0" ||
    /^fe[89ab][0-9a-f]:/i.test(bareHost) ||
    /^f[cd][0-9a-f]{2}:/i.test(bareHost)
  ) {
    return true;
  }
  const normalizedV6 = bareHost.replace(/^::/, "");
  const mappedDotted = IPV4_MAPPED_DOTTED_RE.exec(normalizedV6);
  if (mappedDotted) {
    return isPrivateOrReservedIpv4(mappedDotted[1]);
  }
  const mappedHex = IPV4_MAPPED_HEX_RE.exec(normalizedV6);
  if (mappedHex) {
    const hi = parseInt(mappedHex[1], 16);
    const lo = parseInt(mappedHex[2], 16);
    const ip = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
    return isPrivateOrReservedIpv4(ip);
  }
  return false;
}

function isValidSqlPath(pathname) {
  if (pathname === "/ontology/v2/sql") return true;
  const prefix = "/ontology/v2/sql/";
  if (!pathname.startsWith(prefix)) return false;
  const rest = pathname.slice(prefix.length);
  if (rest.includes("/")) return false;
  const decoded = safeDecode(rest);
  return decoded !== null && isValidBasisCid(decoded);
}

export function validateYataverseSqlEndpoint(endpointUrl = DEFAULT_YATAVERSE_SQL_ENDPOINT) {
  if (
    typeof endpointUrl !== "string" ||
    endpointUrl.length === 0 ||
    endpointUrl.length > MAX_ENDPOINT_LENGTH ||
    STRICT_CONTROL_CHAR_RE.test(endpointUrl) ||
    WHITESPACE_RE.test(endpointUrl)
  ) {
    return { ok: false, error: "invalid-endpoint-url" };
  }
  let parsed;
  try {
    parsed = new URL(endpointUrl);
  } catch {
    return { ok: false, error: "invalid-endpoint-url" };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: "url-credentials-forbidden" };
  }
  if (parsed.port === "8788") {
    return { ok: false, error: "port-8788-forbidden" };
  }
  const host = parsed.hostname.toLowerCase().replace(/\.+$/, "");
  if (!host) {
    return { ok: false, error: "invalid-endpoint-url" };
  }
  if (EXCLUDED_HOST_RE.test(host)) {
    return { ok: false, error: "excluded-host-forbidden" };
  }
  const bare = host.replace(/^\[|\]$/g, "");
  if (isPrivateOrReservedHost(bare)) {
    return { ok: false, error: "ssrf-host-forbidden" };
  }
  if (parsed.protocol !== "https:") {
    return { ok: false, error: "https-required" };
  }
  if (host !== "yataverse.com" && !host.endsWith(".yataverse.com")) {
    return { ok: false, error: "untrusted-host-forbidden" };
  }
  if (parsed.search || parsed.hash || !isValidSqlPath(parsed.pathname)) {
    return { ok: false, error: "invalid-endpoint-path" };
  }
  return { ok: true, endpoint: parsed.toString() };
}

function validateSqlParams(params) {
  if (params === undefined) {
    return { ok: true, sanitized: {} };
  }
  if (!isPlainObject(params)) {
    return { ok: false, error: "invalid-sql-parameters" };
  }
  const sanitized = {};
  for (const [key, value] of Object.entries(params)) {
    const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (FORBIDDEN_PARAM_KEYS.has(normalizedKey)) {
      return { ok: false, error: "forbidden-parameter-key", field: key };
    }
    if (!IDENTIFIER_RE.test(key)) {
      return { ok: false, error: "invalid-sql-parameter", field: key };
    }
    if (value === null || typeof value === "boolean") {
      sanitized[key] = value;
      continue;
    }
    if (typeof value === "number") {
      if (!Number.isFinite(value)) {
        return { ok: false, error: "invalid-sql-parameter", field: key };
      }
      sanitized[key] = value;
      continue;
    }
    if (typeof value === "string") {
      if (STRICT_CONTROL_CHAR_RE.test(value)) {
        return { ok: false, error: "invalid-sql-parameter", field: key };
      }
      const hit = detectPiiOrSecret(value);
      if (hit.detected) {
        return { ok: false, error: hit.code, field: key };
      }
      sanitized[key] = value;
      continue;
    }
    return { ok: false, error: "invalid-sql-parameter", field: key };
  }
  return { ok: true, sanitized };
}

function scanSqlOutsideQuotes(sql) {
  let masked = "";
  let inSingle = false;
  let inDouble = false;
  let singleLiteral = "";

  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (inSingle) {
      masked += " ";
      if (ch === "'" && next === "'") {
        singleLiteral += "'";
        masked += " ";
        i += 1;
        continue;
      }
      if (ch === "'") {
        const hit = detectPiiOrSecret(singleLiteral);
        if (hit.detected) {
          return { ok: false, error: hit.code };
        }
        singleLiteral = "";
        inSingle = false;
        continue;
      }
      singleLiteral += ch;
      continue;
    }

    if (inDouble) {
      masked += " ";
      if (ch === '"' && next === '"') {
        masked += " ";
        i += 1;
        continue;
      }
      if (ch === '"') {
        inDouble = false;
      }
      continue;
    }

    if ((ch === "-" && next === "-") || (ch === "/" && next === "*") || (ch === "*" && next === "/")) {
      return { ok: false, error: "sql-comment-forbidden" };
    }
    if (ch === ";") {
      return { ok: false, error: "multi-statement-forbidden" };
    }
    if (ch === "'") {
      inSingle = true;
      singleLiteral = "";
      masked += " ";
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      masked += " ";
      continue;
    }
    masked += ch;
  }

  if (inSingle || inDouble) {
    return { ok: false, error: "unterminated-sql-literal" };
  }
  return { ok: true, masked };
}

function formatSqlLiteral(value) {
  if (value === null) return "NULL";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  if (typeof value === "number") return String(value);
  return `'${value.replaceAll("'", "''")}'`;
}

function bindNamedParameters(sql, params) {
  let out = "";
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (inSingle) {
      out += ch;
      if (ch === "'" && next === "'") {
        out += next;
        i += 1;
        continue;
      }
      if (ch === "'") inSingle = false;
      continue;
    }
    if (inDouble) {
      out += ch;
      if (ch === '"' && next === '"') {
        out += next;
        i += 1;
        continue;
      }
      if (ch === '"') inDouble = false;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      out += ch;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      out += ch;
      continue;
    }
    if (ch === ":" && next === ":") {
      out += "::";
      i += 1;
      continue;
    }
    if ((ch === ":" || ch === "$") && next && /[A-Za-z_]/.test(next)) {
      let end = i + 1;
      while (end < sql.length && /[A-Za-z0-9_]/.test(sql[end])) {
        end += 1;
      }
      const name = sql.slice(i + 1, end);
      if (!Object.prototype.hasOwnProperty.call(params, name)) {
        return { ok: false, error: "missing-sql-parameter", field: name };
      }
      out += formatSqlLiteral(params[name]);
      i = end - 1;
      continue;
    }
    out += ch;
  }

  return { ok: true, boundSql: out };
}

export function validateReadOnlySql(rawSql, params) {
  if (typeof rawSql !== "string" || SQL_CONTROL_CHAR_RE.test(rawSql)) {
    return { ok: false, error: "invalid-sql", readOnlyVerified: false };
  }
  const trimmed = rawSql.trim();
  if (!trimmed || trimmed.length > MAX_SQL_LENGTH) {
    return { ok: false, error: "invalid-sql", readOnlyVerified: false };
  }

  const paramCheck = validateSqlParams(params);
  if (!paramCheck.ok) {
    return { ...paramCheck, readOnlyVerified: false };
  }

  const sqlHit = detectPiiOrSecret(trimmed);
  if (sqlHit.detected) {
    return { ok: false, error: sqlHit.code, readOnlyVerified: false };
  }

  const scan = scanSqlOutsideQuotes(trimmed);
  if (!scan.ok) {
    return { ok: false, error: scan.error, readOnlyVerified: false };
  }

  if (!/^(?:SELECT|WITH)\b/i.test(scan.masked.trim())) {
    return { ok: false, error: "read-only-select-required", readOnlyVerified: false };
  }
  if (FORBIDDEN_SQL_KEYWORDS_RE.test(scan.masked)) {
    return { ok: false, error: "mutation-sql-forbidden", readOnlyVerified: false };
  }

  const bound = bindNamedParameters(trimmed, paramCheck.sanitized);
  if (!bound.ok) {
    return { ...bound, readOnlyVerified: false };
  }

  return {
    ok: true,
    sql: trimmed,
    boundSql: bound.boundSql,
    parameters: paramCheck.sanitized,
    readOnlyVerified: true,
  };
}

function failureResult(error, readOnlyVerified, extra = {}) {
  return {
    ok: false,
    error,
    rows: [],
    columns: [],
    readOnlyVerified,
    dataEqualsAuthority: false,
    ...extra,
  };
}

function extractOptionalBasisCid(body, rows) {
  const firstRow = rows[0] && isPlainObject(rows[0]) ? rows[0] : null;
  const candidate =
    body.basisCid ??
    body.basis_cid ??
    body.snapshotCid ??
    body.snapshot_cid ??
    firstRow?.source_cid ??
    firstRow?.basisCid;
  return typeof candidate === "string" && isValidBasisCid(candidate) ? candidate : undefined;
}

export async function queryYataverseSql({
  sql,
  params,
  endpoint = DEFAULT_YATAVERSE_SQL_ENDPOINT,
  packCids,
  columns,
  fetchImpl = globalThis.fetch,
  signal,
} = {}) {
  const ep = validateYataverseSqlEndpoint(endpoint);
  if (!ep.ok) {
    return failureResult(ep.error, false);
  }

  const checked = validateReadOnlySql(sql, params);
  if (!checked.ok) {
    return failureResult(checked.error, false);
  }

  if (packCids !== undefined) {
    if (!Array.isArray(packCids) || !packCids.every((c) => isValidBasisCid(c))) {
      return failureResult("invalid-pack-cids", false);
    }
  }
  if (columns !== undefined) {
    if (!Array.isArray(columns) || !columns.every((c) => typeof c === "string" && IDENTIFIER_RE.test(c))) {
      return failureResult("invalid-columns", false);
    }
  }

  if (typeof fetchImpl !== "function") {
    return failureResult("fetch-unavailable", true);
  }

  const payload = {
    sql: checked.sql,
    boundSql: checked.boundSql,
    parameters: checked.parameters,
    ...(packCids !== undefined ? { packCids } : {}),
    ...(columns !== undefined ? { columns } : {}),
  };

  let response;
  try {
    response = await fetchImpl(ep.endpoint, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify(payload),
      ...(signal !== undefined ? { signal } : {}),
    });
  } catch {
    return failureResult("network-error", true);
  }

  if (!response || !response.ok) {
    const status = typeof response?.status === "number" ? response.status : undefined;
    return failureResult("upstream-http-error", true, status !== undefined ? { status } : {});
  }

  let body;
  try {
    body = await response.json();
  } catch {
    return failureResult("invalid-response", true);
  }

  if (!isPlainObject(body)) {
    return failureResult("invalid-response", true);
  }
  const rows = Array.isArray(body.rows) ? body.rows : Array.isArray(body.data) ? body.data : null;
  if (!rows) {
    return failureResult("invalid-response", true);
  }

  const cols = Array.isArray(body.columns)
    ? body.columns.map(String)
    : rows[0] && isPlainObject(rows[0])
      ? Object.keys(rows[0])
      : [];
  const basisCid = extractOptionalBasisCid(body, rows);

  return {
    ok: true,
    rows,
    columns: cols,
    ...(basisCid !== undefined ? { basisCid } : {}),
    readOnlyVerified: true,
    dataEqualsAuthority: false,
  };
}

export function createYataverseSqlClient({
  endpoint = DEFAULT_YATAVERSE_SQL_ENDPOINT,
  fetchImpl = globalThis.fetch,
} = {}) {
  return {
    endpoint,
    query(req = {}) {
      return queryYataverseSql({ ...req, endpoint, fetchImpl });
    },
    lookupByExternalRef(ref, { limit = 20, signal } = {}) {
      const checked = validateExternalRef(ref);
      if (!checked.ok) {
        return Promise.resolve(failureResult(checked.error, false));
      }
      if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        return Promise.resolve(failureResult("invalid-limit", false));
      }
      let sql;
      if (checked.ref.kind === "yataverse-eid") {
        sql = "SELECT eid, class, domain, name, external_id, source_cid FROM entities WHERE eid = :ref_value LIMIT :limit";
      } else if (checked.ref.kind === "basis-cid") {
        sql = "SELECT eid, class, domain, name, external_id, source_cid FROM entities WHERE source_cid = :ref_value LIMIT :limit";
      } else {
        sql = "SELECT eid, class, domain, name, external_id, source_cid FROM entities WHERE external_id = :ref_value OR name = :ref_value LIMIT :limit";
      }
      return queryYataverseSql({
        sql,
        params: { ref_value: checked.ref.value, limit },
        endpoint,
        fetchImpl,
        signal,
      });
    },
  };
}
