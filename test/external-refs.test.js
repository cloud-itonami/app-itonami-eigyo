import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ALLOWED_EXTERNAL_REF_KINDS,
  MAX_EXTERNAL_REFS,
  detectPiiOrSecret,
  isValidBasisCid,
  isValidIsoTimestamp,
  validateExternalRef,
  validateExternalRefs,
  validatePreSealPayload,
} from "../src/external-refs.js";
import { createAccount, createOpportunity, createStore } from "../src/sfa.js";
import { openPayload, sealPayload } from "../src/seal.js";

// Synthetic public corporate fixtures only — zero real PII or secrets.
const BASIS_CID = "bafkreidpqs2v47d2vc4rwvw4dwvemrsk677y7b5rkmnefcl4gmjtioz2zq";
const OBSERVED_AT = "2026-12-31T12:00:00.000Z";
const PASS = "synthetic-external-refs-passphrase";

const VALID_SAMPLES = [
  { kind: "lei", value: "5493001KJTIIGC8Y1R12" },
  { kind: "jp-corporate-number", value: "1234567890123" },
  { kind: "sec-cik", value: "0000320193" },
  { kind: "domain", value: "example.invalid" },
  { kind: "yataverse-eid", value: "wave9:hojin/synthetic-001" },
  { kind: "basis-cid", value: BASIS_CID },
];

// Assemble negative-control PII/secret tokens dynamically so static scanners
// do not confuse synthetic test vectors with real credentials or addresses.
const FAKE_EMAIL = ["contact", "example.invalid"].join("@");
const FAKE_BEARER = ["Bearer", "syntheticTokenValue12345"].join(" ");
const FAKE_SK_TOKEN = ["sk", "ant", "synthetic123456789012"].join("-");
const FAKE_GH_TOKEN = ["ghp", "SyntheticToken0123456789"].join("_");
const FAKE_LIN_TOKEN = ["lin", "api", "SyntheticKey012345"].join("_");
const FAKE_AWS_KEY = ["AKIA", "0000000000000000"].join("");
const FAKE_PEM = `${"-".repeat(5)}BEGIN PRIVATE KEY${"-".repeat(5)}`;
const FAKE_JWT = ["eyJhbGciOiJIUzI1NiJ9", "eyJzdWIiOiJzeW50aGV0aWMifQ", "syntheticSig123"].join(".");

describe("externalRefs positive validation (all 6 allowed kinds)", () => {
  it("exposes exactly the 6 public corporate reference kinds", () => {
    assert.deepEqual([...ALLOWED_EXTERNAL_REF_KINDS], [
      "lei",
      "jp-corporate-number",
      "sec-cik",
      "domain",
      "yataverse-eid",
      "basis-cid",
    ]);
  });

  it("accepts all 6 allowed kinds with provenance and dataEqualsAuthority: false", () => {
    for (const sample of VALID_SAMPLES) {
      const res = validateExternalRef({
        ...sample,
        basisCid: BASIS_CID,
        observedAt: OBSERVED_AT,
        dataEqualsAuthority: false,
      });
      assert.equal(res.ok, true, `expected ${sample.kind} valid`);
      assert.deepEqual(res.ref, {
        kind: sample.kind,
        value: sample.value,
        basisCid: BASIS_CID,
        observedAt: OBSERVED_AT,
        dataEqualsAuthority: false,
      });
    }
  });

  it("defaults dataEqualsAuthority to false and accepts offset ISO-8601 timestamps", () => {
    const res = validateExternalRef({
      kind: "domain",
      value: "xn--wgv71a119e.jp",
      basisCid: "Qm" + "1".repeat(44),
      observedAt: "2026-12-31T21:00:00+09:00",
    });
    assert.equal(res.ok, true);
    assert.equal(res.ref.dataEqualsAuthority, false);
    assert.equal(isValidBasisCid("bafy-synthetic-cid"), true);
    assert.equal(isValidIsoTimestamp("2026-12-31T21:00:00+09:00"), true);
  });

  it("validates pre-seal payloads with and without externalRefs", () => {
    const withoutRefs = validatePreSealPayload({ name: "Synthetic Co 000" });
    assert.equal(withoutRefs.ok, true);
    assert.equal(withoutRefs.dataEqualsAuthority, false);
    assert.equal("externalRefs" in withoutRefs.payload, false);

    const refs = VALID_SAMPLES.map((s) => ({
      ...s,
      basisCid: BASIS_CID,
      observedAt: OBSERVED_AT,
    }));
    const withRefs = validatePreSealPayload({ name: "Synthetic Co 000", externalRefs: refs });
    assert.equal(withRefs.ok, true);
    assert.equal(withRefs.externalRefs.length, 6);
    assert.equal(withRefs.payload.externalRefs[0].dataEqualsAuthority, false);
  });
});

