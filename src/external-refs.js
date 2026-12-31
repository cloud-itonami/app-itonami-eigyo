// app-itonami-eigyo — client-side externalRefs validator (plain JS, zero deps).
//
// ADR-0038 Slice 4B: validates optional public corporate references carried
// inside pre-seal E2EE v2 account/opportunity payloads BEFORE encryption.
// The Worker stays zero-knowledge and never inspects externalRefs.
//
// Guardrails:
//   - Public corporate identifier kinds ONLY (no personal contact fields).
//   - Fail-closed PII & secret rejection (ADR-0093): emails, phones,
//     personal/person prefixes, bearer/API tokens, JWTs, and PEM key headers.
//   - Provenance required on every reference: basisCid, ISO-8601 observedAt,
//     and dataEqualsAuthority: false (Data != Authority).

export const ALLOWED_EXTERNAL_REF_KINDS = Object.freeze([
  "lei",
  "jp-corporate-number",
  "sec-cik",
  "domain",
  "yataverse-eid",
  "basis-cid",
]);

export const MAX_EXTERNAL_REFS = 32;
export const MAX_EXTERNAL_REF_VALUE_LENGTH = 256;

const ALLOWED_REF_KEYS = new Set([
  "kind",
  "value",
  "basisCid",
  "observedAt",
  "dataEqualsAuthority",
]);

const ALLOWED_KIND_SET = new Set(ALLOWED_EXTERNAL_REF_KINDS);

const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;
const WHITESPACE_RE = /\s/;
const CID_RE = /^(?:baf[a-z0-9][a-z0-9-]{7,123}|Qm[1-9A-HJ-NP-Za-km-z]{44})$/;
const ISO_TS_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,6})?(Z|([+-])(\d{2}):(\d{2}))$/;

const LEI_RE = /^[0-9A-Z]{18}[0-9]{2}$/;
const JCN_RE = /^[1-9][0-9]{12}$/;
const SEC_CIK_RE = /^(?!0{10}$)[0-9]{10}$/;
const DOMAIN_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/;
const EXCLUDED_DOMAIN_SUFFIX_RE = /\.(?:local|internal|localhost)$/i;
const YATAVERSE_EID_RE = /^[A-Za-z0-9:][A-Za-z0-9:._/-]{2,159}$/;

