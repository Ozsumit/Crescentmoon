import crypto from "node:crypto";

export const CATEGORY_MAP = Object.freeze({
  bug: {
    key: "bug",
    label: "bug",
    titlePrefix: "[Bug]",
    displayName: "Bug Report",
  },
  bug_report: {
    key: "bug",
    label: "bug",
    titlePrefix: "[Bug]",
    displayName: "Bug Report",
  },
  feature: {
    key: "enhancement",
    label: "enhancement",
    titlePrefix: "[Enhancement]",
    displayName: "Feature Request",
  },
  feature_request: {
    key: "enhancement",
    label: "enhancement",
    titlePrefix: "[Enhancement]",
    displayName: "Feature Request",
  },
  enhancement: {
    key: "enhancement",
    label: "enhancement",
    titlePrefix: "[Enhancement]",
    displayName: "Feature Request",
  },
  idea: {
    key: "enhancement",
    label: "enhancement",
    titlePrefix: "[Enhancement]",
    displayName: "Feature Request",
  },
  review: {
    key: "feedback",
    label: "feedback",
    titlePrefix: "[Feedback]",
    displayName: "General Feedback",
  },
  feedback: {
    key: "feedback",
    label: "feedback",
    titlePrefix: "[Feedback]",
    displayName: "General Feedback",
  },
  general: {
    key: "feedback",
    label: "feedback",
    titlePrefix: "[Feedback]",
    displayName: "General Feedback",
  },
  general_feedback: {
    key: "feedback",
    label: "feedback",
    titlePrefix: "[Feedback]",
    displayName: "General Feedback",
  },
  other: {
    key: "other",
    label: "other",
    titlePrefix: "[Other]",
    displayName: "Other",
  },
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const URL_REGEX = /https?:\/\/[^\s)]+/gi;

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX_REQUESTS = 5;
const DUPLICATE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const MAX_STORE_ENTRIES = 1000;

const rateLimitStore = new Map();
const duplicateStore = new Map();

export function categorizeFeedback(rawType) {
  if (typeof rawType !== "string") return null;
  const normalized = rawType.trim().toLowerCase().replace(/[\s-]+/g, "_");
  return CATEGORY_MAP[normalized] || null;
}

export function sanitizeText(input, { maxLength = 5000, singleLine = false } = {}) {
  if (typeof input !== "string") return "";

  let text = input
    // Strip ASCII control characters except tab/newline/CR
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/\r\n?/g, "\n");

  if (singleLine) {
    text = text.replace(/\n+/g, " ");
  }

  text = text.trim();
  if (text.length > maxLength) {
    text = text.slice(0, maxLength).trim();
  }
  return text;
}