describe("externalRefs backwards compatibility with src/sfa.js and E2EE sealing", () => {
  it("keeps accounts and opportunities without externalRefs unchanged", () => {
    const store = createStore();
    const accRes = createAccount(store, { name: "Synthetic Co 000" });
    assert.equal(accRes.ok, true);
    assert.equal("externalRefs" in accRes.account, false);

    const oppRes = createOpportunity(store, {
      name: "Synthetic Deal Alpha",
      amount: 5000,
      probability: 40,
      accountId: accRes.account.id,
      ownerId: "synthetic-owner",
    });
    assert.equal(oppRes.ok, true);
    assert.equal("externalRefs" in oppRes.opportunity, false);
  });

  it("attaches validated externalRefs and rejects invalid refs without mutating store", () => {
    const store = createStore();
    const badAcc = createAccount(store, {
      name: "Rejected Co",
      externalRefs: [{ kind: "email", value: FAKE_EMAIL, basisCid: BASIS_CID, observedAt: OBSERVED_AT }],
    });
    assert.equal(badAcc.ok, false);
    assert.equal(store.accounts.size, 0);

    const refs = [
      { kind: "lei", value: "5493001KJTIIGC8Y1R12", basisCid: BASIS_CID, observedAt: OBSERVED_AT },
    ];
    const goodAcc = createAccount(store, { name: "Synthetic Co 001", externalRefs: refs });
    assert.equal(goodAcc.ok, true);
    assert.equal(goodAcc.account.externalRefs[0].dataEqualsAuthority, false);

    const badOpp = createOpportunity(store, {
      name: "Rejected Deal",
      accountId: goodAcc.account.id,
      externalRefs: [{ kind: "domain", value: FAKE_BEARER, basisCid: BASIS_CID, observedAt: OBSERVED_AT }],
    });
    assert.equal(badOpp.ok, false);
    assert.equal(store.opportunities.size, 0);

    const goodOpp = createOpportunity(store, {
      name: "Synthetic Deal Beta",
      amount: 1000,
      probability: 50,
      accountId: goodAcc.account.id,
      ownerId: "synthetic-owner",
      externalRefs: refs,
    });
    assert.equal(goodOpp.ok, true);
    assert.deepEqual(goodOpp.opportunity.externalRefs, goodAcc.account.externalRefs);
  });

  it("round-trips pre-seal payload with externalRefs through E2EE v2 without plaintext leakage", async () => {
    const store = createStore();
    const refs = [
      { kind: "jp-corporate-number", value: "1234567890123", basisCid: BASIS_CID, observedAt: OBSERVED_AT },
    ];
    const { account } = createAccount(store, { name: "Synthetic Co 002", externalRefs: refs });
    const checked = validatePreSealPayload(account);
    assert.equal(checked.ok, true);

    const envelope = await sealPayload(checked.payload, PASS);
    const serialized = JSON.stringify(envelope);
    assert.equal(serialized.includes("1234567890123"), false);
    assert.equal(serialized.includes(BASIS_CID), false);
    assert.equal(serialized.includes("Synthetic Co 002"), false);

    const opened = await openPayload(envelope, PASS);
    assert.deepEqual(opened, checked.payload);
  });
});

