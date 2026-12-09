const SERVER_ENDPOINT = (
  process.env.REACT_APP_SERVER_ENDPOINT || ""
).replace(/\/+$/, "");

const PROXY_FLAG_KEY = "antaryami_use_proxy";

export function canUseSameOriginProxy() {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname || "";
  return Boolean(host && !/^(localhost|127\.0\.0\.1|\[::1\])$/i.test(host));
}

function getPreferredProxyMode() {
  if (!canUseSameOriginProxy()) return false;
  try {
    return window.sessionStorage.getItem(PROXY_FLAG_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberProxyMode() {
  try {
    window.sessionStorage.setItem(PROXY_FLAG_KEY, "1");
  } catch {}
}

function normalizePath(path = "") {
  return path.startsWith("/") ? path : `/${path}`;
}

/**
 * Fetch backend endpoint with automatic same-origin Netlify proxy fallback (`/api-proxy/*`)
 * whenever cross-origin direct requests hit CORS or network blocking on desktop environments.
 */
export async function fetchBackend(path, init = {}, options = {}) {
  const normalizedPath = normalizePath(path);
  const proxyInit = options.onProxyFallback
    ? options.onProxyFallback(init)
    : init;

  if (getPreferredProxyMode() || !SERVER_ENDPOINT) {
    if (canUseSameOriginProxy()) {
      return fetch(`/api-proxy${normalizedPath}`, proxyInit);
    }
    if (!SERVER_ENDPOINT) {
      throw new Error("REACT_APP_SERVER_ENDPOINT is not configured.");
    }
  }

  try {
    return await fetch(`${SERVER_ENDPOINT}${normalizedPath}`, init);
  } catch (err) {
    if (err instanceof TypeError && canUseSameOriginProxy()) {
      rememberProxyMode();
      return fetch(`/api-proxy${normalizedPath}`, proxyInit);
    }
    throw err;
  }
}

export function hasBackendEndpoint() {
  return Boolean(SERVER_ENDPOINT || canUseSameOriginProxy());
}
