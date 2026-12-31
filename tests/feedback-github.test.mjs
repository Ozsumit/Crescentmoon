import test from "node:test";
import assert from "node:assert/strict";
import {
  categorizeFeedback,
  preventIssueInjection,
  parseUserAgent,
  validateFeedbackPayload,
  buildGitHubIssuePayload,
  getGitHubConfig,
  computeSubmissionFingerprint,
  checkRateLimit,
  isDuplicateSubmission,
  recordSubmissionFingerprint,
  resetFeedbackStores,
  createGitHubIssue,
  isFeedbackIssue,
  parseFeedbackIssue,
  fetchGitHubFeedbackIssues,
  updateGitHubIssueState,
} from "../lib/feedback-github.js";

test("categorizeFeedback maps all feedback types to expected GitHub labels", () => {
  assert.equal(categorizeFeedback("bug").label, "bug");
  assert.equal(categorizeFeedback("bug_report").label, "bug");
  assert.equal(categorizeFeedback("feature").label, "enhancement");
  assert.equal(categorizeFeedback("feature_request").label, "enhancement");
  assert.equal(categorizeFeedback("review").label, "feedback");
  assert.equal(categorizeFeedback("feedback").label, "feedback");
  assert.equal(categorizeFeedback("general").label, "feedback");
  assert.equal(categorizeFeedback("other").label, "other");
  assert.equal(categorizeFeedback("invalid-type"), null);
});

