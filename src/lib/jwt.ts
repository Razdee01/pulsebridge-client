const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const EXPIRY_SAFETY_WINDOW_MS = 5_000;
const FALLBACK_CACHE_MS = 60_000;

let cachedToken: string | null = null;
let cachedTokenExpiresAt = 0;
let tokenRequest: Promise<string | null> | null = null;

function decodeTokenExpiry(token: string): number {
  try {
    const part = token.split(".")[1];
    if (!part) return Date.now() + FALLBACK_CACHE_MS;
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );
    const payload = JSON.parse(atob(padded)) as { exp?: unknown };
    if (typeof payload.exp === "number" && Number.isFinite(payload.exp)) {
      return payload.exp * 1000;
    }
  } catch {
    // Fall through to a short cache lifetime.
  }
  return Date.now() + FALLBACK_CACHE_MS;
}

async function requestJwtToken(): Promise<string | null> {
  try {
    const res = await fetch(`${API_URL}/api/auth/jwt`, {
      method: "POST",
      credentials: "include",
      cache: "no-store",
    });

    if (!res.ok) {
      if (res.status === 401) {
        cachedToken = null;
        cachedTokenExpiresAt = 0;
      }
      return null;
    }

    const json = (await res.json().catch(() => null)) as
      | { token?: unknown; data?: { token?: unknown } }
      | null;
    const token =
      typeof json?.token === "string"
        ? json.token
        : typeof json?.data?.token === "string"
          ? json.data.token
          : null;

    if (!token) return null;

    cachedToken = token;
    cachedTokenExpiresAt = decodeTokenExpiry(token);
    return token;
  } catch {
    return null;
  }
}

export async function getJwtToken(options?: {
  forceRefresh?: boolean;
}): Promise<string | null> {
  const forceRefresh = Boolean(options?.forceRefresh);

  if (
    !forceRefresh &&
    cachedToken &&
    Date.now() < cachedTokenExpiresAt - EXPIRY_SAFETY_WINDOW_MS
  ) {
    return cachedToken;
  }

  if (forceRefresh) {
    cachedToken = null;
    cachedTokenExpiresAt = 0;
  } else if (tokenRequest) {
    return tokenRequest;
  }

  const request = requestJwtToken().finally(() => {
    if (tokenRequest === request) {
      tokenRequest = null;
    }
  });
  tokenRequest = request;
  return request;
}

export function clearJwtToken(): void {
  cachedToken = null;
  cachedTokenExpiresAt = 0;
  tokenRequest = null;
}

async function sendWithToken(
  input: RequestInfo | URL,
  init: RequestInit,
  token: string | null,
): Promise<Response> {
  const headers = new Headers(init.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(input, {
    ...init,
    headers,
    credentials: "include",
  });
}

// Fetch wrapper for private APIs. Attaches the cached JWT, and on a 401
// clears it, mints a fresh token once, and retries the request once.
export async function fetchWithJwt(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<Response> {
  const token = await getJwtToken();
  let response = await sendWithToken(input, init, token);

  if (response.status === 401) {
    clearJwtToken();
    const refreshedToken = await getJwtToken({ forceRefresh: true });
    if (refreshedToken) {
      response = await sendWithToken(input, init, refreshedToken);
    }
  }

  return response;
}
