export const API_URL =
  (import.meta.env.VITE_API_URL || "https://api.cremenormand.fr:3001").replace(/\/+$/, "");

const ACCESS_KEY = "notos_access_token";
const REFRESH_KEY = "notos_refresh_token";

export class ApiError extends Error {
  constructor(status, message, data) {
    super(message || `HTTP ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

let onUnauthorized = null;
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

export function getAccessToken() {
  try {
    return localStorage.getItem(ACCESS_KEY);
  } catch {
    return null;
  }
}

function getRefreshToken() {
  try {
    return localStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
}

export function storeTokens(payload) {
  if (payload?.accessToken && payload?.refreshToken) {
    try {
      localStorage.setItem(ACCESS_KEY, payload.accessToken);
      localStorage.setItem(REFRESH_KEY, payload.refreshToken);
    } catch {
      /* stockage indisponible */
    }
  }
  return payload;
}

export function clearTokens() {
  try {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  } catch {
    /* rien */
  }
}

async function refreshTokens() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_URL}/refresh-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    if (!data?.accessToken || !data?.refreshToken) return false;
    storeTokens(data);
    return true;
  } catch {
    return false;
  }
}

function buildUrl(path) {
  return path.startsWith("http") ? path : `${API_URL}${path}`;
}

async function rawFetch(path, { method = "GET", body, headers = {}, skipAuthRetry = false } = {}) {
  const finalHeaders = { Accept: "application/json", ...headers };
  const token = getAccessToken();
  if (token) finalHeaders.Authorization = `Bearer ${token}`;
  let payload;
  if (body != null) {
    if (body instanceof FormData) {
      payload = body;
    } else {
      finalHeaders["Content-Type"] = "application/json";
      payload = JSON.stringify(body);
    }
  }
  const res = await fetch(buildUrl(path), { method, headers: finalHeaders, body: payload });
  if (res.status === 401 && !skipAuthRetry) {
    if (await refreshTokens()) {
      return rawFetch(path, { method, body, headers, skipAuthRetry: true });
    }
    clearTokens();
    if (onUnauthorized) onUnauthorized();
  }
  return res;
}

async function parseResponse(res) {
  const isJson = (res.headers.get("content-type") || "").includes("application/json");
  const data = isJson ? await res.json().catch(() => null) : await res.text();
  if (!res.ok) {
    const message =
      (isJson && data && typeof data === "object" && (data.error || data.message)) ||
      (typeof data === "string" && data && data.length < 200 ? data : null) ||
      `HTTP ${res.status}`;
    throw new ApiError(res.status, message, data);
  }
  return data;
}

export async function request(path, options = {}) {
  const res = await rawFetch(path, options);
  return parseResponse(res);
}

export const api = {
  get: (path, options = {}) => request(path, { ...options, method: "GET" }),
  post: (path, body, options = {}) => request(path, { ...options, method: "POST", body }),
  put: (path, body, options = {}) => request(path, { ...options, method: "PUT", body }),
  patch: (path, body, options = {}) => request(path, { ...options, method: "PATCH", body }),
  delete: (path, options = {}) => request(path, { ...options, method: "DELETE" }),
};

/** Réponse JSON tolérante, sans exception HTTP (utilisée par les écrans de sondage). */
export async function requestSoft(path, options = {}) {
  try {
    const res = await rawFetch(path, options);
    const data = await res.json().catch(() => null);
    if (res.ok) return data;
    return { ...(data && typeof data === "object" ? data : {}), _httpStatus: res.status };
  } catch (error) {
    return { _httpStatus: 0, error: error instanceof Error ? error.message : String(error) };
  }
}

export async function fetchBlobUrl(path) {
  const res = await rawFetch(path);
  if (!res.ok) throw new ApiError(res.status, `HTTP ${res.status}`);
  return URL.createObjectURL(await res.blob());
}

export function errorMessage(error, fallback = "Erreur") {
  if (error instanceof ApiError) return error.message || fallback;
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  return fallback;
}