test("validateFeedbackPayload accepts valid input and rejects invalid or spam input", () => {
  const valid = validateFeedbackPayload({
    type: "bug",
    message: "Video player freezes after seeking on mobile Safari.",
    email: "user@example.com",
    pageUrl: "https://cmoon.app/watch/123",
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.data.category.label, "bug");
  assert.equal(valid.data.email, "user@example.com");

  // Short message
  const shortMsg = validateFeedbackPayload({ type: "bug", message: "hi" });
  assert.equal(shortMsg.valid, false);

  // Invalid email
  const badEmail = validateFeedbackPayload({
    type: "review",
    message: "Great app overall!",
    email: "not-an-email",
  });
  assert.equal(badEmail.valid, false);

  // Invalid rating
  const badRating = validateFeedbackPayload({
    type: "review",
    message: "Great app overall!",
    rating: 9,
  });
  assert.equal(badRating.valid, false);

  // Honeypot triggered
  const honeypot = validateFeedbackPayload({
    type: "review",
    message: "Automated bot spam message",
    website: "https://spam.example",
  });
  assert.equal(honeypot.valid, false);
  assert.equal(honeypot.isSpam, true);

  // Excessive URLs
  const linkSpam = validateFeedbackPayload({
    type: "other",
    message:
      "Check https://a.com https://b.com https://c.com https://d.com https://e.com https://f.com",
  });
  assert.equal(linkSpam.valid, false);
  assert.equal(linkSpam.isSpam, true);
});

test("preventIssueInjection neutralizes @mentions, issue refs, HTML tags, tracking pixels, and slash commands", () => {
  const raw =
    'Hello @octocat and @org/team! See #123 and GH-456.\n/assign @someone\n<script>alert(1)</script>\n![pixel](https://evil.com/p.png)';
  const safe = preventIssueInjection(raw);

  assert.ok(!safe.includes("@octocat"));
  assert.ok(!safe.includes("@org/team"));
  assert.ok(!safe.includes("#123"));
  assert.ok(!safe.includes("GH-456"));
  assert.ok(!safe.includes("<script>"));
  assert.ok(!safe.includes("![pixel]"));
  assert.ok(!safe.includes("\n/assign"));
  assert.ok(safe.includes("&lt;script&gt;"));
});

test("buildGitHubIssuePayload formats structured title, labels, and environment metadata", () => {
  const { data } = validateFeedbackPayload({
    type: "feature",
    title: "Add keyboard shortcuts",
    message: "Please add J/K/L playback shortcuts.",
    email: "dev@example.com",
    pageUrl: "https://cmoon.app/movie/42",
  });

  const issue = buildGitHubIssuePayload(data, {
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    timestamp: "2026-12-31T09:00:00.000Z",
  });

  assert.equal(issue.title, "[Enhancement] Add keyboard shortcuts");
  assert.deepEqual(issue.labels, ["enhancement"]);
  assert.ok(issue.body.includes("Feature Request"));
  assert.ok(issue.body.includes("Chrome 131 / macOS 10.15"));
  assert.ok(issue.body.includes("https://cmoon.app/movie/42"));
  assert.ok(issue.body.includes("2026-12-31T09:00:00.000Z"));
  assert.ok(issue.body.includes("dev@example.com"));
  assert.ok(issue.body.includes("Please add J/K/L playback shortcuts."));
});

test("parseUserAgent extracts browser and OS safely", () => {
  const ios = parseUserAgent(
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  );
  assert.equal(ios.browser, "Safari 18.1");
  assert.equal(ios.os, "iOS 18.1");
  assert.deepEqual(parseUserAgent(""), { browser: "Unknown", os: "Unknown" });
});

test("getGitHubConfig detects missing environment variables", () => {
  assert.equal(getGitHubConfig({}).configured, false);
  assert.equal(
    getGitHubConfig({ GITHUB_TOKEN: "tok", GITHUB_OWNER: "owner" }).configured,
    false,
  );
  const ok = getGitHubConfig({
    GITHUB_TOKEN: "github_pat_123",
    GITHUB_OWNER: "Ozsumit",
    GITHUB_REPO: "cmoon-feedback",
  });
  assert.equal(ok.configured, true);
});

test("createGitHubIssue succeeds on 201 and handles API/network errors without leaking credentials", async () => {
  const config = getGitHubConfig({
    GITHUB_TOKEN: "github_pat_secret_token",
    GITHUB_OWNER: "Ozsumit",
    GITHUB_REPO: "cmoon-feedback",
  });
  const issuePayload = {
    title: "[Bug] Test bug",
    body: "Body",
    labels: ["bug"],
  };

  // Success
  let capturedUrl = "";
  let capturedHeaders = {};
  const okResult = await createGitHubIssue({
    config,
    issuePayload,
    fetchImpl: async (url, init) => {
      capturedUrl = url;
      capturedHeaders = init.headers;
      return new Response(JSON.stringify({ number: 42 }), { status: 201 });
    },
  });
  assert.equal(okResult.ok, true);
  assert.equal(okResult.issueNumber, 42);
  assert.equal(
    capturedUrl,
    "https://api.github.com/repos/Ozsumit/cmoon-feedback/issues",
  );
  assert.equal(capturedHeaders.Authorization, "Bearer github_pat_secret_token");

  // Missing config
  const missingResult = await createGitHubIssue({
    config: { configured: false },
    issuePayload,
  });
  assert.equal(missingResult.ok, false);
  assert.equal(missingResult.status, 503);

  // Invalid token (401)
  const authFail = await createGitHubIssue({
    config,
    issuePayload,
    fetchImpl: async () =>
      new Response(JSON.stringify({ message: "Bad credentials" }), {
        status: 401,
      }),
  });
  assert.equal(authFail.ok, false);
  assert.equal(authFail.status, 502);
  assert.ok(!authFail.error.includes("Bad credentials"));
  assert.ok(!authFail.error.includes("github_pat_secret_token"));

  // Rate limit (429)
  const rateLimited = await createGitHubIssue({
    config,
    issuePayload,
    fetchImpl: async () => new Response("rate limit", { status: 429 }),
  });
  assert.equal(rateLimited.ok, false);
  assert.equal(rateLimited.status, 503);

  // Network error
  const netFail = await createGitHubIssue({
    config,
    issuePayload,
    fetchImpl: async () => {
      throw new Error("ECONNRESET");
    },
  });
  assert.equal(netFail.ok, false);
  assert.equal(netFail.status, 502);
  assert.ok(!netFail.error.includes("ECONNRESET"));
});

test("rate limiting and duplicate submission prevention enforce limits and windows", () => {
  resetFeedbackStores();
  const now = 1_700_000_000_000;

  // Rate limit: 5 allowed, 6th blocked
  for (let i = 0; i < 5; i++) {
    assert.equal(checkRateLimit("client-1", now + i * 1000).allowed, true);
  }
  const blocked = checkRateLimit("client-1", now + 6000);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec > 0);

  // Allowed again after window expires
  assert.equal(
    checkRateLimit("client-1", now + 10 * 60 * 1000 + 1000).allowed,
    true,
  );

  // Duplicate detection
  const { data } = validateFeedbackPayload({
    type: "bug",
    message: "Subtitles do not sync properly.",
  });
  const fp = computeSubmissionFingerprint(data, "client-1");
  assert.equal(isDuplicateSubmission(fp, now), false);
  recordSubmissionFingerprint(fp, now);
  assert.equal(isDuplicateSubmission(fp, now + 30_000), true);
  assert.equal(isDuplicateSubmission(fp, now + 6 * 60 * 1000), false);
});