export function preventIssueInjection(text) {
  if (typeof text !== "string" || !text) return "";

  return (
    text
      // Escape HTML tags to prevent HTML/script/tracking-img injection
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      // Neutralize markdown image syntax ![alt](url) to prevent tracking pixels
      .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, "\\[image: $1\\]($2)")
      // Neutralize @mentions so arbitrary GitHub users/teams are not pinged
      .replace(/(^|[\s(>])@([a-zA-Z0-9](?:[a-zA-Z0-9-]|\/[a-zA-Z0-9-])*)/g, "$1@\u200B$2")
      // Neutralize issue/PR cross-references (#123, GH-123)
      .replace(/(^|\s)#(\d+)/g, "$1#\u200B$2")
      .replace(/\bGH-(\d+)\b/gi, "GH-\u200B$1")
      // Neutralize GitHub slash commands at the start of any line
      .replace(/(^|\n)\s*\/([a-zA-Z]+)/g, "$1/\u200B$2")
  );
}

export function parseUserAgent(uaString) {
  if (typeof uaString !== "string" || !uaString.trim()) {
    return { browser: "Unknown", os: "Unknown" };
  }

  const ua = uaString.slice(0, 512);

  let os = "Unknown";
  if (/Windows NT 10\.0/i.test(ua)) os = "Windows 10/11";
  else if (/Windows/i.test(ua)) os = "Windows";
  else if (/iPhone|iPad|iPod/i.test(ua)) {
    const match = ua.match(/OS (\d+[_\.]\d+)/i);
    os = match ? `iOS ${match[1].replace("_", ".")}` : "iOS";
  } else if (/Android/i.test(ua)) {
    const match = ua.match(/Android (\d+(?:\.\d+)?)/i);
    os = match ? `Android ${match[1]}` : "Android";
  } else if (/Mac OS X/i.test(ua)) {
    const match = ua.match(/Mac OS X (\d+[_\.]\d+)/i);
    os = match ? `macOS ${match[1].replace("_", ".")}` : "macOS";
  } else if (/CrOS/i.test(ua)) os = "ChromeOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  let browser = "Unknown";
  if (/EdgA?\/(\d+)/i.test(ua)) {
    browser = `Edge ${ua.match(/EdgA?\/(\d+)/i)[1]}`;
  } else if (/OPR\/(\d+)/i.test(ua)) {
    browser = `Opera ${ua.match(/OPR\/(\d+)/i)[1]}`;
  } else if (/Firefox\/(\d+)/i.test(ua)) {
    browser = `Firefox ${ua.match(/Firefox\/(\d+)/i)[1]}`;
  } else if (/CriOS\/(\d+)/i.test(ua)) {
    browser = `Chrome ${ua.match(/CriOS\/(\d+)/i)[1]}`;
  } else if (/Chrome\/(\d+)/i.test(ua) && !/Chromium/i.test(ua)) {
    browser = `Chrome ${ua.match(/Chrome\/(\d+)/i)[1]}`;
  } else if (/Version\/(\d+(?:\.\d+)?).*Safari/i.test(ua)) {
    browser = `Safari ${ua.match(/Version\/(\d+(?:\.\d+)?)/i)[1]}`;
  } else if (/Safari/i.test(ua)) {
    browser = "Safari";
  }

  return { browser, os };
}

function sanitizePageUrl(rawUrl) {
  if (typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim().slice(0, 500);
  if (!trimmed) return "";

  if (trimmed.startsWith("/")) {
    return trimmed.split(/[\r\n]/)[0];
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "";
    }
    return `${parsed.origin}${parsed.pathname}${parsed.search}`;
  } catch {
    return "";
  }
}

export function validateFeedbackPayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { valid: false, error: "Invalid request payload." };
  }

  // Honeypot check
  if (typeof payload.website === "string" && payload.website.trim().length > 0) {
    return { valid: false, error: "Invalid submission.", isSpam: true };
  }

  const rawType = payload.type ?? payload.category;
  const category = categorizeFeedback(rawType);
  if (!category) {
    return { valid: false, error: "Please select a valid feedback category." };
  }

  const rawMessage = payload.message ?? payload.description;
  const message = sanitizeText(rawMessage, { maxLength: 5000, singleLine: false });
  if (message.length < 5) {
    return {
      valid: false,
      error: "Please provide at least 5 characters of feedback.",
    };
  }

  // Basic spam heuristic: excessive URLs
  const urlMatches = message.match(URL_REGEX);
  if (urlMatches && urlMatches.length > 5) {
    return {
      valid: false,
      error: "Feedback contains too many links.",
      isSpam: true,
    };
  }

  const title = sanitizeText(payload.title || "", {
    maxLength: 150,
    singleLine: true,
  });

  let email = "";
  if (typeof payload.email === "string" && payload.email.trim().length > 0) {
    const candidate = sanitizeText(payload.email, {
      maxLength: 254,
      singleLine: true,
    });
    if (!EMAIL_REGEX.test(candidate)) {
      return { valid: false, error: "Please enter a valid email address." };
    }
    email = candidate;
  }

  let rating = null;
  if (
    payload.rating !== undefined &&
    payload.rating !== null &&
    payload.rating !== ""
  ) {
    const num = Number(payload.rating);
    if (!Number.isInteger(num) || num < 1 || num > 5) {
      return { valid: false, error: "Rating must be between 1 and 5." };
    }
    rating = num;
  }

  const pageUrl = sanitizePageUrl(payload.pageUrl || "");

  return {
    valid: true,
    data: {
      rawType: typeof rawType === "string" ? rawType.trim().toLowerCase() : "",
      category,
      title,
      message,
      email,
      rating,
      pageUrl,
    },
  };
}

