// Supabase Edge Function：網站待審核頁的按鈕呼叫這裡，再由這裡觸發 GitHub Actions。
// GitHub token 只存在 Supabase 的 Edge Function Secrets（GH_DISPATCH_TOKEN），不會出現在網站上。
//
// 兩種用途（用 kind 區分）：
//   kind=search（預設）：自動搜尋 auto-search.yml。搜尋中、或距離上次不到 60 分鐘時拒絕。
//   kind=urls：從網址整理事件 url-import.yml。處理中時拒絕；一次最多 10 個網址。
// GET  ?kind=…            → 回傳最近一次執行的狀態
// POST {kind, urls?}      → 觸發
//
// 部署時要關掉 JWT 驗證（網站用的是 publishable key，不是 JWT）。

const REPO = Deno.env.get('GH_REPO') ?? 'Fannyc96/events';
const WORKFLOWS = { search: 'auto-search.yml', urls: 'url-import.yml' } as const;
type Kind = keyof typeof WORKFLOWS;
const COOLDOWN_MINUTES = 60; // 只用在自動搜尋
const MAX_URLS = 10;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

interface Run {
  status: string; // queued | in_progress | completed ...
  conclusion: string | null; // success | failure | cancelled ...
  created_at: string;
  updated_at: string;
  html_url: string;
}

function cleanUrls(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const out: string[] = [];
  for (const u of input) {
    if (typeof u !== 'string' || u.length > 2000) continue;
    try {
      const p = new URL(u.trim());
      if ((p.protocol === 'https:' || p.protocol === 'http:') && !out.includes(p.href)) out.push(p.href);
    } catch {
      // 不是網址就略過
    }
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const token = Deno.env.get('GH_DISPATCH_TOKEN');
  if (!token) return json({ ok: false, message: '伺服器尚未設定 GH_DISPATCH_TOKEN' }, 500);

  let body: { kind?: string; urls?: unknown } = {};
  if (req.method === 'POST') body = await req.json().catch(() => ({}));
  const kindRaw = req.method === 'GET' ? new URL(req.url).searchParams.get('kind') : body.kind;
  const kind: Kind = kindRaw === 'urls' ? 'urls' : 'search';
  const workflow = WORKFLOWS[kind];

  const gh = (path: string, init: RequestInit = {}) =>
    fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${workflow}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'events-trigger-search',
        ...(init.headers ?? {}),
      },
    });

  const runsRes = await gh('/runs?per_page=1');
  if (!runsRes.ok) return json({ ok: false, message: `讀取 GitHub 狀態失敗（${runsRes.status}）` }, 502);
  const latest: Run | null = (await runsRes.json()).workflow_runs?.[0] ?? null;
  const lastRun = latest && {
    status: latest.status,
    conclusion: latest.conclusion,
    created_at: latest.created_at,
    updated_at: latest.updated_at,
    html_url: latest.html_url,
  };

  if (req.method === 'GET') return json({ ok: true, lastRun });
  if (req.method !== 'POST') return json({ ok: false, message: 'Method not allowed' }, 405);

  if (latest && latest.status !== 'completed') {
    return json({ ok: false, message: kind === 'urls' ? '上一批網址還在處理中，請稍候' : '搜尋正在進行中，請稍候', lastRun }, 409);
  }

  let inputs: Record<string, string> | undefined;
  if (kind === 'urls') {
    const urls = cleanUrls(body.urls);
    if (urls.length === 0) return json({ ok: false, message: '沒有可用的網址', lastRun }, 400);
    if (urls.length > MAX_URLS) return json({ ok: false, message: `一次最多 ${MAX_URLS} 個網址`, lastRun }, 400);
    inputs = { urls: urls.join('\n') };
  } else if (latest) {
    const mins = (Date.now() - new Date(latest.created_at).getTime()) / 60000;
    if (mins < COOLDOWN_MINUTES) {
      return json({ ok: false, message: `每小時只能搜尋一次，請 ${Math.ceil(COOLDOWN_MINUTES - mins)} 分鐘後再試`, lastRun }, 429);
    }
  }

  const dispatch = await gh('/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main', inputs }) });
  if (!dispatch.ok) {
    return json({ ok: false, message: `觸發失敗（GitHub ${dispatch.status}）：${await dispatch.text()}` }, 502);
  }
  return json({
    ok: true,
    message: kind === 'urls' ? '已開始處理網址，大約 2–5 分鐘完成' : '已開始搜尋，大約 5–10 分鐘完成',
    lastRun,
  });
});