test("parseFeedbackIssue extracts fields from formatted GitHub issue body", () => {
  const issue = {
    number: 42,
    html_url: "https://github.com/org/private/issues/42",
    state: "open",
    title: "[Bug] Player stutters on mobile",
    labels: [{ name: "bug" }],
    created_at: "2026-12-30T10:00:00Z",
    body: [
      "### Feedback Details",
      "- **Category:** Bug Report (`bug`)",
      "- **Title:** Player stutters on mobile",
      "- **Submitted:** 2026-12-30T10:00:00.000Z",
      "- **Page URL:** /movie/550",
      "- **Browser / OS:** Chrome 131 / Android 14",
      "- **Contact Email:** user@example.com",
      "",
      "### Description",
      "",
      "Playback pauses every 5 seconds.",
    ].join("\n"),
  };

  assert.equal(isFeedbackIssue(issue), true);
  assert.equal(isFeedbackIssue({ ...issue, pull_request: {} }), false);

  const parsed = parseFeedbackIssue(issue);
  assert.equal(parsed.id, "gh-42");
  assert.equal(parsed.source, "github");
  assert.equal(parsed.issueNumber, 42);
  assert.equal(parsed.type, "bug");
  assert.equal(parsed.title, "Player stutters on mobile");
  assert.equal(parsed.email, "user@example.com");
  assert.equal(parsed.pageUrl, "/movie/550");
  assert.equal(parsed.browserOs, "Chrome 131 / Android 14");
  assert.equal(parsed.message, "Playback pauses every 5 seconds.");
});

test("fetchGitHubFeedbackIssues filters PRs and unrelated issues", async () => {
  const config = { configured: true, token: "ghp_test", owner: "org", repo: "priv" };
  const result = await fetchGitHubFeedbackIssues({
    config,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => [
        {
          number: 1,
          state: "open",
          title: "[Feedback] Great app",
          labels: [{ name: "feedback" }],
          body: "### Feedback Details\n- **Rating:** ★★★★★ (5/5)\n\n### Description\n\nLove the UI!",
        },
        {
          number: 2,
          state: "open",
          title: "Unrelated chore",
          labels: [{ name: "chore" }],
          body: "Update deps",
        },
        {
          number: 3,
          state: "open",
          title: "[Bug] PR not issue",
          labels: [{ name: "bug" }],
          pull_request: { url: "..." },
          body: "### Feedback Details",
        },
      ],
    }),
  });

  assert.equal(result.ok, true);
  assert.equal(result.issues.length, 1);
  assert.equal(result.issues[0].issueNumber, 1);
  assert.equal(result.issues[0].rating, 5);
  assert.equal(result.issues[0].message, "Love the UI!");
});

test("updateGitHubIssueState validates inputs and calls PATCH", async () => {
  const config = { configured: true, token: "ghp_test", owner: "org", repo: "priv" };
  const invalid = await updateGitHubIssueState({ config, issueNumber: -1, state: "closed" });
  assert.equal(invalid.ok, false);

  let calledMethod = "";
  let calledBody = "";
  const ok = await updateGitHubIssueState({
    config,
    issueNumber: 7,
    state: "closed",
    fetchImpl: async (_url, opts) => {
      calledMethod = opts.method;
      calledBody = opts.body;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          number: 7,
          state: "closed",
          title: "[Bug] Fixed",
          labels: [{ name: "bug" }],
          body: "### Description\n\nResolved.",
        }),
      };
    },
  });

  assert.equal(ok.ok, true);
  assert.equal(calledMethod, "PATCH");
  assert.equal(calledBody, JSON.stringify({ state: "closed" }));
  assert.equal(ok.issue.state, "closed");
});
