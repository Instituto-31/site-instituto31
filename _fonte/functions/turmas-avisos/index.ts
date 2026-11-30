// Avisos automáticos das turmas (pg_cron, todos os dias às 9h17 UTC):
// 1) à equipa: prazo de comunicação ao IMT a chegar (2 dias úteis antes do limite, ou já passou) e ainda sem data de comunicação;
// 2) aos formandos: na véspera do início, com dia, hora e local da 1.ª sessão;
// 3) a quem pediu no site «avise-me quando abrir»: quando há turma nova do curso (uma vez por pedido).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { moldura, dataLonga } from "./_email.ts";
const chaveServico = (): string => { try { const k = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default; if (k) return k; } catch { /* */ } return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!; };
const e = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const NOME: Record<string, string> = { FC_C: "CAM contínua (mercadorias)", FC_D: "CAM contínua (passageiros)", FIA_C: "CAM inicial (mercadorias)", FIA_D: "CAM inicial (passageiros)", TVDE: "TVDE inicial", TVDE_I: "TVDE inicial", TVDE_C: "TVDE contínua", CMT: "Táxi inicial", CMT_C: "Táxi contínua", TCC: "TCC inicial", TCC_C: "TCC contínua" };
function hojeLisboa() { return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }
function soma(iso: string, n: number) { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
const dt = (x: string) => x.split("-").reverse().join("/");
const PAGINA: Record<string, string> = { FC_C: "Curso-CAM-Mercadorias-Continua.html", FC_D: "Curso-CAM-Passageiros-Continua.html", FIA_C: "Curso-CAM-Mercadorias-Inicial.html", FIA_D: "Curso-CAM-Passageiros-Inicial.html", TVDE: "Curso-TVDE.html", TVDE_I: "Curso-TVDE.html", TVDE_C: "Curso-TVDE-Continua.html", CMT: "Curso-Taxi-Inicial.html", CMT_C: "Curso-Taxi-Continua.html", TCC: "Curso-TCC-Inicial.html", TCC_C: "Curso-TCC-Continua.html" };
// curso escrito no pedido do site → chaves de turma que lhe servem
function chavesDoPedido(c: string): string[] {
  const x = c.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const cont = /continua|renov|reciclag/.test(x), ini = /inicial/.test(x);
  if (/tvde/.test(x)) return cont ? ["TVDE_C"] : ini ? ["TVDE", "TVDE_I"] : ["TVDE", "TVDE_I", "TVDE_C"];
  if (/taxi|cmt/.test(x)) return cont ? ["CMT_C"] : ini ? ["CMT"] : ["CMT", "CMT_C"];
  if (/tcc|crianca/.test(x)) return cont ? ["TCC_C"] : ini ? ["TCC"] : ["TCC", "TCC_C"];
  if (/cam|motorista|mercadoria|passageiro/.test(x)) { const m = /mercadoria/.test(x), p = /passageiro/.test(x); const k: string[] = []; if (!ini) { if (!p) k.push("FC_C"); if (!m) k.push("FC_D"); } if (!cont) { if (!p) k.push("FIA_C"); if (!m) k.push("FIA_D"); } return k; }
  return [];
}

async function enviar(para: string, nome: string, assunto: string, html: string) {
  try {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", { method: "POST", headers: { "api-key": Deno.env.get("BREVO_API_KEY")!, "Content-Type": "application/json", accept: "application/json" }, body: JSON.stringify({ sender: { name: "Instituto 31", email: "geral@instituto31.pt" }, replyTo: { email: "geral@instituto31.pt", name: "Instituto 31" }, to: [{ email: para, name: nome }], subject: assunto, htmlContent: html }) });
    const j = await r.json().catch(() => ({})); return { ok: r.ok, id: j.messageId ?? null };
  } catch { return { ok: false, id: null }; }
}

Deno.serve(async (req) => {
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, chaveServico(), { auth: { persistSession: false } });
  const simular = new URL(req.url).searchParams.get("simular") === "1";
  const hoje = hojeLisboa(), amanha = soma(hoje, 1);
  const { data: fer } = await sb.from("feriados").select("data");
  const F = new Set((fer ?? []).map((x: { data: string }) => x.data));
  const util = (iso: string) => { const w = new Date(iso + "T12:00:00Z").getUTCDay(); return w !== 0 && w !== 6 && !F.has(iso); };
  const uteisAte = (a: string, b: string) => { let n = 0, d = a; while (d < b) { d = soma(d, 1); if (util(d)) n++; } return n; };
  const { data: ts } = await sb.from("turmas").select("*").neq("estado", "cancelada").neq("estado", "concluida").gte("ini", hoje);
  const res = { imt: 0, vespera: 0, abertura: 0, erros: 0 };
  const { data: pedidos } = await sb.from("pedidos_site").select("id,curso,nome,email,dados,estado").eq("tipo", "aviso_abertura").in("estado", ["novo", "contactado"]).limit(1000);
  for (const t of ts ?? []) {
    // deno-lint-ignore no-explicit-any
    const T: any = t;
    // 1) prazo IMT
    if (!T.data_comunicacao_imt && T.prazo_comunicacao_imt && T.aviso_imt_em !== hoje && (!T.aviso_imt_em || T.aviso_imt_em < soma(hoje, -2))) {
      const faltam = T.prazo_comunicacao_imt >= hoje ? uteisAte(hoje, T.prazo_comunicacao_imt) : -1;
      if (faltam <= 2) {
        const tit = faltam < 0 ? `Prazo do IMT ultrapassado: ${T.nome}` : `Comunicar ${T.nome} ao IMT até ${dt(T.prazo_comunicacao_imt)}`;
        const corpo = `<h1 style="margin:0 0 10px;font-size:22px">${e(tit)}</h1><p style="font-size:15px;line-height:22px">Turma <b>${e(T.nome)}</b> (${e(NOME[T.curso] ?? T.curso)}), início a <b>${dt(T.ini)}</b>.</p><p style="font-size:15px;line-height:22px">${faltam < 0 ? "Já não cumpre os 5 dias úteis. Mude a data de início ou confirme com o IMT." : "A ação tem de ser comunicada com 5 dias úteis completos de antecedência."} Depois de comunicar, registe a data na Gestão (turma › Resumo › «Comunicada ao IMT em») para este aviso parar.</p><p><a href="https://gestao.instituto31.pt/" style="color:#0670C2">Abrir a Gestão</a></p>`;
        if (!simular) {
          for (const para of ["geral@instituto31.pt", "coordenacao@instituto31.pt"]) { const r = await enviar(para, "Instituto 31", tit, moldura(tit, corpo, tit)); await sb.from("emails_log").insert({ tipo: "turma_imt", para: [para], assunto: tit, estado: r.ok ? "enviado" : "erro", message_id: r.id }); if (!r.ok) res.erros++; }
          await sb.from("turmas").update({ aviso_imt_em: hoje }).eq("id", T.id);
        }
        res.imt++;
      }
    }
    // 3) avisar quem pediu abertura deste curso (turma com data, ainda por começar)
    if (T.ini > hoje && T.estado !== "cancelada") {
      for (const pd of pedidos ?? []) {
        // deno-lint-ignore no-explicit-any
        const P: any = pd; const D = P.dados ?? {};
        if (!/@/.test(P.email ?? "") || D.avisado_turma || !chavesDoPedido(P.curso ?? "").includes(T.curso)) continue;
        const pn = String(P.nome ?? "").split(" ")[0] || "Olá";
        const ass = `Abriu uma turma de ${NOME[T.curso] ?? T.curso}`;
        const link = "https://instituto31.pt/" + (PAGINA[T.curso] ?? "");
        const corpo = `<p style="margin:0 0 14px"><span style="display:inline-block;padding:6px 12px;border-radius:999px;background:#E8F2FB;color:#0670C2;font-size:13px;font-weight:bold">Turma nova</span></p><h1 style="margin:0 0 8px;font-size:26px;line-height:31px">${e(NOME[T.curso] ?? T.curso)}</h1><p style="font-size:15px;line-height:23px;color:#555B63">Olá ${e(pn)}, pediu-nos para avisar quando abrisse uma turma. Aqui está.</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F6F8;border-radius:16px;margin:0 0 20px"><tr><td style="padding:18px 22px;font-size:15px;line-height:24px">Início: <b>${e(dataLonga(T.ini, "pt"))}</b>${T.horario ? "<br>Horário: " + e(T.horario) : ""}<br>${/teams/i.test(T.modalidade ?? "") ? "Online (Microsoft Teams)" : e(T.local || "Instituto 31, Guimarães")}</td></tr></table><p style="margin:0 0 18px"><a href="${link}" style="display:inline-block;padding:14px 22px;border-radius:999px;background:#0670C2;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none">Ver o curso e inscrever-me</a></p><p style="font-size:13px;line-height:19px;color:#555B63">As vagas são limitadas. Dúvidas? Responda a este email ou ligue 916 31 31 31.</p>`;
        if (!simular) {
          const r = await enviar(P.email, P.nome ?? "", ass, moldura(ass, corpo, ass));
          await sb.from("emails_log").insert({ tipo: "turma_abertura", para: [P.email], assunto: ass, estado: r.ok ? "enviado" : "erro", message_id: r.id });
          if (r.ok) { D.avisado_turma = T.id; D.avisado_em = hoje; await sb.from("pedidos_site").update({ dados: D, estado: "contactado" }).eq("id", P.id); } else res.erros++;
        } else D.avisado_turma = T.id;
        P.dados = D; res.abertura++;
      }
    }
    // 2) véspera do início
    const ss = T.sessoes && typeof T.sessoes === "object" ? Object.values(T.sessoes).flat() as { data?: string; das?: string; modal?: string }[] : [];
    const prim = ss.filter((s) => s.data && s.das).sort((a, b) => (a.data! + a.das!).localeCompare(b.data! + b.das!))[0];
    const inicio = prim?.data ?? T.ini;
    if (inicio === amanha && T.aviso_vespera_em !== hoje) {
      const { data: ins } = await sb.from("inscricoes").select("estado,pessoas(nome,email)").eq("turma_id", T.id);
      // deno-lint-ignore no-explicit-any
      const alvo = (ins ?? []).filter((i: any) => i.estado !== "desistiu" && i.estado !== "transitou" && /@/.test(i.pessoas?.email ?? ""));
      const online = /teams/i.test(T.modalidade ?? "") || /teams/i.test(T.local ?? "");
      for (const i of alvo) {
        // deno-lint-ignore no-explicit-any
        const p: any = i.pessoas, pn = String(p.nome ?? "").split(" ")[0];
        const ass = `${pn}, a formação começa amanhã`;
        const corpo = `<p style="margin:0 0 14px"><span style="display:inline-block;padding:6px 12px;border-radius:999px;background:#E8F2FB;color:#0670C2;font-size:13px;font-weight:bold">Começa amanhã</span></p><h1 style="margin:0 0 8px;font-size:26px;line-height:31px">${e(NOME[T.curso] ?? T.nome)}</h1><p style="font-size:15px;line-height:23px;color:#555B63">Olá ${e(pn)}, está tudo pronto para amanhã.</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F6F8;border-radius:16px;margin:0 0 20px"><tr><td style="padding:18px 22px;font-size:15px;line-height:24px"><b>${e(dataLonga(inicio, "pt"))}</b>${prim?.das ? " às " + e(prim.das) : ""}<br>${online ? "Online (Microsoft Teams): o link segue por email antes da sessão." : e(T.local || "Instituto 31, Rua Dr. João Afonso de Almeida 315, Guimarães")}</td></tr></table><p style="font-size:15px;line-height:23px">Traga o Cartão de Cidadão${/TVDE|CMT|FIA|FC_|TCC/.test(T.curso) ? " e a carta de condução" : ""}. Se não puder vir, avise-nos o quanto antes: responda a este email ou ligue 916 31 31 31.</p>`;
        if (!simular) { const r = await enviar(p.email, p.nome, ass, moldura(ass, corpo, ass)); await sb.from("emails_log").insert({ tipo: "turma_vespera", para: [p.email], assunto: ass, estado: r.ok ? "enviado" : "erro", message_id: r.id }); if (!r.ok) res.erros++; }
        res.vespera++;
      }
      if (!simular) await sb.from("turmas").update({ aviso_vespera_em: hoje }).eq("id", T.id);
    }
  }
  return new Response(JSON.stringify({ hoje, turmas: (ts ?? []).length, ...res, simular }), { headers: { "Content-Type": "application/json" } });
});
