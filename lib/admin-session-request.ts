/** Keep the timeout active until the response body has finished, too. */
export async function requestAdminSession(token: string, timeoutMs = process.env.NODE_ENV === "development" ? 90000 : 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch("/api/admin/session", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
      signal: controller.signal,
    });
    if (!response.headers.get("content-type")?.includes("application/json")) {
      throw new Error("Admin sign-in is temporarily unavailable. Please reload and try again.");
    }
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.error || "Unable to sign in.");
  } catch (error) {
    if (controller.signal.aborted) throw new Error("The sign-in server did not respond. Please retry; your token has not been cleared.");
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
