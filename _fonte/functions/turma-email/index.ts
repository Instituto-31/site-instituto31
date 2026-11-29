// Email da equipa para os formandos de uma turma (um email por pessoa; ninguém vê os outros endereços).
// Só entra quem tem sessão na Gestão. Os destinatários vêm da base de dados (inscrições ativas da turma).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { moldura } from "./_email.ts";
const chaveServico = (): string => { try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default; if (k) return k; } catch { /* */ } return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!; };
const CORS = { "Access-Control-Allow-Origin": "https://gestao.instituto31.pt", "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const e = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

// deno-lint-ignore no-explicit-any
async function membroEquipa(sb: any, req: Request) {
  const tok = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!tok || tok.split(".").length !== 3) return null;
  const { data } = await sb.auth.getUser(tok);
  const u = data?.user;
  if (!u?.email || !u.email_confirmed_at) return null;
  const { data: m } = await sb.from("equipa").select("nome,email,ativo").ilike("email", u.email).maybeSingle();
  return m && m.ativo ? m : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, chaveServico(), { auth: { persistSession: false } });
  const eu = await membroEquipa(sb, req);
  if (!eu) return json({ ok: false, erro: "Sessão terminada. Entre de novo." }, 401);
  const b = await req.json().catch(() => ({}));
  const assunto = String(b.assunto ?? "").trim().slice(0, 150), texto = String(b.texto ?? "").trim().slice(0, 8000);
  if (!b.turma_id || assunto.length < 3 || texto.length < 10) return json({ ok: false, erro: "Falta o assunto ou a mensagem." }, 400);
  const { data: ins } = await sb.from("inscricoes").select("estado,pessoas(nome,email)").eq("turma_id", b.turma_id);
  // deno-lint-ignore no-explicit-any
  const alvo = (ins ?? []).filter((i: any) => i.estado !== "desistiu" && i.estado !== "transitou" && /@/.test(i.pessoas?.email ?? ""));
  let enviados = 0, erros = 0;
  const vistos = new Set<string>();
  for (const i of alvo) {
    // deno-lint-ignore no-explicit-any
    const p: any = i.pessoas, mail = p.email.trim().toLowerCase();
    if (vistos.has(mail)) continue; vistos.add(mail);
    const primeiro = String(p.nome ?? "").split(" ")[0];
    const corpoTxt = texto.replace(/\{nome\}/g, primeiro);
    const html = moldura(assunto, `<div style="font-size:15px;line-height:23px;color:#111111">${e(corpoTxt).replace(/\n/g, "<br>")}</div>`, assunto);
    let ok = false, mid: string | null = null;
    try {
      const r = await fetch("https://api.brevo.com/v3/smtp/email", { method: "POST", headers: { "api-key": Deno.env.get("BREVO_API_KEY")!, "Content-Type": "application/json", accept: "application/json" }, body: JSON.stringify({ sender: { name: "Instituto 31", email: "geral@instituto31.pt" }, replyTo: { email: "geral@instituto31.pt", name: "Instituto 31" }, to: [{ email: p.email, name: p.nome }], subject: assunto.replace(/\{nome\}/g, primeiro), htmlContent: html }) });
      const j = await r.json().catch(() => ({})); ok = r.ok; mid = j.messageId ?? null;
    } catch (_) { /* registado */ }
    await sb.from("emails_log").insert({ tipo: "turma", para: [p.email], assunto, estado: ok ? "enviado" : "erro", message_id: mid });
    if (ok) enviados++; else erros++;
  }
  return json({ ok: true, enviados, erros, por: eu.nome });
});
