import { cookies } from "next/headers";

function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyAdminSession() {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;

  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("admin_token")?.value;
    if (!token) return false;
    return constantTimeEqual(token, expected);
  } catch {
    return false;
  }
}

export async function requireAdmin() {
  const ok = await verifyAdminSession();
  if (!ok) {
    throw new Error("Unauthorized: Admin authentication required.");
  }
}