export function buildGitHubIssuePayload(data, meta = {}) {
  const { category, title, message, email, rating, pageUrl, rawType } = data;
  const timestamp = meta.timestamp || new Date().toISOString();
  const { browser, os } = parseUserAgent(meta.userAgent || "");
  const resolvedPageUrl = pageUrl || sanitizePageUrl(meta.referer || "");

  const summarySource = title || message.split("\n")[0] || category.displayName;
  const cleanSummary = preventIssueInjection(
    sanitizeText(summarySource, { maxLength: 90, singleLine: true }),
  );
  const issueTitle = `${category.titlePrefix} ${cleanSummary}`.slice(0, 120);

  const safeTitle = title ? preventIssueInjection(title) : null;
  const safeMessage = preventIssueInjection(message);
  const safeEmail = email || null;
  const safePageUrl = resolvedPageUrl
    ? preventIssueInjection(resolvedPageUrl)
    : "Not provided";

  const lines = [
    `### Feedback Details`,
    `- **Category:** ${category.displayName} (\`${category.label}\`)`,
  ];

  if (rawType === "review" && rating !== null) {
    lines.push(`- **Rating:** ${"★".repeat(rating)}${"☆".repeat(5 - rating)} (${rating}/5)`);
  }

  if (safeTitle) {
    lines.push(`- **Title:** ${safeTitle}`);
  }

  lines.push(
    `- **Submitted:** ${timestamp}`,
    `- **Page URL:** ${safePageUrl}`,
    `- **Browser / OS:** ${browser} / ${os}`,
    `- **Contact Email:** ${safeEmail || "Not provided"}`,
    ``,
    `### Description`,
    ``,
    safeMessage,
  );

  return {
    title: issueTitle,
    body: lines.join("\n"),
    labels: [category.label],
  };
}

export function getGitHubConfig(env = process.env) {
  const token = typeof env?.GITHUB_TOKEN === "string" ? env.GITHUB_TOKEN.trim() : "";
  const owner = typeof env?.GITHUB_OWNER === "string" ? env.GITHUB_OWNER.trim() : "";
  const repo = typeof env?.GITHUB_REPO === "string" ? env.GITHUB_REPO.trim() : "";

  if (!token || !owner || !repo) {
    return { configured: false, token: "", owner: "", repo: "" };
  }

  return { configured: true, token, owner, repo };
}

export function hashClientIdentifier(rawIp) {
  const ip = typeof rawIp === "string" && rawIp.trim() ? rawIp.trim() : "unknown";
  return crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

export function computeSubmissionFingerprint(data, clientKey = "anon") {
  const normalized = [
    clientKey,
    data.category.key,
    data.title.toLowerCase(),
    data.message.toLowerCase().replace(/\s+/g, " "),
    data.email.toLowerCase(),
  ].join("|");
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

function pruneMap(map, maxAgeMs, now) {
  if (map.size < MAX_STORE_ENTRIES) return;
  for (const [key, value] of map.entries()) {
    const ts = Array.isArray(value) ? value[value.length - 1] : value;
    if (!ts || now - ts > maxAgeMs) {
      map.delete(key);
    }
  }
}

export function checkRateLimit(
  clientKey,
  now = Date.now(),
  { windowMs = RATE_LIMIT_WINDOW_MS, maxRequests = RATE_LIMIT_MAX_REQUESTS } = {},
) {
  pruneMap(rateLimitStore, windowMs, now);
  const cutoff = now - windowMs;
  const timestamps = (rateLimitStore.get(clientKey) || []).filter(
    (ts) => ts > cutoff,
  );

  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateLimitStore.set(clientKey, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  rateLimitStore.set(clientKey, timestamps);
  return { allowed: true, remaining: maxRequests - timestamps.length };
}

export function isDuplicateSubmission(
  fingerprint,
  now = Date.now(),
  { windowMs = DUPLICATE_WINDOW_MS } = {},
) {
  pruneMap(duplicateStore, windowMs, now);
  const existing = duplicateStore.get(fingerprint);
  if (existing && now - existing < windowMs) {
    return true;
  }
  if (existing) {
    duplicateStore.delete(fingerprint);
  }
  return false;
}

export function recordSubmissionFingerprint(fingerprint, now = Date.now()) {
  duplicateStore.set(fingerprint, now);
}

export function resetFeedbackStores() {
  rateLimitStore.clear();
  duplicateStore.clear();
}

export async function createGitHubIssue({
  config,
  issuePayload,
  fetchImpl = fetch,
}) {
  if (!config?.configured) {
    return {
      ok: false,
      status: 503,
      error: "Feedback service is currently unavailable. Please try again later.",
    };
  }

  const endpoint = `https://api.github.com/repos/${encodeURIComponent(
    config.owner,
  )}/${encodeURIComponent(config.repo)}/issues`;

  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${config.token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
        "User-Agent": "CrescentMoon-Feedback/1.0",
      },
      body: JSON.stringify(issuePayload),
      signal:
        typeof AbortSignal !== "undefined" && AbortSignal.timeout
          ? AbortSignal.timeout(10000)
          : undefined,
    });
  } catch (err) {
    console.error("GitHub issue creation network error:", err?.message || err);
    return {
      ok: false,
      status: 502,
      error: "Unable to reach the feedback service. Please try again later.",
    };
  }

  if (response.ok) {
    const data = await response.json().catch(() => ({}));
    return {
      ok: true,
      status: 201,
      issueNumber: data?.number ?? null,
    };
  }

  const remaining = response.headers?.get?.("x-ratelimit-remaining");
  if (response.status === 429 || (response.status === 403 && remaining === "0")) {
    console.error("GitHub API rate limit exceeded:", response.status);
    return {
      ok: false,
      status: 503,
      error: "Feedback service is temporarily busy. Please try again shortly.",
    };
  }

  if (response.status === 401 || response.status === 403) {
    console.error("GitHub API authentication/permission error:", response.status);
    return {
      ok: false,
      status: 502,
      error: "Feedback service is currently unavailable. Please try again later.",
    };
  }

  console.error("GitHub API error creating issue:", response.status);
  return {
    ok: false,
    status: 502,
    error: "Failed to submit feedback. Please try again later.",
  };
}

