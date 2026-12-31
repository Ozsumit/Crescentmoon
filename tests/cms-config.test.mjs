import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SITE_CONFIG, mergeConfig } from "../lib/config-schema.js";
import { isSafeLinkUrl } from "../lib/cms-icons.js";

test("isSafeLinkUrl allows safe protocols and strips dangerous ones", () => {
  assert.equal(isSafeLinkUrl("/movie"), true);
  assert.equal(isSafeLinkUrl("#movies"), true);
  assert.equal(isSafeLinkUrl("https://cmoon.sumit.info.np"), true);
  assert.equal(isSafeLinkUrl("http://example.com"), true);
  assert.equal(isSafeLinkUrl("mailto:test@example.com"), true);
  assert.equal(isSafeLinkUrl("tel:+1234567890"), true);
  assert.equal(isSafeLinkUrl("javascript:alert(1)"), false);
  assert.equal(isSafeLinkUrl("data:text/html,<script>alert(1)</script>"), false);
  assert.equal(isSafeLinkUrl(""), false);
});

test("mergeConfig populates CMS defaults when stored config is empty", () => {
  const merged = mergeConfig({});
  assert.ok(Array.isArray(merged.navigation.items));
  assert.ok(merged.navigation.items.length >= 3);
  assert.ok(Array.isArray(merged.links.items));
  assert.ok(Array.isArray(merged.socialProfiles.items));
  assert.ok(Array.isArray(merged.team.members));
  assert.ok(Array.isArray(merged.footer.columns));
  assert.equal(merged.visual.borderRadius, "default");
  assert.equal(merged.visual.sectionSpacing, "default");
});

test("mergeConfig sanitizes unsafe URLs and invalid presets", () => {
  const merged = mergeConfig({
    visual: {
      borderRadius: "gigantic",
      sectionSpacing: "huge",
    },
    navigation: {
      items: [
        { id: "bad", label: "XSS", href: "javascript:alert(1)", enabled: true },
        { id: "ok", label: "Docs", href: "https://example.com", enabled: true },
      ],
    },
    links: {
      items: [
        {
          id: "l1",
          label: "Evil",
          url: "javascript:void(0)",
          category: "unknown-cat",
          placement: "nowhere",
        },
      ],
    },
    socialProfiles: {
      items: [
        {
          id: "s1",
          platform: "invalid",
          label: "Custom",
          url: "https://discord.gg/test",
        },
      ],
    },
    team: {
      layout: "exploded",
      columns: 9,
      members: [
        {
          id: "m1",
          name: "Alice",
          imageUrl: "javascript:alert(1)",
          website: "data:text/html,hi",
          socials: { github: "https://github.com/alice", x: "javascript:bad()" },
        },
      ],
    },
    footer: {
      columns: [
        {
          id: "c1",
          title: "Col",
          links: [{ id: "f1", label: "Bad", href: "javascript:alert(1)" }],
        },
      ],
    },
  });

  assert.equal(merged.visual.borderRadius, "default");
  assert.equal(merged.visual.sectionSpacing, "default");
  assert.equal(merged.navigation.items[0].href, "/");
  assert.equal(merged.navigation.items[1].href, "https://example.com");
  assert.equal(merged.links.items[0].url, "");
  assert.equal(merged.links.items[0].category, "custom");
  assert.equal(merged.links.items[0].placement, "footer");
  assert.equal(merged.socialProfiles.items[0].platform, "custom");
  assert.equal(merged.socialProfiles.items[0].url, "https://discord.gg/test");
  assert.equal(merged.team.layout, DEFAULT_SITE_CONFIG.team.layout);
  assert.equal(merged.team.columns, 2);
  assert.equal(merged.team.members[0].imageUrl, "");
  assert.equal(merged.team.members[0].website, "");
  assert.equal(merged.team.members[0].socials.github, "https://github.com/alice");
  assert.equal(merged.team.members[0].socials.x, "");
  assert.equal(merged.footer.columns[0].links[0].href, "#");
});
