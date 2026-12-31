import { NextResponse } from "next/server";
import {
  validateFeedbackPayload,
  buildGitHubIssuePayload,
  getGitHubConfig,
  hashClientIdentifier,
  computeSubmissionFingerprint,
  checkRateLimit,
  isDuplicateSubmission,
  recordSubmissionFingerprint,
  createGitHubIssue,
} from "@/lib/feedback-github";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function getClientIp(request) {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}

export async function POST(request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON payload." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const validation = validateFeedbackPayload(body);
    if (!validation.valid) {
      return NextResponse.json(
        { success: false, error: validation.error },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const clientKey = hashClientIdentifier(getClientIp(request));
    const rateLimit = checkRateLimit(clientKey);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many feedback submissions. Please try again later.",
        },
        {
          status: 429,
          headers: {
            ...NO_STORE_HEADERS,
            "Retry-After": String(rateLimit.retryAfterSec),
          },
        },
      );
    }

    const fingerprint = computeSubmissionFingerprint(validation.data, clientKey);
    if (isDuplicateSubmission(fingerprint)) {
      return NextResponse.json(
        {
          success: false,
          error: "This feedback has already been submitted. Thank you!",
        },
        { status: 409, headers: NO_STORE_HEADERS },
      );
    }

    const config = getGitHubConfig();
    if (!config.configured) {
      console.error(
        "Feedback GitHub integration misconfigured: missing GITHUB_TOKEN, GITHUB_OWNER, or GITHUB_REPO.",
      );
      return NextResponse.json(
        {
          success: false,
          error: "Feedback service is currently unavailable. Please try again later.",
        },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }

    const issuePayload = buildGitHubIssuePayload(validation.data, {
      userAgent: request.headers.get("user-agent") || "",
      referer: request.headers.get("referer") || "",
    });

    const result = await createGitHubIssue({ config, issuePayload });
    if (!result.ok) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: result.status, headers: NO_STORE_HEADERS },
      );
    }

    recordSubmissionFingerprint(fingerprint);

    return NextResponse.json(
      {
        success: true,
        message: "Transmission received.",
        issueNumber: result.issueNumber,
      },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    console.error("/api/feedback unexpected error:", error?.message || error);
    return NextResponse.json(
      { success: false, error: "Unable to submit feedback right now." },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
