import test from "node:test";
import assert from "node:assert/strict";
import { MOVIE_SERVERS, TV_SERVERS } from "../lib/config.js";

test("default video server lists are non-empty and well-formed", () => {
  assert.ok(Array.isArray(MOVIE_SERVERS) && MOVIE_SERVERS.length > 0);
  assert.ok(Array.isArray(TV_SERVERS) && TV_SERVERS.length > 0);

  for (const server of [...MOVIE_SERVERS, ...TV_SERVERS]) {
    assert.ok(typeof server.name === "string" && server.name.length > 0);
    assert.ok(typeof server.url === "string" && server.url.startsWith("https://"));
    assert.ok(["query", "path-slash", "path-hyphen-mapi", "cinesrc"].includes(server.paramStyle));
  }
});