const FEEDBACK_LABEL_SET = new Set(["bug", "enhancement", "feedback", "other"]);

function labelToFeedbackType(labels = []) {
  const names = labels.map((l) =>
    String(typeof l === "string" ? l : l?.name || "").toLowerCase(),
  );
  if (names.includes("bug")) return "bug";
  if (names.includes("enhancement")) return "feature";
  if (names.includes("feedback")) return "review";
  if (names.includes("other")) return "other";
  return "review";
}

function unescapeIssueText(text) {
  return String(text || "")
    .replace(/\u200B/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

export function isFeedbackIssue(issue) {
  if (!issue || issue.pull_request) return false;
  const labels = (issue.labels || []).map((l) =>
    String(typeof l === "string" ? l : l?.name || "").toLowerCase(),
  );
  if (labels.some((l) => FEEDBACK_LABEL_SET.has(l))) return true;
  const body = String(issue.body || "");
  if (body.includes("### Feedback Details")) return true;
  const title = String(issue.title || "");
  return /^\[(Bug|Enhancement|Feedback|Other)\]\s*/i.test(title);
}

export function parseFeedbackIssue(issue) {
  const body = String(issue?.body || "");
  const labels = (issue?.labels || [])
    .map((l) => (typeof l === "string" ? l : l?.name || ""))
    .filter(Boolean);

  const ratingMatch = body.match(/\*\*Rating:\*\*.*?\((\d)\/5\)/i);
  const emailMatch = body.match(/\*\*Contact Email:\*\*\s*(.+)/i);
  const pageUrlMatch = body.match(/\*\*Page URL:\*\*\s*(.+)/i);
  const browserMatch = body.match(/\*\*Browser \/ OS:\*\*\s*(.+)/i);
  const submittedMatch = body.match(/\*\*Submitted:\*\*\s*(.+)/i);
  const descMatch = body.match(/### Description\s*\n+([\s\S]*)$/);

  const rawEmail = emailMatch?.[1]?.trim() || "";
  const rawPageUrl = pageUrlMatch?.[1]?.trim() || "";
  const rawBrowser = browserMatch?.[1]?.trim() || "";
  const cleanMessage = descMatch
    ? unescapeIssueText(descMatch[1])
    : unescapeIssueText(body);

  const cleanTitle = unescapeIssueText(
    String(issue?.title || "").replace(
      /^\[(Bug|Enhancement|Feedback|Other)\]\s*/i,
      "",
    ),
  );

  return {
    id: `gh-${issue.number}`,
    source: "github",
    issueNumber: issue.number,
    issueUrl: issue.html_url || "",
    state: issue.state === "closed" ? "closed" : "open",
    type: labelToFeedbackType(labels),
    labels,
    title: cleanTitle,
    rating: ratingMatch ? Number(ratingMatch[1]) : null,
    email: rawEmail && rawEmail.toLowerCase() !== "not provided" ? unescapeIssueText(rawEmail) : "",
    pageUrl: rawPageUrl && rawPageUrl.toLowerCase() !== "not provided" ? unescapeIssueText(rawPageUrl) : "",
    browserOs: rawBrowser && rawBrowser.toLowerCase() !== "unknown / unknown" ? unescapeIssueText(rawBrowser) : "",
    message: cleanMessage || cleanTitle,
    createdAt: submittedMatch?.[1]?.trim() || issue.created_at || null,
  };
}

const GH_ISSUES_CACHE_TTL_MS = 60 * 1000;
const ghIssuesCache = new Map();

export async function fetchGitHubFeedbackIssues({
  config,
  state = "all",
  perPage = 100,
  forceRefresh = false,
  fetchImpl = fetch,
}) {
  if (!config?.configured) {
    return {
      ok: false,
      configured: false,
      issues: [],
      error: "GitHub feedback repository is not configured (missing GITHUB_TOKEN, GITHUB_OWNER, or GITHUB_REPO).",
    };
  }

  const safeState = ["open", "closed", "all"].includes(state) ? state : "all";
  const safePerPage = Math.min(Math.max(Number(perPage) || 100, 1), 100);
  const cacheKey = `${config.owner}/${config.repo}:${safeState}:${safePerPage}`;

  if (!forceRefresh && fetchImpl === fetch) {
    const cached = ghIssuesCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.value;
    }
  }
  const endpoint = `https://api.github.com/repos/${encodeURIComponent(
    config.owner,
  )}/${encodeURIComponent(
    config.repo,
  )}/issues?state=${safeState}&sort=created&direction=desc&per_page=${safePerPage}`;

  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: "GET",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${config.token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "CrescentMoon-Feedback/1.0",
      },
      cache: "no-store",
      signal:
        typeof AbortSignal !== "undefined" && AbortSignal.timeout
          ? AbortSignal.timeout(10000)
          : undefined,
    });
  } catch (err) {
    console.error("GitHub issue fetch network error:", err?.message || err);
    return {
      ok: false,
      configured: true,
      issues: [],
      error: "Unable to reach GitHub API.",
    };
  }

  if (!response.ok) {
    const status = response.status;
    console.error("GitHub API error fetching issues:", status);
    return {
      ok: false,
      configured: true,
      issues: [],
      error:
        status === 401 || status === 403
          ? "GitHub authentication failed or token lacks Issues read permission."
          : `GitHub API returned HTTP ${status}.`,
    };
  }

  const data = await response.json().catch(() => []);
  const rawList = Array.isArray(data) ? data : [];
  const issues = rawList.filter(isFeedbackIssue).map(parseFeedbackIssue);

  const result = {
    ok: true,
    configured: true,
    issues,
  };
  if (fetchImpl === fetch) {
    ghIssuesCache.set(cacheKey, {
      value: result,
      expiresAt: Date.now() + GH_ISSUES_CACHE_TTL_MS,
    });
  }
  return result;
}