describe("externalRefs fail-closed negative controls (PII, secrets, malformed inputs)", () => {
  it("rejects unsupported kinds and person/personal prefixes", () => {
    for (const kind of ["email", "phone", "linkedin", "", "personal", "person:id", "personal_id"]) {
      const res = validateExternalRef({
        kind,
        value: "example.invalid",
        basisCid: BASIS_CID,
        observedAt: OBSERVED_AT,
      });
      assert.equal(res.ok, false, `expected kind ${kind} rejected`);
    }
    for (const value of ["person:12345", "personal:acct", "person/abc", "personal-note"]) {
      const res = validateExternalRef({
        kind: "yataverse-eid",
        value,
        basisCid: BASIS_CID,
        observedAt: OBSERVED_AT,
      });
      assert.equal(res.ok, false, `expected value ${value} rejected`);
      assert.equal(res.error, "pii-prefix-forbidden");
    }
  });

  it("rejects emails and phone numbers", () => {
    assert.equal(detectPiiOrSecret(FAKE_EMAIL).code, "pii-email-forbidden");
    for (const phone of ["+81-3-1234-5678", "03-1234-5678", "090-1234-5678", "09012345678", "tel:0312345678", "(555) 123-4567"]) {
      assert.equal(detectPiiOrSecret(phone).code, "pii-phone-forbidden", phone);
      const res = validateExternalRef({
        kind: "yataverse-eid",
        value: phone,
        basisCid: BASIS_CID,
        observedAt: OBSERVED_AT,
      });
      assert.equal(res.ok, false, `expected phone ${phone} rejected`);
    }
    const emailRes = validateExternalRef({
      kind: "domain",
      value: FAKE_EMAIL,
      basisCid: BASIS_CID,
      observedAt: OBSERVED_AT,
    });
    assert.equal(emailRes.ok, false);
    assert.equal(emailRes.error, "pii-email-forbidden");
  });

  it("rejects bearer, API tokens, JWTs, and PEM private key headers", () => {
    for (const secret of [FAKE_BEARER, FAKE_SK_TOKEN, FAKE_GH_TOKEN, FAKE_LIN_TOKEN, FAKE_AWS_KEY, FAKE_PEM, FAKE_JWT]) {
      assert.equal(detectPiiOrSecret(secret).code, "secret-forbidden");
      const res = validateExternalRef({
        kind: "yataverse-eid",
        value: secret,
        basisCid: BASIS_CID,
        observedAt: OBSERVED_AT,
      });
      assert.equal(res.ok, false);
    }
  });

  it("rejects malformed formats, control chars, whitespace, oversize, bad provenance, and extra keys", () => {
    const badCases = [
      { kind: "lei", value: "SHORT" },
      { kind: "lei", value: "5493001kjtiigc8y1r12" },
      { kind: "jp-corporate-number", value: "0234567890123" },
      { kind: "jp-corporate-number", value: "123456789012" },
      { kind: "sec-cik", value: "0000000000" },
      { kind: "sec-cik", value: "320193" },
      { kind: "domain", value: "localhost" },
      { kind: "domain", value: "host.internal" },
      { kind: "domain", value: "bad domain.invalid" },
      { kind: "yataverse-eid", value: "a/../b" },
      { kind: "yataverse-eid", value: "a//b" },
      { kind: "yataverse-eid", value: "bad\nvalue" },
      { kind: "yataverse-eid", value: "bad\u0000value" },
      { kind: "yataverse-eid", value: "a".repeat(257) },
      { kind: "basis-cid", value: "not-a-cid" },
    ];
    for (const c of badCases) {
      const res = validateExternalRef({ ...c, basisCid: BASIS_CID, observedAt: OBSERVED_AT });
      assert.equal(res.ok, false, `expected ${c.kind}:${c.value} rejected`);
    }

    assert.equal(
      validateExternalRef({ kind: "domain", value: "example.invalid", basisCid: "bad", observedAt: OBSERVED_AT }).ok,
      false,
    );
    assert.equal(
      validateExternalRef({ kind: "domain", value: "example.invalid", basisCid: BASIS_CID, observedAt: "2026-02-31T00:00:00Z" }).ok,
      false,
    );
    assert.equal(
      validateExternalRef({ kind: "domain", value: "example.invalid", basisCid: BASIS_CID, observedAt: "not-a-date" }).ok,
      false,
    );
    assert.equal(
      validateExternalRef({ kind: "domain", value: "example.invalid", basisCid: BASIS_CID, observedAt: OBSERVED_AT, dataEqualsAuthority: true }).ok,
      false,
    );
    assert.equal(
      validateExternalRef({ kind: "domain", value: "example.invalid", basisCid: BASIS_CID, observedAt: OBSERVED_AT, extra: "nope" }).ok,
      false,
    );
    assert.equal(validateExternalRefs("not-array").ok, false);
    const tooMany = Array.from({ length: MAX_EXTERNAL_REFS + 1 }, () => ({
      kind: "domain",
      value: "example.invalid",
      basisCid: BASIS_CID,
      observedAt: OBSERVED_AT,
    }));
    assert.equal(validateExternalRefs(tooMany).error, "too-many-external-refs");
    assert.equal(validatePreSealPayload(null).ok, false);
  });

  it("source hygiene: no R2, no console.log, no raw PEM markers", () => {
    const src = readFileSync(new URL("../src/external-refs.js", import.meta.url), "utf8");
    const beginMarker = "-".repeat(5) + "BEGIN";
    assert.equal(src.includes("R2."), false);
    assert.equal(src.includes("r2_buckets"), false);
    assert.equal(src.includes("console.log"), false);
    assert.equal(src.includes(beginMarker), false);
  });
});
