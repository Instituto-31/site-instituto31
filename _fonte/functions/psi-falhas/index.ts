// Corre de 10 em 10 min (pg_cron). 1) fecha marcações pendentes abandonadas (o cliente fechou a página);
// 2) avisa a equipa das marcações falhadas, uma vez por pessoa, se não voltou a tentar com êxito.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
const chave = (): string => { try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default; if (k) return k; } catch { /* */ } return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!; };
const db = () => createClient(Deno.env.get("SUPABASE_URL")!, chave(), { auth: { persistSession: false } });
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const DIAS = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
const dataLonga = (iso: string) => { const d = new Date(iso + "T12:00:00Z"); return `${DIAS[d.getUTCDay()]}, ${iso.split("-").reverse().join("/")}`; };
const moldura = (corpo: string) => `<!doctype html><html lang="pt"><body style="margin:0;background:#F4F6F8"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:20px;border-top:4px solid #0670C2"><tr><td style="padding:28px;font-family:Arial,Helvetica,sans-serif;color:#111">${corpo}</td></tr></table></td></tr></table></body></html>`;
async function enviarEmail(sb: ReturnType<typeof db>, assunto: string, html: string) {
  let estado = "erro", messageId: string | null = null;
  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", { method: "POST", headers: { "api-key": Deno.env.get("BREVO_API_KEY")!, "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({ sender: { name: "Instituto 31", email: "geral@instituto31.pt" }, to: [{ email: "geral@instituto31.pt", name: "Instituto 31" }], subject: assunto, htmlContent: html }) });
    const j = await r.json().catch(() => ({})); estado = r.ok ? "enviado" : "erro"; messageId = j.messageId ?? null;
  } catch (_) { /* erro */ }
  await sb.from("emails_log").insert({ tipo: "psi_falha_equipa", para: ["geral@instituto31.pt"], assunto, estado, message_id: messageId });
}
// verificação feita pela própria psi-estado (mesma lógica do site)
const verificar = (id: string) => fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/psi-estado?id=${id}`, { signal: AbortSignal.timeout(20000) }).then((r) => r.text()).catch(() => "");

const MOTIVO: Record<string, string> = {
  "020": "recusou o pedido na app MB WAY",
  "122": "o banco recusou (cartão, saldo ou limite MB WAY)",
  "101": "não aceitou dentro do tempo (expirou)",
};
function motivo(m: { estado: string; pag_codigo: string | null; pag_msg: string | null }) {
  if (m.pag_codigo && MOTIVO[m.pag_codigo]) return MOTIVO[m.pag_codigo];
  if (m.estado === "expirado") return m.pag_msg === "sem pedido MB WAY" ? "o pedido MB WAY não chegou a ser criado" : "não aceitou dentro do tempo (expirou)";
  return "pagamento recusado" + (m.pag_msg ? ` (${m.pag_msg})` : "");
}

Deno.serve(async () => {
  const sb = db();
  const agora = Date.now();
  // 1) pendentes com mais de 7 minutos
  const { data: pend } = await sb.from("marcacoes_psi").select("*").eq("estado", "pendente").lt("created_at", new Date(agora - 7 * 60000).toISOString()).limit(30);
  for (const m of pend ?? []) await verificar(m.id);

  // 2) falhadas há mais de 10 min (deixa tempo para a pessoa tentar outra vez), ainda sem aviso
  const { data: falhas } = await sb.from("marcacoes_psi").select("*").in("estado", ["expirado", "recusado"]).is("aviso_falha_em", null)
    .lt("updated_at", new Date(agora - 10 * 60000).toISOString()).gt("created_at", new Date(agora - 3 * 86400000).toISOString()).order("created_at");
  // deno-lint-ignore no-explicit-any
  const porTel = new Map<string, any[]>();
  for (const m of falhas ?? []) { const k = m.telemovel || m.email || m.id; porTel.set(k, [...(porTel.get(k) ?? []), m]); }
  let avisos = 0;
  for (const [, lista] of porTel) {
    const ult = lista[lista.length - 1];
    const ids = lista.map((x) => x.id);
    // houve entretanto uma marcação paga ou pendente da mesma pessoa? então não avisa
    const { data: outra } = await sb.from("marcacoes_psi").select("id,estado").eq("telemovel", ult.telemovel).in("estado", ["pago", "pendente"]).gte("created_at", lista[0].created_at).limit(1);
    if (!outra || !outra.length) {
      const hora = String(ult.hora).slice(0, 5);
      const tent = lista.map((x) => `<li>${new Date(x.created_at).toLocaleString("pt-PT", { timeZone: "Europe/Lisbon", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} — ${esc(motivo(x))}</li>`).join("");
      const wa = `https://wa.me/351${encodeURIComponent(ult.telemovel)}`;
      const corpo = `<p style="margin:0 0 14px"><span style="display:inline-block;padding:6px 12px;border-radius:999px;background:#FDECEC;color:#A3261F;font-size:13px;font-weight:bold">● Marcação não concluída</span></p>
<h1 style="margin:0 0 10px;font-size:24px">${esc(ult.nome)}</h1>
<p style="margin:0 0 6px;font-size:15px">Queria: <b>${esc(dataLonga(ult.data))} às ${hora}</b> · ${ult.tipo === "renovacao" ? "renovação" : "obtenção"} · ${Number(ult.valor).toFixed(2).replace(".", ",")} €</p>
<p style="margin:0 0 6px;font-size:15px">Telemóvel: <a href="tel:+351${esc(ult.telemovel)}"><b>${esc(ult.telemovel)}</b></a> · <a href="${wa}">WhatsApp</a>${ult.email ? ` · ${esc(ult.email)}` : ""}${ult.nif ? ` · NIF ${esc(ult.nif)}` : ""}</p>
<p style="margin:14px 0 4px;font-size:15px"><b>Tentativas (MB WAY):</b></p><ul style="margin:0 0 14px;padding-left:20px;font-size:14px;line-height:22px">${tent}</ul>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF6E0;border-radius:12px"><tr><td style="padding:14px 16px;font-size:14px;line-height:20px;color:#6B4E00"><b>A fazer:</b> ligar hoje. A vaga ficou livre no site. Se quiser marcar, marque na Gestão › Psicotécnicos (pode pagar ao balcão).</td></tr></table>`;
      await enviarEmail(sb, `Ligar: ${ult.nome} não conseguiu pagar o psicotécnico (${hora}, ${ult.data.split("-").reverse().join("/")})`, moldura(corpo));
      avisos++;
    }
    await sb.from("marcacoes_psi").update({ aviso_falha_em: new Date().toISOString() }).in("id", ids);
  }
  return new Response(JSON.stringify({ verificadas: pend?.length ?? 0, avisos }), { headers: { "Content-Type": "application/json" } });
});
