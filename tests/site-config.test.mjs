import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SITE_CONFIG,
  validateSiteConfig,
  mergeConfig,
  buildDownloadUrl,
  isSafeHttpUrl,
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

<<<<<<< HEAD
test("mergeConfig preserves and sanitizes discovery sections config", () => {
  const merged = mergeConfig({
    homepage: {
      discovery: {
        moods: {
          title: "Pick a Vibe",
          eyebrow: "Curated",
          items: [
            {
              id: "test-mood",
              title: "Sci-Fi Nights",
              subtitle: "Space & time",
              icon: "Brain",
              imageUrl: "/abc123.jpg",
              mediaType: "movie",
              genres: "878",
              maxRuntime: 120,
              visible: true,
            },
          ],
        },
        services: {
          title: "Streaming Apps",
          items: [
            { id: "nf", name: "Netflix", providerId: "8", imageUrl: "javascript:alert(1)" },
          ],
        },
        justPremiered: {
          title: "Fresh Drops",
          daysBack: 60,
          itemLimit: 12,
        },
      },
    },
  });

  assert.equal(merged.homepage.discovery.moods.title, "Pick a Vibe");
  assert.equal(merged.homepage.discovery.moods.items.length, 1);
  assert.equal(merged.homepage.discovery.moods.items[0].imageUrl, "/abc123.jpg");
  assert.equal(merged.homepage.discovery.services.items[0].imageUrl, "");
  assert.equal(merged.homepage.discovery.justPremiered.daysBack, 60);
  assert.equal(merged.homepage.discovery.justPremiered.itemLimit, 12);

  // Legacy saved configs without discovery sections get them appended automatically
  const legacyMerged = mergeConfig({
    homepage: {
      sections: [
        { id: "spotlight", type: "spotlight", title: "Hero", visible: true, itemLimit: 5 },
        { id: "moods", type: "moods", title: "My Moods", visible: false, itemLimit: 6 },
      ],
    },
  });
  const types = legacyMerged.homepage.sections.map((s) => s.type);
  assert.ok(types.includes("moods"));
  assert.ok(types.includes("services"));
  assert.ok(types.includes("world"));
  assert.ok(types.includes("time_machine"));
  assert.ok(types.includes("just_premiered"));
  // Respects existing hidden/customized entry without duplicating
  const moodEntries = legacyMerged.homepage.sections.filter((s) => s.type === "moods");
  assert.equal(moodEntries.length, 1);
  assert.equal(moodEntries[0].visible, false);
  assert.equal(moodEntries[0].title, "My Moods");
});

=======
>>>>>>> 4c117f55cce432f46fd48eb7e36368641f0d2ade
test("downloads config defaults, validation, merge, and URL builder", () => {
  assert.equal(DEFAULT_SITE_CONFIG.downloads.enabled, true);
  assert.equal(DEFAULT_SITE_CONFIG.downloads.movieEnabled, true);
  assert.equal(DEFAULT_SITE_CONFIG.downloads.tvEnabled, true);
  assert.equal(isSafeHttpUrl("https://vidvault.to/movie/{id}"), true);
  assert.equal(isSafeHttpUrl("javascript:alert(1)"), false);

  assert.equal(
    buildDownloadUrl("https://vidvault.to/movie/{id}", { id: 550 }),
    "https://vidvault.to/movie/550",
  );
  assert.equal(
    buildDownloadUrl("https://vidvault.to/tv/{id}/{season}/{episode}", {
      id: 1399,
      season: 1,
      episode: 2,
    }),
    "https://vidvault.to/tv/1399/1/2",
  );
  assert.equal(buildDownloadUrl("javascript:alert(1)", { id: 550 }), "");

  assert.equal(
    validateSiteConfig({
      downloads: { movieUrlTemplate: "javascript:alert(1)" },
    }).valid,
    false,
  );
  assert.equal(
    validateSiteConfig({
      downloads: { tvUrlTemplate: "ftp://example.com/{id}" },
    }).valid,
    false,
  );
  assert.equal(
    validateSiteConfig({
      downloads: {
        movieUrlTemplate: "https://example.com/m/{id}",
        tvUrlTemplate: "https://example.com/t/{id}/{season}/{episode}",
      },
    }).valid,
    true,
  );

  const merged = mergeConfig({
    downloads: {
      enabled: false,
      movieEnabled: false,
      tvEnabled: true,
      openInNewTab: true,
      providerName: "CustomDL",
      movieUrlTemplate: "javascript:alert(1)",
      tvUrlTemplate: "https://example.com/tv/{id}/{season}/{episode}",
    },
  });
  assert.equal(merged.downloads.enabled, false);
  assert.equal(merged.downloads.movieEnabled, false);
  assert.equal(merged.downloads.tvEnabled, true);
  assert.equal(merged.downloads.openInNewTab, true);
  assert.equal(merged.downloads.providerName, "CustomDL");
  assert.equal(
    merged.downloads.movieUrlTemplate,
    DEFAULT_SITE_CONFIG.downloads.movieUrlTemplate,
  );
  assert.equal(
    merged.downloads.tvUrlTemplate,
    "https://example.com/tv/{id}/{season}/{episode}",
  );

  // App downloads (macOS, Windows, Android, iOS)
  assert.equal(DEFAULT_SITE_CONFIG.downloads.apps.mac.enabled, true);
  assert.equal(DEFAULT_SITE_CONFIG.downloads.apps.windows.enabled, false);
  assert.equal(DEFAULT_SITE_CONFIG.downloads.apps.android.enabled, false);
  assert.equal(DEFAULT_SITE_CONFIG.downloads.apps.ios.enabled, false);

  assert.equal(
    validateSiteConfig({
      downloads: { apps: { windows: { url: "javascript:alert(1)" } } },
    }).valid,
    false,
  );

  const mergedApps = mergeConfig({
    downloads: {
      apps: {
        windows: {
          enabled: true,
          url: "https://example.com/Cmoon-Setup.exe",
          version: "v2.0",
        },
        android: {
          enabled: true,
          url: "javascript:alert(1)",
        },
      },
    },
  });
  assert.equal(mergedApps.downloads.apps.windows.enabled, true);
  assert.equal(
    mergedApps.downloads.apps.windows.url,
    "https://example.com/Cmoon-Setup.exe",
  );
  assert.equal(mergedApps.downloads.apps.windows.version, "v2.0");
  assert.equal(mergedApps.downloads.apps.android.url, "");
});
