export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";
  const token =
    typeof window !== "undefined" ? window.localStorage.getItem("pms.access-token") : null;
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const raw = await response.text();
    let message = raw || `Request failed: ${response.status}`;
    try {
      const parsed = JSON.parse(raw) as { message?: string | string[] };
      if (Array.isArray(parsed.message)) message = parsed.message.join(" ");
      else if (parsed.message) message = parsed.message;
    } catch {
      // Keep the raw response when it is not JSON.
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}
