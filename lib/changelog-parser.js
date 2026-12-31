const VALID_TYPES = new Set(["new", "improved", "fixed"]);

export const CHATGPT_CHANGELOG_PROMPT = `Generate a changelog for my streaming website Cmoon in either JSON or Markdown format.

Return ONLY a JSON code block using this exact schema:
\`\`\`json
{
  "version": "2.6.0",
  "title": "What's New",
  "subtitle": "Short one-line summary of this release.",
  "badgeLabel": "Update",
  "ctaLabel": "Got it",
  "autoOpen": true,
  "entries": [
    {
      "type": "new",
      "title": "Feature name",
      "description": "Concise user-facing explanation."
    },
    {
      "type": "improved",
      "title": "Improvement name",
      "description": "What got faster or better."
    },
    {
      "type": "fixed",
      "title": "Bug fix name",
      "description": "What issue was resolved."
    }
  ]
}
\`\`\`

Rules:
- "type" must be one of: "new", "improved", "fixed".
- Keep titles under 60 characters and descriptions under 160 characters.
- Here are my rough release notes to turn into the changelog:
[PASTE YOUR NOTES OR COMMITS HERE]`;

function normalizeEntryType(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (["new", "added", "add", "feature", "feat"].includes(s)) return "new";
  if (
    [
      "improved",
      "improvement",
      "changed",
      "update",
      "updated",
      "perf",
      "performance",
      "enhanced",
    ].includes(s)
  ) {
    return "improved";
  }
  if (["fixed", "fix", "bug", "bugfix", "resolved", "patch"].includes(s)) {
    return "fixed";
  }
  return "new";
}

function stripCodeFences(input) {
  const trimmed = String(input || "").trim();
  const match = trimmed.match(/^```(?:json|markdown|md)?\s*\n([\s\S]*?)\n```$/i);
  return match ? match[1].trim() : trimmed;
}

function normalizeEntry(raw, idx) {
  if (!raw || typeof raw !== "object") return null;
  const title = String(raw.title || "").trim().slice(0, 100);
  const description = String(raw.description || "").trim().slice(0, 300);
  if (!title && !description) return null;
  const type = VALID_TYPES.has(raw.type) ? raw.type : normalizeEntryType(raw.type);
  return {
    id: `cl-${Date.now()}-${idx}`,
    type,
    title: title || "Update",
    description,
  };
}

export function parseChangelogJson(rawText) {
  const cleaned = stripCodeFences(rawText);
  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    return {
      ok: false,
      error: `Invalid JSON: ${err?.message || "Could not parse input."}`,
    };
  }

  // Allow either full object or plain entries array
  if (Array.isArray(parsed)) {
    const entries = parsed.map(normalizeEntry).filter(Boolean).slice(0, 30);
    if (entries.length === 0) {
      return { ok: false, error: "JSON array contains no valid entries." };
    }
    return { ok: true, format: "json", patch: { entries }, count: entries.length };
  }

  if (!parsed || typeof parsed !== "object") {
    return { ok: false, error: "JSON must be an object or an array of entries." };
  }

  const patch = {};
  if (typeof parsed.version === "string" && parsed.version.trim()) {
    patch.version = parsed.version.trim().slice(0, 32);
  }
  if (typeof parsed.title === "string" && parsed.title.trim()) {
    patch.title = parsed.title.trim().slice(0, 100);
  }
  if (typeof parsed.subtitle === "string") {
    patch.subtitle = parsed.subtitle.trim().slice(0, 200);
  }
  if (typeof parsed.badgeLabel === "string" && parsed.badgeLabel.trim()) {
    patch.badgeLabel = parsed.badgeLabel.trim().slice(0, 32);
  }
  if (typeof parsed.ctaLabel === "string" && parsed.ctaLabel.trim()) {
    patch.ctaLabel = parsed.ctaLabel.trim().slice(0, 32);
  }
  if (typeof parsed.autoOpen === "boolean") {
    patch.autoOpen = parsed.autoOpen;
  }

  const entries = Array.isArray(parsed.entries)
    ? parsed.entries.map(normalizeEntry).filter(Boolean).slice(0, 30)
    : [];

  if (entries.length > 0) {
    patch.entries = entries;
  }

  if (Object.keys(patch).length === 0) {
    return { ok: false, error: "No recognized changelog fields found in JSON." };
  }

  return { ok: true, format: "json", patch, count: entries.length };
}

