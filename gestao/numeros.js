/* Gestão Instituto 31 · Números (painel de crescimento): semana a semana, últimas 8 semanas. */
(function () {
  var G = window.G, sb = G.sb, esc = G.esc;
  var N = { d: null, a: false };
  function seg(d) { var x = new Date(d); x.setHours(12, 0, 0, 0); var w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return x.toISOString().slice(0, 10); }
  function dm(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); }
  function eur(v) { return (Math.round(v * 100) / 100).toLocaleString('pt-PT', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + ' €'; }
  function carregar() {
    if (N.a) return; N.a = true;
    var ini = new Date(seg(new Date()) + 'T12:00:00'); ini.setDate(ini.getDate() - 7 * 7); var desde = seg(ini);
    var sem = []; for (var i = 0; i < 8; i++) { var d = new Date(desde + 'T12:00:00'); d.setDate(d.getDate() + 7 * i); sem.push(d.toISOString().slice(0, 10)); }
    var q = function (p) { return p.then(function (r) { return Array.isArray(r.data) ? r.data : []; }); };
    Promise.all([
      q(sb.from('marcacoes_psi').select('created_at,pago_em,valor,estado,tipo').gte('created_at', desde).limit(5000)),
      q(sb.from('pedidos_site').select('created_at,tipo,curso').gte('created_at', desde).limit(5000)),
      q(sb.from('inscricoes').select('created_at,estado,valor_pago').gte('created_at', desde).limit(5000)),
      q(sb.from('emails_log').select('created_at,tipo,estado').gte('created_at', desde).limit(20000)),
      q(sb.from('empresas').select('enviado_em,estado,opt_out,aprovado,email').limit(10000))
    ]).then(function (r) {
      var M = r[0], P = r[1], I = r[2], E = r[3], EM = r[4];
      var linhas = [
        ['Psicotécnicos marcados e pagos', function (s) { return M.filter(function (x) { return x.pago_em && seg(x.pago_em) === s; }).length; }],
        ['Receita dos psicotécnicos', function (s) { return M.filter(function (x) { return x.pago_em && seg(x.pago_em) === s; }).reduce(function (a, x) { return a + (+x.valor || 0); }, 0); }, 'eur'],
        ['Marcações por pagar ou expiradas', function (s) { return M.filter(function (x) { return !x.pago_em && seg(x.created_at) === s; }).length; }],
        ['Pedidos do site (pré-inscrições)', function (s) { return P.filter(function (x) { return x.tipo !== 'aviso_abertura' && seg(x.created_at) === s; }).length; }],
        ['Pedidos «avise-me quando abrir»', function (s) { return P.filter(function (x) { return x.tipo === 'aviso_abertura' && seg(x.created_at) === s; }).length; }],
        ['Inscrições em turmas', function (s) { return I.filter(function (x) { return seg(x.created_at) === s; }).length; }],
        ['Propostas enviadas a empresas', function (s) { return EM.filter(function (x) { return x.enviado_em && seg(x.enviado_em) === s; }).length; }],
        ['Avisos de renovação enviados', function (s) { return E.filter(function (x) { return /^renovacao/.test(x.tipo) && x.estado === 'enviado' && seg(x.created_at) === s; }).length; }],
        ['Pedidos de avaliação no Google', function (s) { return E.filter(function (x) { return /avalia/.test(x.tipo) && x.estado === 'enviado' && seg(x.created_at) === s; }).length; }],
        ['Emails com erro', function (s) { return E.filter(function (x) { return x.estado === 'erro' && seg(x.created_at) === s; }).length; }]
      ];
      var tot = { emp: EM.filter(function (x) { return x.aprovado && x.email; }).length, env: EM.filter(function (x) { return x.enviado_em; }).length, out: EM.filter(function (x) { return x.opt_out; }).length, resp: EM.filter(function (x) { return /respond|interess|cliente/i.test(x.estado || ''); }).length };
      N.d = { sem: sem, linhas: linhas.map(function (l) { return [l[0], sem.map(l[1]), l[2]]; }), tot: tot };
      G.render();
    }).catch(function (e) { N.a = false; console.error(e); G.toast('Não foi possível carregar os números.', 'warn'); });
  }
  function pag() {
    var h = '<div class="ph"><div><h1><em>Números</em></h1><p>Semana a semana (segunda a domingo), últimas 8 semanas. Serve para ver o que está a trazer clientes.</p></div><div class="ph-acts"><button class="btn btn-out btn-sm" data-nref="1">Atualizar</button></div></div>';
    if (!N.d) { carregar(); return h + '<p class="muted">A carregar…</p>'; }
    var d = N.d, ult = d.sem.length - 1;
    var cards = [[d.linhas[0][0], d.linhas[0][1][ult], d.linhas[0][1][ult - 1]], [d.linhas[1][0], d.linhas[1][1][ult], d.linhas[1][1][ult - 1], 'eur'], [d.linhas[3][0], d.linhas[3][1][ult], d.linhas[3][1][ult - 1]], [d.linhas[5][0], d.linhas[5][1][ult], d.linhas[5][1][ult - 1]]];
    h += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:16px">' + cards.map(function (c) { var dif = c[1] - c[2], f = c[3] === 'eur' ? eur : String; return '<div class="card" style="padding:14px 16px"><div class="muted" style="font-size:12px">' + esc(c[0]) + ' · esta semana</div><div style="font-size:26px;font-weight:600;margin-top:4px">' + f(c[1]) + '</div><div style="font-size:12px;color:' + (dif > 0 ? 'var(--sage)' : dif < 0 ? 'var(--rose)' : 'var(--ink3)') + '">' + (dif > 0 ? '▲ ' : dif < 0 ? '▼ ' : '') + (dif === 0 ? 'igual à semana passada' : f(Math.abs(dif)) + ' face à semana passada') + '</div></div>'; }).join('') + '</div>';
    h += '<div class="card" style="padding:0"><div class="tw"><table><thead><tr><th>Semana de</th>' + d.sem.map(function (s) { return '<th style="text-align:right">' + dm(s) + '</th>'; }).join('') + '</tr></thead><tbody>' + d.linhas.map(function (l) { return '<tr><td>' + esc(l[0]) + '</td>' + l[1].map(function (v, i) { return '<td style="text-align:right' + (i === ult ? ';font-weight:600' : '') + '">' + (l[2] === 'eur' ? (v ? eur(v) : '—') : (v || '—')) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div>';
    var t = d.tot;
    h += '<div class="card" style="margin-top:16px"><h3 style="margin:0 0 6px;font-size:14px">Empresas</h3><p style="margin:0;font-size:13.5px">' + t.emp + ' empresas com email aprovadas · <b>' + t.env + '</b> propostas enviadas · ' + t.out + ' pediram para não receber' + (t.resp ? ' · ' + t.resp + ' com resposta/interesse' : '') + '. Ao ritmo de 120 por dia útil, faltam cerca de ' + Math.max(0, Math.ceil((t.emp - t.env) / 120)) + ' dias úteis.</p></div>';
    return h;
  }
  // ───────── Faturação: o que foi pago e o estado da fatura no TOConline
  var FT = { d: null, a: false };
  function pagFaturacao() {
    var h = '<div class="ph"><div><h1><em>Faturação</em></h1><p>Pagamentos recebidos e o estado da fatura-recibo no TOConline (últimos 60 dias).</p></div><div class="ph-acts"><button class="btn btn-out btn-sm" data-fref="1">Atualizar</button></div></div>';
    if (!FT.d) {
      if (!FT.a) { FT.a = true; var desde = new Date(Date.now() - 60 * 864e5).toISOString();
        Promise.all([sb.from('config_interna').select('valor').eq('chave', 'FATURACAO').maybeSingle(), sb.from('marcacoes_psi').select('data,hora,nome,nif,valor,pago_em,metodo_pag,fatura_estado,fatura_erro,toc_doc_id,estado').not('pago_em', 'is', null).gte('pago_em', desde).order('pago_em', { ascending: false }).limit(500), sb.from('faturas').select('num,descricao,total,estado,data_emissao,pdf_url').order('created_at', { ascending: false }).limit(200)])
          .then(function (r) { FT.d = { modo: (r[0].data || {}).valor || '—', m: Array.isArray(r[1].data) ? r[1].data : [], f: Array.isArray(r[2].data) ? r[2].data : [] }; FT.a = false; G.render(); })
          .catch(function () { FT.a = false; G.toast('Não foi possível carregar.', 'warn'); }); }
      return h + '<p class="muted">A carregar…</p>';
    }
    var d = FT.d, modo = String(d.modo).replace(/"/g, '');
    var expl = { rascunho: 'As faturas ficam em <b>rascunho</b> no TOConline (série WEB): confirme lá e finalize. Depois de uma semana sem erros passamos a final, com PDF enviado ao cliente.', final: 'As faturas são <b>emitidas e finalizadas</b> automaticamente, e o PDF segue no email de confirmação.', desligada: 'A faturação automática está <b>desligada</b>.' }[modo] || '';
    h += '<div class="alert ' + (modo === 'final' ? 'as' : 'aw') + '"><div>Modo atual: <b>' + esc(modo) + '</b>. ' + expl + '</div></div>';
    var tot = d.m.reduce(function (a, x) { return a + (+x.valor || 0); }, 0), semFat = d.m.filter(function (x) { return !x.toc_doc_id; }).length, erros = d.m.filter(function (x) { return x.fatura_erro; }).length;
    h += '<p style="margin:0 0 10px">' + d.m.length + ' pagamentos · <b>' + eur(tot) + '</b>' + (semFat ? ' · <span style="color:var(--rose)">' + semFat + ' sem fatura no TOConline</span>' : '') + (erros ? ' · <span style="color:var(--rose)">' + erros + ' com erro</span>' : '') + '</p>';
    h += '<div class="card" style="padding:0"><div class="tw"><table><thead><tr><th>Pago em</th><th>Cliente</th><th>NIF</th><th style="text-align:right">Valor</th><th>Fatura</th></tr></thead><tbody>' + (d.m.length ? d.m.map(function (x) { return '<tr><td>' + esc(String(x.pago_em).slice(0, 10).split('-').reverse().join('/')) + '</td><td>' + esc(x.nome || '') + '<div class="muted">Consulta ' + esc((x.data || '').split('-').reverse().join('/')) + ' ' + esc(x.hora || '') + (x.metodo_pag ? ' · ' + esc(x.metodo_pag) : '') + '</div></td><td>' + esc(x.nif || 'consumidor final') + '</td><td style="text-align:right">' + eur(+x.valor || 0) + '</td><td>' + (x.fatura_erro ? '<span class="chip cr" title="' + esc(x.fatura_erro) + '">erro</span>' : x.toc_doc_id ? '<span class="chip ' + (x.fatura_estado === 'final' ? 'cg' : 'co') + '">' + esc(x.fatura_estado || 'criada') + '</span>' : '<span class="chip cn">por emitir</span>') + '</td></tr>'; }).join('') : '<tr><td colspan="5" class="muted">Ainda não há pagamentos nos últimos 60 dias.</td></tr>') + '</tbody></table></div></div>';
    if (d.f.length) h += '<div class="card" style="padding:0;margin-top:16px"><div class="tw"><table><thead><tr><th>N.º</th><th>Descrição</th><th style="text-align:right">Total</th><th>Estado</th><th></th></tr></thead><tbody>' + d.f.map(function (x) { return '<tr><td>' + esc(x.num || '') + '</td><td>' + esc(x.descricao || '') + '</td><td style="text-align:right">' + eur(+x.total || 0) + '</td><td>' + esc(x.estado || '') + '</td><td>' + (x.pdf_url ? '<a href="' + esc(x.pdf_url) + '" target="_blank" rel="noopener">PDF</a>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    return h;
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-nref]')) { N.d = null; N.a = false; G.render(); } if (e.target.closest('[data-fref]')) { FT.d = null; G.render(); } });
  window.Numeros = { pag: pag, pagFaturacao: pagFaturacao };
})();
