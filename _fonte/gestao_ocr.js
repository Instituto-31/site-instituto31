/* Gestão Instituto 31 · Leitura do Cartão de Cidadão por fotografia (verso, zona com <<<).
   Corre no browser (Tesseract.js); a foto não sai do computador. Preenche nome, nascimento,
   nacionalidade, n.º e validade do cartão. NIF e morada não estão no verso: escrevem-se à mão. */
(function () {
  var TESS = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  var NAC = { PRT: 'Portuguesa', BRA: 'Brasileira', AGO: 'Angolana', CPV: 'Cabo-verdiana', GNB: 'Guineense', MOZ: 'Moçambicana', STP: 'São-tomense', ESP: 'Espanhola', FRA: 'Francesa', UKR: 'Ucraniana', ROU: 'Romena', IND: 'Indiana', NPL: 'Nepalesa', PAK: 'Paquistanesa', BGD: 'Bangladeshiana', CHN: 'Chinesa', GBR: 'Britânica', DEU: 'Alemã', ITA: 'Italiana', VEN: 'Venezuelana', COL: 'Colombiana', MAR: 'Marroquina' };
  function script(src) { return new Promise(function (ok, ko) { if (window.Tesseract) return ok(); var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { ko(new Error('sem ligação ao leitor')); }; document.head.appendChild(s); }); }
  // dígito de controlo ICAO 9303
  function cd(s) { var w = [7, 3, 1], t = 0; for (var i = 0; i < s.length; i++) { var c = s[i], v = c === '<' ? 0 : /\d/.test(c) ? +c : c.charCodeAt(0) - 55; t += v * w[i % 3]; } return String(t % 10); }
  var PARA_DIG = { O: '0', Q: '0', D: '0', I: '1', L: '1', Z: '2', S: '5', B: '8', G: '6', T: '7' };
  function dig(s) { return s.replace(/[OQDILZSBGT]/g, function (c) { return PARA_DIG[c]; }); }
  // corrige um algarismo mal lido usando o dígito de controlo
  var PARECE = { '0': '896', '9': '08', '8': '036', '6': '58', '5': '6', '1': '7', '7': '1', '3': '8', '2': '7' };
  function dataOk(v) { var m = +v.slice(2, 4), d = +v.slice(4, 6); return /^\d{6}$/.test(v) && m >= 1 && m <= 12 && d >= 1 && d <= 31; }
  function corrige(v, c) {
    if (cd(v) === c || !/^\d$/.test(c)) return v;
    var boas = [];
    for (var i = 0; i < v.length; i++) { var alt = PARECE[v[i]] || ''; for (var j = 0; j < alt.length; j++) { var w = v.slice(0, i) + alt[j] + v.slice(i + 1); if (cd(w) === c && dataOk(w)) boas.push(w); } }
    return boas.length === 1 ? boas[0] : v;
  }
  function data(yymmdd, futuro) { if (!/^\d{6}$/.test(yymmdd)) return ''; var y = +yymmdd.slice(0, 2), ano = futuro ? 2000 + y : (y > (new Date().getFullYear() % 100) ? 1900 + y : 2000 + y); return ano + '-' + yymmdd.slice(2, 4) + '-' + yymmdd.slice(4, 6); }
  function titulo(s) { return s.toLowerCase().replace(/(^|\s)\S/g, function (x) { return x.toUpperCase(); }).replace(/\b(Da|De|Do|Das|Dos|E)\b/g, function (x) { return x.toLowerCase(); }); }
  // devolve {nome, nasc, sexo, val, nac, num, ok}
  function lerMRZ(texto) {
    var L = texto.toUpperCase().split(/\n/).map(function (l) { return l.replace(/\s+/g, '').replace(/[«‹(\[{]/g, '<').replace(/[^A-Z0-9<]/g, ''); }).filter(function (l) { return l.length >= 25; });
    var i1 = -1; for (var i = 0; i < L.length; i++) { if (/^[IAC][A-Z<]/.test(L[i]) && /PRT|<</.test(L[i].slice(0, 6)) && L[i + 1] && L[i + 2]) { i1 = i; break; } }
    if (i1 < 0) { for (i = 0; i + 2 < L.length; i++) { if (/<</.test(L[i + 2]) && /\d{6}/.test(dig(L[i + 1].slice(0, 7)))) { i1 = i; break; } } }
    if (i1 < 0) return null;
    var a = (L[i1] + '<'.repeat(30)).slice(0, 30), b = (L[i1 + 1] + '<'.repeat(30)).slice(0, 30), c = L[i1 + 2];
    var num = a.slice(5, 14), numCd = dig(a[14]), extra = a.slice(15, 30).replace(/<+$/, '');
    var nasc = dig(b.slice(0, 6)), nascCd = dig(b[6]), sexo = b[7], val = dig(b.slice(8, 14)), valCd = dig(b[14]), nac = b.slice(15, 18).replace(/</g, '');
    c = c.replace(/<{3,}.*$/, '').replace(/<[A-Z]?$/, '');
    var partes = c.split('<<'), apelidos = (partes[0] || '').replace(/</g, ' ').trim(), nomes = (partes.slice(1).join(' ') || '').replace(/</g, ' ').replace(/\s+/g, ' ').trim();
    nasc = corrige(nasc, nascCd); val = corrige(val, valCd);
    var ok = cd(nasc) === nascCd && cd(val) === valCd;
    // n.º do CC português: 8 algarismos + dígito + 2 letras + dígito (ex.: 12345678 9 ZZ1)
    var civil = (num + extra).replace(/</g, '');
    var mm = civil.match(/^(\d{8})(\d)([A-Z]{1,2}\d?)/), numFmt = mm ? mm[1] + ' ' + mm[2] + ' ' + mm[3] : civil;
    return { nome: titulo((nomes + ' ' + apelidos).trim()), nasc: data(nasc, false), sexo: /[MF]/.test(sexo) ? sexo : '', val: data(val, true), nac: NAC[nac] || nac, num: numFmt, ok: ok };
  }
  function preenche(id, v) { var e = document.getElementById(id); if (!e || !v) return 0; e.value = v; e.style.background = '#FFF7D6'; return 1; }
  function ler(file) {
    var t = window.G.toast; t('A ler o cartão… (a primeira vez demora uns segundos)', 'info');
    script(TESS).then(function () { return window.Tesseract.recognize(file, 'eng', { tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<' }); })
      .then(function (r) {
        var m = lerMRZ(r.data.text || '');
        if (!m) { t('Não encontrei a zona <<< do cartão. Tire a foto ao verso, direita e com boa luz.', 'warn'); return; }
        var n = preenche('pp-nome', m.nome) + preenche('pp-nasc', m.nasc) + preenche('pp-nac', m.nac) + preenche('pp-doc_num', m.num) + preenche('pp-doc_val', m.val);
        t(n + ' campos preenchidos (a amarelo)' + (m.ok ? '' : '. Confirme os números: a leitura não ficou perfeita') + '. Confira e carregue em Guardar.', m.ok ? 'ok' : 'warn');
      }).catch(function (e) { t('Não foi possível ler: ' + (e.message || e), 'warn'); });
  }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-ocrcc]')) { var f = document.getElementById('ocr-f'); if (f) { f.value = ''; f.click(); } } });
  document.addEventListener('change', function (e) { if (e.target.id === 'ocr-f' && e.target.files[0]) ler(e.target.files[0]); });
  window.OCRCC = { lerMRZ: lerMRZ };
})();
