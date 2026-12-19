// Public Cloudflare Worker relay endpoint for in-app bug & feature reports.
// Set this to your deployed Worker URL (e.g. "https://sanctuary-codex-bugs.<subdomain>.workers.dev").
// No GitHub token is ever stored in the app — the token lives only as a Cloudflare Worker secret.
export const BUG_RELAY_URL = 'https://sanctuary-codex-bugs.alexperezsoto.workers.dev';
