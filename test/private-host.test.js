import assert from "node:assert/strict";
import { test } from "node:test";
import { isPrivateOrLoopbackHost } from "../src/private-host.js";
import { validateYataverseSqlEndpoint } from "../src/yataverse-sql.js";
import hosts from "./fixtures/private-hosts.json" with { type: "json" };

const answer = (host) => validateYataverseSqlEndpoint(`https://${host}/ontology/v2/sql`);

for (const host of [...hosts.private, ...hosts.translated]) {
  test(`never goes to ${host}`, () => {
    assert.equal(isPrivateOrLoopbackHost(host), true);
    assert.equal(answer(host).error, "ssrf-host-forbidden");
  });
}

for (const host of hosts.public) {
  test(`still goes to ${host}`, () => {
    assert.equal(isPrivateOrLoopbackHost(host), false);
    // Only yataverse.com is trusted; the others are refused for that reason, not as private.
    assert.equal(answer(host).error, host === "yataverse.com" ? undefined : "untrusted-host-forbidden");
  });
}
