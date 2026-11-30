// Instituto 31 – ponte entre o site (marcações de psicotécnicos) e a agenda coordenacao@
// Só responde a pedidos com a chave certa (guardada nas Propriedades do script).
function cal_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('CAL_ID');
  var c = id ? CalendarApp.getCalendarById(id) : null;
  if (!c) { var l = CalendarApp.getCalendarsByName('Psicotécnicos'); c = l.length ? l[0] : CalendarApp.createCalendar('Psicotécnicos', { color: CalendarApp.Color.BLUE }); p.setProperty('CAL_ID', c.getId()); }
  return c;
}
// Agenda das turmas (calendário "Formação"), separada da dos psicotécnicos
function calForm_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('CAL_FORM_ID');
  var c = id ? CalendarApp.getCalendarById(id) : null;
  if (!c) { var l = CalendarApp.getCalendarsByName('Formação'); c = l.length ? l[0] : CalendarApp.createCalendar('Formação', { color: CalendarApp.Color.GREEN }); p.setProperty('CAL_FORM_ID', c.getId()); }
  return c;
}
function ok_(e) { return e && e.parameter && e.parameter.token === PropertiesService.getScriptProperties().getProperty('TOKEN'); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// GET ?token=…&from=ms&to=ms  →  [{s, e}] (só horas ocupadas, sem detalhes)
function doGet(e) {
  if (!ok_(e)) return out_({ erro: 'acesso' });
  var from = new Date(Number(e.parameter.from)), to = new Date(Number(e.parameter.to));
  var evs = cal_().getEvents(from, to);
  var r = [];
  for (var i = 0; i < evs.length; i++) {
    var ev = evs[i];
    if (ev.getTransparency && ev.getTransparency() === CalendarApp.EventTransparency.TRANSPARENT) continue;
    r.push({ s: ev.getStartTime().getTime(), e: ev.getEndTime().getTime(), d: ev.isAllDayEvent() });
  }
  return out_(r);
}

// POST ?token=…  body JSON {titulo, descricao, inicio(ms), fim(ms), local, id}  →  cria o evento
function doPost(e) {
  if (!ok_(e)) return out_({ erro: 'acesso' });
  var b = JSON.parse(e.postData.contents);
  // {acao:'turma', turma, de(ms), ate(ms), eventos:[{titulo, descricao, inicio, fim, local}]} → substitui as sessões dessa turma
  if (b.acao === 'turma') {
    var cf = calForm_(), marca = 'Turma: ' + b.turma, apagados = 0, criados = 0;
    var velhos = cf.getEvents(new Date(Number(b.de) - 86400000 * 400), new Date(Number(b.ate) + 86400000 * 400), { search: b.turma });
    for (var j = 0; j < velhos.length; j++) { if ((velhos[j].getDescription() || '').indexOf(marca) >= 0) { velhos[j].deleteEvent(); apagados++; } }
    for (var k = 0; k < (b.eventos || []).length; k++) { var x = b.eventos[k]; cf.createEvent(x.titulo, new Date(x.inicio), new Date(x.fim), { description: (x.descricao || '') + '\n\n' + marca, location: x.local || '' }); criados++; }
    return out_({ ok: true, apagados: apagados, criados: criados });
  }
  var cal = cal_();
  // {acao:'apagar', id, data:'AAAA-MM-DD'} → apaga o evento dessa marcação (procura pelo Ref no dia)
  if (b.acao === 'apagar') {
    var d0 = new Date(b.data + 'T00:00:00'), d1 = new Date(d0.getTime() + 36 * 3600000);
    d0 = new Date(d0.getTime() - 12 * 3600000);
    var evs = cal.getEvents(d0, d1, { search: b.id }), n = 0;
    for (var i = 0; i < evs.length; i++) { if ((evs[i].getDescription() || '').indexOf(b.id) >= 0) { evs[i].deleteEvent(); n++; } }
    return out_({ ok: true, apagados: n });
  }
  var ja = cal.getEvents(new Date(b.inicio), new Date(b.fim), { search: b.id });
  if (ja.length) return out_({ ok: true, id: ja[0].getId(), repetido: true });
  var ev = cal.createEvent(b.titulo, new Date(b.inicio), new Date(b.fim), { description: b.descricao + '\n\nRef: ' + b.id, location: b.local });
  return out_({ ok: true, id: ev.getId() });
}

// Correr uma vez à mão para guardar a chave e pedir autorização.
function configurar() {
  PropertiesService.getScriptProperties().setProperty('TOKEN', 'COLOCAR_AQUI_A_CHAVE');
  cal_();
}