export async function updateGitHubIssueState({
  config,
  issueNumber,
  state,
  fetchImpl = fetch,
}) {
  if (!config?.configured) {
    return {
      ok: false,
      error: "GitHub feedback repository is not configured.",
    };
  }
  const safeNum = Number(issueNumber);
  if (!Number.isInteger(safeNum) || safeNum <= 0) {
    return { ok: false, error: "Invalid issue number." };
  }
  if (state !== "open" && state !== "closed") {
    return { ok: false, error: "Invalid issue state." };
  }

  const endpoint = `https://api.github.com/repos/${encodeURIComponent(
    config.owner,
  )}/${encodeURIComponent(config.repo)}/issues/${safeNum}`;

  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: "PATCH",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${config.token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json",
        "User-Agent": "CrescentMoon-Feedback/1.0",
      },
      body: JSON.stringify({ state }),
      signal:
        typeof AbortSignal !== "undefined" && AbortSignal.timeout
          ? AbortSignal.timeout(10000)
          : undefined,
    });
  } catch (err) {
    console.error("GitHub issue update network error:", err?.message || err);
    return { ok: false, error: "Unable to reach GitHub API." };
  }

  if (!response.ok) {
    console.error("GitHub API error updating issue:", response.status);
    return {
      ok: false,
      error:
        response.status === 401 || response.status === 403
          ? "GitHub token lacks permission to update issues."
          : `GitHub API returned HTTP ${response.status}.`,
    };
  }

  const updated = await response.json().catch(() => null);
  return {
    ok: true,
    issue: updated ? parseFeedbackIssue(updated) : null,
  };
}
