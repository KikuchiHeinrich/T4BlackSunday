// Only this function has server-side database credentials. The browser key is public.
const PUBLIC_KEY = "sb_publishable_TOSCBhLrWmkErXHKUJOE2g_OV0UjRUO";
const ORIGINS = new Set([
  'https://kikuchiheinrich.github.io',
  'https://8e6e78e89c7c81918f4efe16d476d0d2--3000--preview.chatgpt.site',
  'http://localhost:3000', 'http://127.0.0.1:3000'
]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const allowed = !origin || ORIGINS.has(origin);
  const cors: Record<string,string> = {
    'Access-Control-Allow-Origin': allowed && origin ? origin : 'https://kikuchiheinrich.github.io',
    'Access-Control-Allow-Headers': 'apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Cache-Control': 'no-store',
    'Vary': 'Origin'
  };
  const respond = (body: unknown, status=200) => new Response(JSON.stringify(body), {
    status, headers: {...cors, 'Content-Type':'application/json'}
  });
  if (!allowed) return respond({error:'Origin not allowed'},403);
  if (req.method === 'OPTIONS') return new Response(null,{status:204,headers:cors});
  // API-key authentication is performed here; verify_jwt is off because
  // publishable API keys are not user JWTs. This endpoint deliberately permits
  // anonymous visitors to add cups, but never exposes database write access.
  if (req.headers.get('apikey') !== PUBLIC_KEY) return respond({error:'Invalid API key'},401);
  if (!['GET','POST'].includes(req.method)) return respond({error:'Method not allowed'},405);
  let events: string[] = [];
  if (req.method === 'POST') {
    if (Number(req.headers.get('content-length') || 0) > 4096) return respond({error:'Body too large'},413);
    let text: string;
    try {text = await req.text();} catch {return respond({error:'Invalid request'},400);}
    if (text.length > 4096) return respond({error:'Body too large'},413);
    try {
      const body = JSON.parse(text);
      if (!body || !Array.isArray(body.events) || body.events.length < 1 || body.events.length > 50
          || body.events.some((id: unknown)=>typeof id !== 'string' || !uuid.test(id))) {
        return respond({error:'Expected 1 to 50 unique click IDs'},400);
      }
      events = body.events;
    } catch {return respond({error:'Invalid JSON'},400);}
  }
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const headers = {apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'};
    const response = events.length
      ? await fetch(url+'/rest/v1/rpc/t4_add_coffees', {method:'POST',headers,body:JSON.stringify({p_events:events}),signal:AbortSignal.timeout(8000)})
      : await fetch(url+'/rest/v1/t4_coffee_totals?id=eq.1&select=total',{headers,signal:AbortSignal.timeout(8000)});
    if (!response.ok) throw new Error('Database unavailable');
    const data = await response.json();
    const total = events.length ? data : data[0]?.total;
    if (!Number.isSafeInteger(total) || total < 0) throw new Error('Invalid counter');
    return respond({total});
  } catch {
    return respond({error:'Coffee counter temporarily unavailable'},503);
  }
});

