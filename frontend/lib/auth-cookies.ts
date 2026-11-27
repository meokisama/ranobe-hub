// Kept out of component files: `document.cookie` writes and `Date.now()` are side effects
// that React's lint rules reject inside components.

const TOKEN = "adminToken";
const EXPIRES = "adminTokenExpires";
const MAX_AGE_SECONDS = 24 * 60 * 60;

function getCookie(name: string): string | undefined {
  const parts = `; ${document.cookie}`.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop()?.split(";").shift();
}

export function getAdminToken(): string | undefined {
  if (typeof document === "undefined") return undefined;
  return getCookie(TOKEN);
}

export function setAdminToken(token: string): void {
  const expires = new Date(Date.now() + MAX_AGE_SECONDS * 1000).toISOString();
  // Secure is skipped on http://localhost, where the browser would drop the cookie.
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${TOKEN}=${token}; path=/; max-age=${MAX_AGE_SECONDS}; SameSite=Strict${secure}`;
  document.cookie = `${EXPIRES}=${expires}; path=/; max-age=${MAX_AGE_SECONDS}; SameSite=Strict${secure}`;
}

export function clearAdminToken(): void {
  for (const name of [TOKEN, EXPIRES]) {
    document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict`;
  }
}
