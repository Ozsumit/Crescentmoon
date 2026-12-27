import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SITE_CONFIG,
  validateSiteConfig,
  mergeConfig,
} from "../lib/config-schema.js";

test("DEFAULT_SITE_CONFIG contains required sections and defaults", () => {
  assert.ok(DEFAULT_SITE_CONFIG.general.siteName);
  assert.ok(Array.isArray(DEFAULT_SITE_CONFIG.homepage.sections));
  assert.ok(DEFAULT_SITE_CONFIG.homepage.sections.length >= 4);
  assert.equal(typeof DEFAULT_SITE_CONFIG.homepage.contentOverrides, "object");
  assert.ok(DEFAULT_SITE_CONFIG.seo);
  assert.ok(DEFAULT_SITE_CONFIG.performance);
});

test("validateSiteConfig accepts valid config and rejects invalid inputs", () => {
  assert.equal(validateSiteConfig(DEFAULT_SITE_CONFIG).valid, true);
  assert.equal(validateSiteConfig(null).valid, false);
  assert.equal(
    validateSiteConfig({ general: { siteName: "   " } }).valid,
    false,
  );
  assert.equal(
    validateSiteConfig({ visual: { accentColor: "not-a-hex" } }).valid,
    false,
  );
  assert.equal(
    validateSiteConfig({ visual: { accentColor: "#6366f1" } }).valid,
    true,
  );
});

test("mergeConfig preserves homepage layout, features, and announcement frequency", () => {
  const merged = mergeConfig({
    general: {
      announcement: {
        id: "ann-1",
        enabled: true,
        text: "Welcome",
        frequency: "every_third",
        displayStyle: "modal",
        variant: "promo",
      },
    },
    homepage: {
      defaultLayout: "editorial",
      allowLayoutSwitch: false,
      browseMode: "infinite",
      allowBrowseModeSwitch: false,
      features: {
        showQuickFilters: false,
        compactGrid: true,
      },
    },
  });

  assert.equal(merged.general.announcement.frequency, "every_third");
  assert.equal(merged.general.announcement.displayStyle, "modal");
  assert.equal(merged.general.announcement.variant, "promo");
  assert.equal(merged.general.announcementEnabled, true);
  assert.equal(merged.homepage.defaultLayout, "editorial");
  assert.equal(merged.homepage.allowLayoutSwitch, false);
  assert.equal(merged.homepage.browseMode, "infinite");
  assert.equal(merged.homepage.allowBrowseModeSwitch, false);
  assert.equal(merged.homepage.features.showQuickFilters, false);
  assert.equal(merged.homepage.features.compactGrid, true);
});
