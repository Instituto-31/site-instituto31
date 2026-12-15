/* Gestão Instituto 31 · WhatsApp (913 131 031): conversas do assistente, resposta da equipa. */
(function () {
  var G = window.G, sb = G.sb, esc = G.esc;
  var W = { conv: null, msgs: null, sel: null, a: false, timer: null, filtro: 'todas', enviando: false };
  function hm(iso) { var d = new Date(iso); return d.toLocaleString('pt-PT', { timeZone: 'Europe/Lisbon', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
  function tel(t) { t = String(t || ''); return t.replace(/^351(\d{3})(\d{3})(\d{3})$/, '+351 $1 $2 $3'); }
  function precisaPessoa(c) { return c.modo === 'humano' && c.humano_desde && Date.now() - Date.parse(c.humano_desde) < 86400000; }
  function porLer(c) { return c.ultima_entrada_em && (!c.lida_em || Date.parse(c.lida_em) < Date.parse(c.ultima_entrada_em)); }
  function chamar(acao, extra) {
    return sb.auth.getSession().then(function (r) {
      var t = r.data.session && r.data.session.access_token;
      return fetch(G.FN + '/whatsapp-equipa', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(Object.assign({ acao: acao }, extra || {})) }).then(function (x) { return x.json(); });
    });
  }
  function carregar(silencioso) {
    if (W.a) return; W.a = true;
    sb.from('whatsapp_conversas').select('*').order('ultima_entrada_em', { ascending: false, nullsFirst: false }).limit(300).then(function (r) {
      W.conv = r.data || []; W.a = false;
      if (W.sel) abrir(W.sel, true); else if (!silencioso) G.render(); else G.render();
    });
  }
  function abrir(t, silencioso) {
    W.sel = t;
    sb.from('whatsapp_mensagens').select('direcao,texto,estado,automatica,autor,created_at,erro').eq('telefone', t).order('created_at').limit(500).then(function (r) {
      W.msgs = r.data || []; G.render();
      var c = (W.conv || []).find(function (x) { return x.telefone === t; });
      if (c && porLer(c) && !silencioso) chamar('lida', { telefone: t }).then(function () { c.lida_em = new Date().toISOString(); G.render(); });
      setTimeout(function () { var el = document.getElementById('wa-fio'); if (el) el.scrollTop = el.scrollHeight; }, 30);
    });
  }
  function relogio() {
    clearInterval(W.timer);
    W.timer = setInterval(function () { if (G.S.pag !== 'whatsapp') { clearInterval(W.timer); W.timer = null; return; } if (!W.enviando && !(document.activeElement && document.activeElement.id === 'wa-txt')) carregar(true); }, 20000);
  }
  function pag() {
    if (!W.conv) { carregar(); return '<div class="card muted">A carregar conversas…</div>'; }
    if (!W.timer) relogio();
    var lista = W.conv.filter(function (c) { return W.filtro === 'pessoa' ? precisaPessoa(c) : W.filtro === 'porler' ? porLer(c) : true; });
    var nP = W.conv.filter(precisaPessoa).length, nL = W.conv.filter(porLer).length;
    var h = '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px">' +
      '<button class="btn ' + (W.filtro === 'todas' ? 'btn-teal' : 'btn-out') + ' btn-xs" data-waf="todas">Todas (' + W.conv.length + ')</button>' +
      '<button class="btn ' + (W.filtro === 'pessoa' ? 'btn-teal' : 'btn-out') + ' btn-xs" data-waf="pessoa">Precisam de pessoa' + (nP ? ' <span class="chip cr" style="margin-left:4px">' + nP + '</span>' : '') + '</button>' +
      '<button class="btn ' + (W.filtro === 'porler' ? 'btn-teal' : 'btn-out') + ' btn-xs" data-waf="porler">Por ler' + (nL ? ' (' + nL + ')' : '') + '</button>' +
      '<button class="btn btn-out btn-xs" data-waref="1">↻ Atualizar</button><span class="muted" style="margin-left:auto">WhatsApp do assistente · 913 131 031</span></div>';
    h += '<div style="display:grid;grid-template-columns:minmax(240px,320px) 1fr;gap:14px;align-items:start" class="wa-grid">';
    h += '<div class="card" style="padding:0;max-height:70vh;overflow:auto">' + (lista.length ? lista.map(function (c) {
      var on = W.sel === c.telefone;
      return '<div data-wasel="' + esc(c.telefone) + '" style="padding:12px 14px;border-bottom:1px solid var(--border);cursor:pointer;' + (on ? 'background:var(--bg)' : '') + '">' +
        '<div style="display:flex;justify-content:space-between;gap:8px"><b style="' + (porLer(c) ? '' : 'font-weight:500') + '">' + esc(c.nome || tel(c.telefone)) + '</b><span class="muted">' + (c.ultima_entrada_em ? hm(c.ultima_entrada_em) : '') + '</span></div>' +
        '<div class="muted">' + esc(tel(c.telefone)) + (precisaPessoa(c) ? ' · <span class="chip cr">precisa de pessoa</span>' : '') + (porLer(c) ? ' · <span class="chip co">por ler</span>' : '') + '</div></div>';
    }).join('') : '<div class="muted" style="padding:14px">Sem conversas neste filtro.</div>') + '</div>';
    h += '<div class="card" style="padding:0;display:flex;flex-direction:column;min-height:50vh">';
    if (!W.sel) h += '<div class="muted" style="padding:20px">Escolha uma conversa à esquerda.</div>';
    else {
      var c = W.conv.find(function (x) { return x.telefone === W.sel; }) || { telefone: W.sel };
      var ultE = (W.msgs || []).filter(function (m) { return m.direcao === 'entrada'; }).pop();
      var resta = ultE ? 24 - (Date.now() - Date.parse(ultE.created_at)) / 3600000 : -1;
      h += '<div style="padding:12px 16px;border-bottom:1px solid var(--border);display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div style="flex:1"><b>' + esc(c.nome || tel(c.telefone)) + '</b><div class="muted">' + esc(tel(c.telefone)) + ' · ' + (precisaPessoa(c) ? 'assistente em pausa (equipa a responder)' : 'assistente a responder') + '</div></div>' +
        '<a class="btn btn-out btn-xs" href="tel:+' + esc(c.telefone) + '">Ligar</a>' + (precisaPessoa(c) ? '<button class="btn btn-out btn-xs" data-wadev="' + esc(c.telefone) + '">Devolver ao assistente</button>' : '') + '</div>';
      h += '<div id="wa-fio" style="flex:1;overflow:auto;max-height:55vh;padding:14px 16px;display:flex;flex-direction:column;gap:8px;background:var(--bg)">' + (W.msgs || []).map(function (m) {
        var eu = m.direcao === 'saida';
        var quem = eu ? (m.automatica ? 'Assistente' : (m.autor || 'Equipa')) : (c.nome || 'Cliente');
        var est = eu ? (m.estado === 'read' ? ' · lida' : m.estado === 'delivered' ? ' · entregue' : m.estado === 'failed' || m.estado === 'erro' ? ' · <span style="color:var(--rose)">não entregue</span>' : '') : '';
        return '<div style="align-self:' + (eu ? 'flex-end' : 'flex-start') + ';max-width:78%;background:' + (eu ? (m.automatica ? '#EEF4FB' : '#E7F6EC') : '#fff') + ';border:1px solid var(--border);border-radius:12px;padding:8px 11px">' +
          '<div style="white-space:pre-wrap;font-size:14px">' + esc(m.texto || '') + '</div><div class="muted" style="font-size:11px;margin-top:3px">' + esc(quem) + ' · ' + hm(m.created_at) + est + '</div></div>';
      }).join('') + '</div>';
      if (resta > 0) {
        h += '<div style="padding:10px 12px;border-top:1px solid var(--border)"><div style="display:flex;gap:8px"><textarea id="wa-txt" rows="2" style="flex:1;resize:vertical;font:inherit;padding:8px 10px;border:1px solid var(--border);border-radius:8px" placeholder="Escreva a resposta (sai pelo 913 e o assistente fica em pausa nesta conversa)"></textarea><button class="btn btn-teal" data-waenv="' + esc(c.telefone) + '"' + (W.enviando ? ' disabled' : '') + '>Enviar</button></div>' +
          '<div class="muted" style="margin-top:4px">Pode responder durante mais ' + (resta >= 1 ? Math.floor(resta) + ' h' : Math.max(1, Math.round(resta * 60)) + ' min') + ' (regra das 24 h do WhatsApp).</div></div>';
      } else h += '<div class="muted" style="padding:12px 16px;border-top:1px solid var(--border)">Passaram mais de 24 h desde a última mensagem do cliente: o WhatsApp não deixa responder livremente. Ligue ao cliente ou espere que ele volte a escrever.</div>';
    }
    h += '</div></div><style>@media(max-width:820px){.wa-grid{grid-template-columns:1fr!important}}</style>';
    return h;
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-waf],[data-waref],[data-wasel],[data-wadev],[data-waenv]');
    if (!t) return;
    var d = t.dataset;
    if (d.waf) { W.filtro = d.waf; G.render(); }
    else if (d.waref) { carregar(); }
    else if (d.wasel) { abrir(d.wasel); }
    else if (d.wadev) { chamar('devolver', { telefone: d.wadev }).then(function (j) { if (j.ok) { G.toast('Conversa devolvida ao assistente.'); carregar(); } else G.toast(j.erro || 'Não foi possível.', 'warn'); }); }
    else if (d.waenv) {
      var ta = document.getElementById('wa-txt'), txt = ta ? ta.value.trim() : '';
      if (!txt) { G.toast('Escreva a mensagem.', 'warn'); return; }
      W.enviando = true; t.disabled = true;
      chamar('responder', { telefone: d.waenv, texto: txt }).then(function (j) {
        W.enviando = false;
        if (!j.ok) { t.disabled = false; G.toast(j.erro || 'Não foi possível enviar.', 'warn'); return; }
        G.toast('Enviada pelo 913.'); carregar();
      }).catch(function () { W.enviando = false; t.disabled = false; G.toast('Sem ligação.', 'warn'); });
    }
  });
  window.WhatsApp = { pag: pag, porAtender: function () { return (W.conv || []).filter(precisaPessoa).length; }, carregar: function () { if (!W.conv) carregar(true); } };
})();
