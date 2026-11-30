// Põe as sessões de uma turma na agenda Google "Formação" (coordenacao@), via o script Google já usado nos psicotécnicos.
// Substitui sempre as sessões anteriores dessa turma (pode carregar-se várias vezes).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
const chaveServico = (): string => { try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default; if (k) return k; } catch { /* */ } return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!; };
const CORS = { "Access-Control-Allow-Origin": "https://gestao.instituto31.pt", "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
function tzOffsetMs(tz: string, utcMs: number) {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(utcMs));
  const g = (t: string) => Number(p.find((x) => x.type === t)!.value);
  return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second")) - utcMs;
}
function lx(data: string, hora: string) { const [y, mo, d] = data.split("-").map(Number); const [h, mi] = hora.split(":").map(Number); const guess = Date.UTC(y, mo - 1, d, h, mi); const off = tzOffsetMs("Europe/Lisbon", guess); return guess - tzOffsetMs("Europe/Lisbon", guess - off); }
// deno-lint-ignore no-explicit-any
async function membroEquipa(sb: any, req: Request) {
  const tok = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!tok || tok.split(".").length !== 3) return null;
  const { data } = await sb.auth.getUser(tok); const u = data?.user;
  if (!u?.email || !u.email_confirmed_at) return null;
  const { data: m } = await sb.from("equipa").select("nome,ativo").ilike("email", u.email).maybeSingle();
  return m && m.ativo ? m : null;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, chaveServico(), { auth: { persistSession: false } });
  if (!(await membroEquipa(sb, req))) return json({ ok: false, erro: "Sessão terminada. Entre de novo." }, 401);
  const b = await req.json().catch(() => ({}));
  const { data: t } = await sb.from("turmas").select("id,nome,local,modalidade,sessoes").eq("id", b.turma_id).maybeSingle();
  if (!t) return json({ ok: false, erro: "Turma não encontrada." }, 404);
  // deno-lint-ignore no-explicit-any
  const ss: Record<string, any[]> = t.sessoes && typeof t.sessoes === "object" ? t.sessoes : {};
  const eventos: { titulo: string; descricao: string; inicio: number; fim: number; local: string }[] = [];
  for (const [mod, L] of Object.entries(ss)) for (const s of L ?? []) {
    if (!s?.data || !s?.das || !s?.ate || s.modal === "Assíncrona") continue;
    eventos.push({ titulo: `${t.nome} · ${mod}${s.formador ? " · " + s.formador : ""}`, descricao: `Turma ${t.nome}\nMódulo ${mod}\nFormador: ${s.formador || "—"}\n${s.modal || ""}`, inicio: lx(s.data, s.das), fim: lx(s.data, s.ate), local: /teams/i.test(t.modalidade ?? "") ? "Microsoft Teams" : (t.local || "Instituto 31, Guimarães") });
  }
  eventos.sort((a, b2) => a.inicio - b2.inicio);
  const su = Deno.env.get("GCAL_SCRIPT_URL"), tk = Deno.env.get("GCAL_SCRIPT_TOKEN");
  if (!su || !tk) return json({ ok: false, erro: "Agenda Google não configurada." }, 500);
  const agora = Date.now();
  try {
    const r = await fetch(`${su}?token=${encodeURIComponent(tk)}`, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ acao: "turma", turma: t.id, de: eventos[0]?.inicio ?? agora, ate: eventos[eventos.length - 1]?.fim ?? agora, eventos }), redirect: "follow", signal: AbortSignal.timeout(60000) });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) return json({ ok: false, erro: "A agenda Google não respondeu como esperado." }, 502);
    return json({ ok: true, criados: j.criados, apagados: j.apagados });
  } catch (_) { return json({ ok: false, erro: "Sem ligação à agenda Google." }, 502); }
});
