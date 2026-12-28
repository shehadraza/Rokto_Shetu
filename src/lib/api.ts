
import { authClient } from "@/lib/auth-client";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type ApiError = {
  message?: string;
};

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const { data, error } = await authClient.token();

  if (error || !data?.token) {
    throw new Error(
      error?.message || "Authentication required. Please sign in again.",
    );
  }

  const headers = new Headers(options.headers);

  headers.set("Authorization", `Bearer ${data.token}`);

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(
    `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`,
    {
      ...options,
      headers,
      cache: options.cache ?? "no-store",
    },
  );

  const result = (await response.json().catch(() => null)) as
    | (T & ApiError)
    | null;

  if (!response.ok) {
    throw new Error(
      result?.message || `API request failed (${response.status})`,
    );
  }

  if (result === null) {
    throw new Error("The server returned an invalid response.");
  }

  return result as T;
}
