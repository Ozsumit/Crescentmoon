import test from "node:test";
import assert from "node:assert/strict";
import { parseChangelogInput } from "../lib/changelog-parser.js";

test("parseChangelogInput parses raw and fenced JSON objects", () => {
  const fenced = [
    "```json",
    JSON.stringify({
      version: "2.6.0",
      title: "Spring Update",
      subtitle: "Faster and cleaner.",
      entries: [
        { type: "feat", title: "Import Tool", description: "Paste JSON or MD." },
        { type: "fixed", title: "Crash fix", description: "Handled empty state." },
      ],
    }),
    "```",
  ].join("\n");

  const res = parseChangelogInput(fenced);
  assert.equal(res.ok, true);
  assert.equal(res.format, "json");
  assert.equal(res.patch.version, "2.6.0");
  assert.equal(res.patch.title, "Spring Update");
  assert.equal(res.patch.entries.length, 2);
  assert.equal(res.patch.entries[0].type, "new");
  assert.equal(res.patch.entries[1].type, "fixed");
});

test("parseChangelogInput parses plain JSON entry arrays", () => {
  const res = parseChangelogInput(
    JSON.stringify([{ type: "improved", title: "Speed", description: "2x faster" }]),
  );
  assert.equal(res.ok, true);
  assert.equal(res.count, 1);
  assert.equal(res.patch.entries[0].type, "improved");
});

test("parseChangelogInput parses Markdown changelogs", () => {
  const md = `
## v3.0.0 - Major Redesign
Subtitle: Everything is faster now.

### New
- **JSON Import**: Paste ChatGPT output directly.
- [fixed] **Typo**: Fixed footer link typo.

### Improved
- Search Speed — Instant debounced results.

### Fixed
- **Mobile Menu**: Closed properly on navigation.
  `.trim();

  const res = parseChangelogInput(md);
  assert.equal(res.ok, true);
  assert.equal(res.format, "markdown");
  assert.equal(res.patch.version, "3.0.0");
  assert.equal(res.patch.title, "Major Redesign");
  assert.equal(res.patch.subtitle, "Everything is faster now.");
  assert.equal(res.patch.entries.length, 4);
  assert.equal(res.patch.entries[0].type, "new");
  assert.equal(res.patch.entries[1].type, "fixed");
  assert.equal(res.patch.entries[2].type, "improved");
  assert.equal(res.patch.entries[3].type, "fixed");
});

test("parseChangelogInput rejects invalid or empty input", () => {
  assert.equal(parseChangelogInput("").ok, false);
  assert.equal(parseChangelogInput("{bad json").ok, false);
  assert.equal(parseChangelogInput("just some random text").ok, false);
});