// Secret patterns (ADR-0093) — PEM marker uses \x2d escapes so static scanners
// never mistake the validator regex for an embedded key header.
const SECRET_PATTERNS = [
  /\x2d{5}BEGIN\s+[A-Z0-9 ]*(?:PRIVATE|RSA|EC|DSA|OPENSSH)\s+KEY\x2d{5}/i,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{6,}/i,
  /^Bearer(?:\s|$)/i,
  /\bsk-(?:ant-|proj-|live-|test-)?[A-Za-z0-9_-]{12,}\b/,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{16,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{16,}\b/,
  /\blin_api_[A-Za-z0-9]{12,}\b/,
  /\bcf_[A-Za-z0-9_-]{12,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/,
  /\b(?:api[_-]?key|access[_-]?token|secret[_-]?key|private[_-]?key|password|passphrase)\s*[:=]\s*\S+/i,
];

const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const PHONE_PATTERNS = [
  /^tel:/i,
  /\+\d[\d().\s-]{6,19}/,
  /(?:^|[^\dA-Za-z])(?:\(\d{2,4}\)|\d{2,4})[-.\s]\d{2,4}[-.\s]\d{3,4}(?:$|[^\dA-Za-z])/,
  /^0[789]0\d{8}$/,
];
const PERSON_PREFIX_PATTERNS = [
  /^(?:personal|person)(?:[:/._\s-]|$)/i,
  /(?:^|[:/])(?:personal|person)(?:[:/._-]|$)/i,
];

function isPlainObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function daysInMonth(year, month) {
  if (month === 2) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return leap ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function detectPiiOrSecret(text) {
  if (typeof text !== "string" || text.length === 0) {
    return { detected: false, code: null };
  }
  for (const re of SECRET_PATTERNS) {
    if (re.test(text)) return { detected: true, code: "secret-forbidden" };
  }
  if (EMAIL_RE.test(text)) {
    return { detected: true, code: "pii-email-forbidden" };
  }
  for (const re of PHONE_PATTERNS) {
    if (re.test(text)) return { detected: true, code: "pii-phone-forbidden" };
  }
  for (const re of PERSON_PREFIX_PATTERNS) {
    if (re.test(text)) return { detected: true, code: "pii-prefix-forbidden" };
  }
  return { detected: false, code: null };
}

export function isValidBasisCid(cid) {
  if (typeof cid !== "string" || cid.length < 10 || cid.length > 128) return false;
  if (CONTROL_CHAR_RE.test(cid) || WHITESPACE_RE.test(cid)) return false;
  if (cid.includes("/") || cid.includes("\\") || cid.includes("..")) return false;
  return CID_RE.test(cid);
}

export function isValidIsoTimestamp(value) {
  if (typeof value !== "string" || CONTROL_CHAR_RE.test(value) || WHITESPACE_RE.test(value)) {
    return false;
  }
  const m = ISO_TS_RE.exec(value);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = Number(m[6]);
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > daysInMonth(year, month)) return false;
  if (hour > 23 || minute > 59 || second > 59) return false;
  if (m[7] !== "Z") {
    const offHour = Number(m[9]);
    const offMinute = Number(m[10]);
    if (offHour > 23 || offMinute > 59) return false;
  }
  return Number.isFinite(Date.parse(value));
}

function matchesRefFormat(kind, value) {
  switch (kind) {
    case "lei":
      return LEI_RE.test(value);
    case "jp-corporate-number":
      return JCN_RE.test(value);
    case "sec-cik":
      return SEC_CIK_RE.test(value);
    case "domain":
      return value.length >= 4 && value.length <= 253 &&
        DOMAIN_RE.test(value) && !EXCLUDED_DOMAIN_SUFFIX_RE.test(value);
    case "yataverse-eid":
      return value.length >= 3 && value.length <= 160 &&
        !value.includes("..") && !value.includes("//") &&
        YATAVERSE_EID_RE.test(value);
    case "basis-cid":
      return isValidBasisCid(value);
    default:
      return false;
  }
}

export function validateExternalRef(ref) {
  if (!isPlainObject(ref)) {
    return { ok: false, error: "invalid-ref" };
  }
  for (const key of Object.keys(ref)) {
    if (!ALLOWED_REF_KEYS.has(key)) {
      return { ok: false, error: "unknown-key", field: key };
    }
  }
  if (ref.dataEqualsAuthority !== undefined && ref.dataEqualsAuthority !== false) {
    return { ok: false, error: "data-equals-authority-must-be-false", field: "dataEqualsAuthority" };
  }

  const kind = ref.kind;
  if (
    typeof kind !== "string" ||
    kind.length === 0 ||
    kind.length > 64 ||
    CONTROL_CHAR_RE.test(kind) ||
    WHITESPACE_RE.test(kind)
  ) {
    return { ok: false, error: "invalid-kind", field: "kind" };
  }
  const kindHit = detectPiiOrSecret(kind);
  if (kindHit.detected) {
    return { ok: false, error: kindHit.code, field: "kind" };
  }
  if (!ALLOWED_KIND_SET.has(kind)) {
    return { ok: false, error: "unsupported-kind", field: "kind" };
  }

  const value = ref.value;
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value.length > MAX_EXTERNAL_REF_VALUE_LENGTH ||
    CONTROL_CHAR_RE.test(value) ||
    WHITESPACE_RE.test(value)
  ) {
    return { ok: false, error: "invalid-value", field: "value" };
  }
  const valueHit = detectPiiOrSecret(value);
  if (valueHit.detected) {
    return { ok: false, error: valueHit.code, field: "value" };
  }
  if (!matchesRefFormat(kind, value)) {
    return { ok: false, error: "invalid-format", field: "value", kind };
  }

  const basisCid = ref.basisCid;
  if (
    typeof basisCid !== "string" ||
    basisCid.length === 0 ||
    CONTROL_CHAR_RE.test(basisCid) ||
    WHITESPACE_RE.test(basisCid)
  ) {
    return { ok: false, error: "invalid-basis-cid", field: "basisCid" };
  }
  const cidHit = detectPiiOrSecret(basisCid);
  if (cidHit.detected) {
    return { ok: false, error: cidHit.code, field: "basisCid" };
  }
  if (!isValidBasisCid(basisCid)) {
    return { ok: false, error: "invalid-basis-cid", field: "basisCid" };
  }

  const observedAt = ref.observedAt;
  if (!isValidIsoTimestamp(observedAt)) {
    return { ok: false, error: "invalid-observed-at", field: "observedAt" };
  }

  return {
    ok: true,
    ref: {
      kind,
      value,
      basisCid,
      observedAt,
      dataEqualsAuthority: false,
    },
  };
}

export function validateExternalRefs(refs) {
  if (!Array.isArray(refs)) {
    return { ok: false, error: "external-refs-must-be-array" };
  }
  if (refs.length > MAX_EXTERNAL_REFS) {
    return { ok: false, error: "too-many-external-refs" };
  }
  const normalized = [];
  for (let i = 0; i < refs.length; i += 1) {
    const res = validateExternalRef(refs[i]);
    if (!res.ok) return { ...res, index: i };
    normalized.push(res.ref);
  }
  return { ok: true, externalRefs: normalized, dataEqualsAuthority: false };
}

export function validatePreSealPayload(payload) {
  if (!isPlainObject(payload)) {
    return { ok: false, error: "invalid-payload" };
  }
  if (payload.externalRefs === undefined) {
    return { ok: true, payload, dataEqualsAuthority: false };
  }
  const check = validateExternalRefs(payload.externalRefs);
  if (!check.ok) return check;
  return {
    ok: true,
    payload: { ...payload, externalRefs: check.externalRefs },
    externalRefs: check.externalRefs,
    dataEqualsAuthority: false,
  };
}
