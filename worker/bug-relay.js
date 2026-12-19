/**
 * Sanctuary Codex — Cloudflare Worker Bug Report Relay
 *
 * Receives structured bug/feature reports from the Desktop & Android apps
 * and creates GitHub Issues in snolls/Sanctuary-Codex without requiring
 * users to have a GitHub account or exposing any token in the client apps.
 *
 * Required Cloudflare Secret (Settings -> Variables and Secrets):
 *   GITHUB_TOKEN  — Fine-grained GitHub PAT with ONLY "Issues: Read and write"
 *                   scoped exclusively to snolls/Sanctuary-Codex.
 */

const GITHUB_OWNER = 'snolls';
const GITHUB_REPO = 'Sanctuary-Codex';
const MAX_REPORTS_PER_WINDOW = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

const ipHits = new Map();

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
    },
  });
}

function cleanText(raw, maxLen) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\r\n/g, '\n').trim().slice(0, maxLen);
}

function isRateLimited(ip) {
  const now = Date.now();
  const prev = (ipHits.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (prev.length >= MAX_REPORTS_PER_WINDOW) {
    ipHits.set(ip, prev);
    return true;
  }
  prev.push(now);
  ipHits.set(ip, prev);
  if (ipHits.size > 500) {
    for (const [k, list] of ipHits.entries()) {
      if (!list.some((ts) => now - ts < RATE_WINDOW_MS)) ipHits.delete(k);
    }
  }
  return false;
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method === 'GET') {
      return jsonResponse({ ok: true, service: 'sanctuary-codex-bug-relay' }, 200);
    }

    if (request.method !== 'POST') {
      return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);
    }

    if (!env.GITHUB_TOKEN) {
      return jsonResponse({ ok: false, error: 'Server missing GITHUB_TOKEN secret' }, 500);
    }

    const clientIp =
      request.headers.get('CF-Connecting-IP') ||
      request.headers.get('X-Forwarded-For') ||
      'unknown';

    if (isRateLimited(clientIp)) {
      return jsonResponse(
        { ok: false, error: 'Demasiados reportes seguidos. Inténtalo en unos minutos.' },
        429
      );
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return jsonResponse({ ok: false, error: 'JSON inválido' }, 400);
    }

    // Silent honeypot trap for bots
    if (payload && typeof payload.website === 'string' && payload.website.trim().length > 0) {
      return jsonResponse({ ok: true, issueNumber: 0, issueUrl: '' }, 200);
    }

    const kind = payload?.type === 'feature' ? 'feature' : 'bug';
    const title = cleanText(payload?.title, 140);
    const description = cleanText(payload?.description, 4000);
    const steps = cleanText(payload?.steps, 2000);
    const area = cleanText(payload?.area, 100);
    const platform = cleanText(payload?.platform, 80) || 'Desconocida';
    const appVersion = cleanText(payload?.appVersion, 32) || 'Desconocida';
    const language = cleanText(payload?.language, 16) || 'eses';
    const contact = cleanText(payload?.contact, 100);

    if (title.length < 4) {
      return jsonResponse({ ok: false, error: 'El título debe tener al menos 4 caracteres.' }, 400);
    }
    if (description.length < 10) {
      return jsonResponse(
        { ok: false, error: 'La descripción debe tener al menos 10 caracteres.' },
        400
      );
    }

    const issueTitle = kind === 'feature' ? `[Idea] ${title}` : `[Bug] ${title}`;
    const sections = [
      `### ${kind === 'feature' ? 'Sugerencia / Mejora' : 'Descripción del error'}`,
      description,
    ];

    if (kind === 'bug' && steps) {
      sections.push('### Pasos para reproducirlo', steps);
    }

    const metaRows = [
      `- **Plataforma:** ${platform}`,
      `- **Versión:** ${appVersion}`,
      `- **Idioma app:** ${language}`,
    ];
    if (area) metaRows.push(`- **Sección:** ${area}`);
    if (contact) metaRows.push(`- **Contacto / Build:** ${contact}`);
    sections.push('### Contexto (enviado desde la app)', metaRows.join('\n'));

    const labels = kind === 'feature' ? ['enhancement'] : ['bug'];

    const ghRes = await fetch(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/issues`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.GITHUB_TOKEN}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'User-Agent': 'Sanctuary-Codex-Bug-Relay/1.0',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        body: JSON.stringify({
          title: issueTitle,
          body: sections.join('\n\n'),
          labels,
        }),
      }
    );

    if (!ghRes.ok) {
      const errText = await ghRes.text().catch(() => '');
      return jsonResponse(
        {
          ok: false,
          error: `GitHub API HTTP ${ghRes.status}${errText ? `: ${errText.slice(0, 140)}` : ''}`,
        },
        502
      );
    }

    const created = await ghRes.json();
    return jsonResponse(
      {
        ok: true,
        issueNumber: created?.number || 0,
        issueUrl: created?.html_url || '',
      },
      201
    );
  },
};
