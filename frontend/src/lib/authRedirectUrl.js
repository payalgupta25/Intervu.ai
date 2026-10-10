// VITE_APP_URL should be the public frontend origin in production. Local
// development falls back to the current origin (for example localhost:5173).
export function authRedirectUrl(path) {
  const baseUrl = import.meta.env.VITE_APP_URL || window.location.origin;
  return new URL(path, baseUrl).toString();
}