export function parseChangelogMarkdown(rawText) {
  const cleaned = stripCodeFences(rawText);
  const lines = cleaned.split(/\r?\n/);

  const patch = {};
  const entries = [];
  let currentType = "new";

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Version header or key line: "# v2.6.0", "## 2.6.0 - What's New", "Version: 2.6.0"
    const versionLine = line.match(
      /^(?:#{1,2}\s*)?(?:version\s*:\s*|v)(\d+\.\d+(?:\.\d+)?(?:-[\w.-]+)?)(?:\s*[-—:]\s*(.+))?$/i,
    );
    if (versionLine && !patch.version) {
      patch.version = versionLine[1].slice(0, 32);
      if (versionLine[2] && !patch.title) {
        patch.title = versionLine[2].trim().slice(0, 100);
      }
      continue;
    }

    // Main title heading: "# What's New"
    const h1Match = line.match(/^#\s+(.+)$/);
    if (h1Match && !patch.title) {
      patch.title = h1Match[1].trim().slice(0, 100);
      continue;
    }

    // Section heading: "### New", "## Fixed", "## Improvements"
    const headingMatch = line.match(/^#{2,4}\s+(.+)$/);
    if (headingMatch) {
      const headingText = headingMatch[1].trim().toLowerCase();
      if (/fix|bug|resolv|patch/.test(headingText)) currentType = "fixed";
      else if (/improv|chang|updat|perf|enhanc/.test(headingText)) {
        currentType = "improved";
      } else if (/new|add|feat/.test(headingText)) {
        currentType = "new";
      }
      continue;
    }

    // Subtitle line: "Subtitle: ..."
    const subtitleMatch = line.match(/^(?:subtitle|summary)\s*:\s*(.+)$/i);
    if (subtitleMatch && !patch.subtitle) {
      patch.subtitle = subtitleMatch[1].trim().slice(0, 200);
      continue;
    }

    // Bullet entry: "- [new] **Title**: Description" or "- **Title** — Description" or "- Title: Description"
    const bulletMatch = line.match(/^[-*+]\s+(.+)$/);
    if (bulletMatch) {
      let content = bulletMatch[1].trim();
      let type = currentType;

      const tagMatch = content.match(/^\[(new|improved|fixed|fix|bug|feat|added|changed)\]\s*/i);
      if (tagMatch) {
        type = normalizeEntryType(tagMatch[1]);
        content = content.slice(tagMatch[0].length).trim();
      }

      let title = "";
      let description = "";

      const boldSplit = content.match(/^\*\*(.+?)\*\*\s*(?:[:—–-]\s*)?(.*)$/);
      if (boldSplit) {
        title = boldSplit[1].trim();
        description = boldSplit[2].trim();
      } else {
        const sepSplit = content.match(/^([^:—–]+?)\s*[:—–]\s+(.+)$/);
        if (sepSplit && sepSplit[1].length <= 80) {
          title = sepSplit[1].trim();
          description = sepSplit[2].trim();
        } else {
          title = content.slice(0, 100);
        }
      }

      if (title) {
        entries.push({
          id: `cl-${Date.now()}-${entries.length}`,
          type,
          title: title.slice(0, 100),
          description: description.slice(0, 300),
        });
      }
    }
  }

  if (entries.length === 0 && Object.keys(patch).length === 0) {
    return {
      ok: false,
      error: "Could not detect any changelog entries. Use bullets like '- **Title**: Description'.",
    };
  }

  if (entries.length > 0) {
    patch.entries = entries.slice(0, 30);
  }

  return { ok: true, format: "markdown", patch, count: entries.slice(0, 30).length };
}

export function parseChangelogInput(rawText) {
  const cleaned = stripCodeFences(rawText);
  if (!cleaned) {
    return { ok: false, error: "Paste JSON or Markdown changelog content first." };
  }
  if (cleaned.startsWith("{") || cleaned.startsWith("[")) {
    return parseChangelogJson(cleaned);
  }
  return parseChangelogMarkdown(cleaned);
}
