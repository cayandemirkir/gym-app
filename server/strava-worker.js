// Small Cloudflare Worker between the app and Strava. It is NOT part of the app: it is pasted into Cloudflare once (see server/README.md).
// Why: Strava wants a secret key for signing in, and the app's code is public. The key lives only in Cloudflare, as the secrets STRAVA_ID and STRAVA_SECRET.
// It stores nothing and logs nothing: the sign-in stays on the phone, and every answer goes straight through.
const APP = 'https://cayandemirkir.github.io'; // only the app may use it from a browser
const SITE = 'https://www.strava.com';
/** Strava moves its API to a new address; the old one ends on 1 June 2027 (developers.strava.com/docs/changelog). */
const api = (env, now = Date.now()) => env.API_BASE || (now < Date.UTC(2027, 4, 15) ? SITE + '/api/v3' : 'https://api-v3.strava.com');

const cors = { 'Access-Control-Allow-Origin': APP, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Max-Age': '86400', Vary: 'Origin' };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const page = (body, status = 200) => new Response(`<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gym Log</title>
<style>body{font:17px/1.5 -apple-system,system-ui,sans-serif;max-width:420px;margin:12vh auto;padding:0 22px;text-align:center;color:#2b2622;background:#f6f1ea}a.b,button{display:block;width:100%;box-sizing:border-box;padding:16px;border:0;border-radius:12px;background:#fc5200;color:#fff;font:700 17px system-ui;text-decoration:none}textarea{width:100%;box-sizing:border-box;margin-top:16px;font:13px monospace}</style>${body}</html>`,
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url); const path = url.pathname;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!env.STRAVA_ID || !env.STRAVA_SECRET) return page('<h1>Az kaldı</h1><p>Cloudflare ayarlarında STRAVA_ID ve STRAVA_SECRET eksik.</p>', 500);

    if (req.method === 'GET' && path === '/') return page('<h1>Gym Log</h1><p>Aktivitelerini uygulamaya bağla.</p><a class="b" href="/login">Strava ile bağlan</a>');
    if (req.method === 'GET' && path === '/login') {
      const q = new URLSearchParams({ client_id: env.STRAVA_ID, redirect_uri: url.origin + '/callback', response_type: 'code', approval_prompt: 'auto', scope: 'activity:read_all' });
      return Response.redirect(`${SITE}/oauth/authorize?${q}`, 302);
    }
    if (req.method === 'GET' && path === '/callback') {
      const code = url.searchParams.get('code') || ''; const scope = url.searchParams.get('scope') || '';
      if (!/^[\w-]{10,200}$/.test(code) || !scope.includes('activity:read')) return page('<h1>Olmadı</h1><p>Strava izin vermedi. Tekrar dene ve aktiviteleri görme kutusunu işaretli bırak.</p><a class="b" href="/login">Tekrar dene</a>', 400);
      const text = `${url.origin}#${code}`;
      return page(`<h1>Son adım</h1><p>Kopyala, uygulamaya dön ve <b>Yapıştır</b>'a bas. Bunu birkaç dakika içinde yap.</p><button id="c">Kopyala</button><textarea id="t" rows="3" readonly>${text}</textarea>
        <script>document.getElementById('c').onclick=async e=>{const t=document.getElementById('t');try{await navigator.clipboard.writeText(t.value)}catch(_){t.select();document.execCommand('copy')}e.target.textContent='Kopyalandı ✓'}</script>`);
    }

    if (req.method === 'POST' && path === '/token') {
      const b = await req.json().catch(() => ({})); const how = typeof b.code === 'string' ? { grant_type: 'authorization_code', code: b.code } : typeof b.refresh_token === 'string' ? { grant_type: 'refresh_token', refresh_token: b.refresh_token } : null;
      if (!how) return json({ error: 'bad request' }, 400);
      const res = await fetch(SITE + '/oauth/token', { method: 'POST', body: new URLSearchParams({ client_id: env.STRAVA_ID, client_secret: env.STRAVA_SECRET, ...how }) });
      if (!res.ok) return json({ error: 'strava' }, res.status);
      const { access_token, refresh_token, expires_at } = await res.json();
      return json({ access_token, refresh_token, expires_at });
    }
    if (req.method === 'POST' && path === '/revoke') {
      const b = await req.json().catch(() => ({})); if (typeof b.token !== 'string') return json({ error: 'bad request' }, 400);
      const res = await fetch(SITE + '/oauth/revoke', { method: 'POST', headers: { Authorization: 'Basic ' + btoa(`${env.STRAVA_ID}:${env.STRAVA_SECRET}`) }, body: new URLSearchParams({ token: b.token }) });
      return json({ ok: res.ok }, res.ok ? 200 : res.status);
    }

    // Only these three, only reading, only with the sign-in of the phone.
    const auth = req.headers.get('Authorization') || ''; const one = path.match(/^\/api\/activities\/(\d{1,20})(\/streams)?$/); let to = null;
    if (path === '/api/activities') to = `/athlete/activities?per_page=200&page=${Math.max(1, Math.min(100, parseInt(url.searchParams.get('page'), 10) || 1))}`;
    else if (one) to = one[2] ? `/activities/${one[1]}/streams?keys=distance,altitude&key_by_type=true` : `/activities/${one[1]}`;
    if (req.method !== 'GET' || !to) return json({ error: 'not found' }, 404);
    if (!/^Bearer [\w-]+$/.test(auth)) return json({ error: 'sign in' }, 401);
    const res = await fetch(api(env) + to, { headers: { Authorization: auth } });
    return new Response(res.body, { status: res.status, headers: { ...cors, 'Content-Type': res.headers.get('Content-Type') || 'application/json', 'Cache-Control': 'no-store' } });
  },
};
