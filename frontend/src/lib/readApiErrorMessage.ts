export async function readApiErrorMessage(response: Response, fallback: string) {
  if (response.status >= 500) return fallback;

  const body: unknown = await response.json().catch(() => null);
  if (!body || typeof body !== "object" || !("message" in body)) {
    return fallback;
  }

  const { message } = body;
  if (typeof message === "string") return message.trim() || fallback;
  if (!Array.isArray(message)) return fallback;

  const detail = message
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean)
    .join(" ");

  return detail || fallback;
}
