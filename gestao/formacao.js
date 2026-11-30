/* Gestão Instituto 31 · Formação: turmas, cronograma, dossier DGERT e formadores.
   Reaproveita a app de abril (Dropbox/instituto31): mesmos cursos, módulos, formato das sessões
   (turmas.sessoes = { M01: [{data,das,ate,h,formador,modal}] }) e o mesmo gerador de documentos
   (gerar_docs_dossier.py), que aqui corre no próprio browser (Pyodide). */
(function () {
  var G = window.G, sb = G.sb, S = G.S, esc = G.esc, toast = G.toast;
  // Cursos e módulos (da app de abril, Dropbox/instituto31/index.html)
function fd(nome) { return { nome: nome, nif: '', carta: '' }; }
var CFG_CURSO = {
  FC_C:   { label:'FC_C',             total:35,  regra:'Todas as horas presencial ou síncrono. Sem assíncrono.',                                                                      conducao:false, assinc:false },
  FC_D:   { label:'FC_D',             total:35,  regra:'Todas as horas presencial ou síncrono. Sem assíncrono.',                                                                      conducao:false, assinc:false },
  FIA_C:  { label:'FIA_C',            total:126, regra:'M01–M11: presencial ou síncrono (112h). M12: 14h condução individual sempre presencial (1 formando + 1 viatura).',           conducao:true,  assinc:false, hConducao:14 },
  FIA_D:  { label:'FIA_D',            total:126, regra:'M01–M11: presencial ou síncrono (112h). M12: 14h condução individual sempre presencial (1 formando + 1 viatura).',           conducao:true,  assinc:false, hConducao:14 },
  TVDE:   { label:'TVDE Inicial',     total:50,  regra:'M6: 6h condução individual obrigatoriamente presencial. M1–M5: máx. 25h assíncronas + mín. 19h síncronas.',                 conducao:true,  assinc:true,  hConducao:6  },
  TVDE_C: { label:'TVDE Contínuo',    total:8,   regra:'4h síncronas/presenciais + 4h assíncronas. Sem condução individual.',                                                        conducao:false, assinc:true  },
  CMT:    { label:'CMT Inicial',      total:125, regra:'M11: 25h sempre presenciais. Restantes 100h: máx. 50h assíncronas + mín. 50h síncronas/presenciais.',                       conducao:false, assinc:true  },
  CMT_C:  { label:'CMT Contínuo',     total:25,  regra:'10h síncronas/presenciais + 15h assíncronas. Distribuição livre pelos módulos.',                                             conducao:false, assinc:true  },
  TCC:    { label:'TCC Inicial',      total:35,  regra:'Todas as horas presencial ou síncrono. Sem assíncrono.',                                                                      conducao:false, assinc:false },
  TCC_C:  { label:'TCC Complementar', total:20,  regra:'Todas as horas presencial ou síncrono. Sem assíncrono.',                                                                      conducao:false, assinc:false },
};
var MODULOS_CURSO = {
  FC_C: [
    {cod:'M01',n:'Mecânica e Electrónica',h:2,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M02',n:'Condução Defensiva, Económica e Ambiental',h:10,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira'),fd('Telmo Santos')]},
    {cod:'M03',n:'Regulamentação da Actividade',h:7,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M04',n:'Sinistralidade',h:7,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M05',n:'Saúde, Segurança e Higiene no Trabalho',h:2,hA:0,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa')]},
    {cod:'M06',n:'Tecnologias de Informação e Comunicação',h:7,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
  ],
  FC_D: [
    {cod:'M01',n:'Mecânica e Electrónica',h:2,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M02',n:'Condução Defensiva, Económica e Ambiental',h:10,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira'),fd('Telmo Santos')]},
    {cod:'M03',n:'Regulamentação da Actividade',h:7,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M04',n:'Sinistralidade',h:7,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M05',n:'Saúde, Segurança e Higiene no Trabalho',h:2,hA:0,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa')]},
    {cod:'M06',n:'Tecnologias de Informação e Comunicação',h:7,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
  ],
  FIA_C: [
    {cod:'M01',n:'Mecânica e Electrónica',h:7,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M02',n:'Condução Defensiva, Económica e Ambiental',h:21,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira'),fd('Telmo Santos')]},
    {cod:'M03',n:'Regulamentação Laboral',h:7,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M04',n:'Regulamentação da Actividade',h:14,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M05',n:'Sinistralidade',h:7,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M06',n:'Prevenção da Criminalidade no Transporte',h:7,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M07',n:'Saúde, Segurança e Higiene no Trabalho',h:7,hA:0,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa')]},
    {cod:'M08',n:'Situações de Emergência e Primeiros Socorros',h:7,hA:0,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa'),fd('Isabel Santos')]},
    {cod:'M09',n:'Relações Interpessoais e Qualidade do Serviço',h:14,hA:0,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa')]},
    {cod:'M10',n:'Contexto Económico e Organização Empresarial',h:14,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M11',n:'Tecnologias de Informação e Comunicação',h:7,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
  ],
  FIA_D: [
    {cod:'M01',n:'Mecânica e Electrónica',h:7,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M02',n:'Condução Defensiva, Económica e Ambiental',h:21,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira'),fd('Telmo Santos')]},
    {cod:'M03',n:'Regulamentação Laboral',h:7,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M04',n:'Regulamentação da Actividade',h:14,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M05',n:'Sinistralidade',h:7,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M06',n:'Prevenção da Criminalidade no Transporte',h:7,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M07',n:'Saúde, Segurança e Higiene no Trabalho',h:7,hA:0,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa')]},
    {cod:'M08',n:'Situações de Emergência e Primeiros Socorros',h:7,hA:0,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa'),fd('Isabel Santos')]},
    {cod:'M09',n:'Relações Interpessoais e Qualidade do Serviço',h:14,hA:0,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa')]},
    {cod:'M10',n:'Contexto Económico e Organização Empresarial',h:14,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M11',n:'Tecnologias de Informação e Comunicação',h:7,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
  ],
  TVDE: [
    {cod:'M1',n:'Relações Interpessoais',h:10,hA:5,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa')]},
    {cod:'M2',n:'Normas Legais de Condução',h:10,hA:5,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M3',n:'Técnicas de Condução',h:10,hA:5,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M4',n:'Regulamentação da Actividade',h:6,hA:3,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M5',n:'Situações de Emergência e Primeiros Socorros',h:8,hA:4,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa')]},
  ],
  TVDE_C: [
    {cod:'M1',n:'Comunicação e Relações Interpessoais',h:2,hA:2,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa')]},
    {cod:'M2',n:'Normas Legais de Condução',h:1.5,hA:1,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M3',n:'Técnicas de Condução',h:1.5,hA:1,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M4',n:'Regulamentação da Actividade',h:1.5,hA:1,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M5',n:'Situações de Emergência e Primeiros Socorros',h:1.5,hA:1,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa')]},
  ],
  CMT: [
    {cod:'M01',n:'Inglês elementar',h:12,hA:13,f:'António Macedo',
     formadores:[fd('António Macedo')]},
    {cod:'M02',n:'Comunicação e relações interpessoais',h:10,hA:15,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa'),fd('António Macedo')]},
    {cod:'M03',n:'Normas legais de condução',h:3,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M04',n:'Técnicas de condução',h:3,hA:0,f:'Telmo Santos',
     formadores:[fd('Telmo Santos')]},
    {cod:'M05',n:'Regulamentação da atividade',h:3,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M06',n:'Legislação do trabalho',h:2,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M06b',n:'Direitos e obrigações laborais',h:2,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M07',n:'Aspetos práticos do transporte',h:2,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M08',n:'Segurança do motorista',h:3,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M09',n:'Segurança e saúde no transporte em táxi',h:5,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M10',n:'Situações de emergência e primeiros socorros',h:6,hA:0,f:'Isabel Santos',
     formadores:[fd('Isabel Santos'),fd('Flávia Corrêa')]},
    {cod:'M11',n:'Formação prática em contexto de formação',h:25,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira'),fd('Telmo Santos')]},
  ],
  CMT_C: [
    {cod:'M01',n:'Comunicação e relações interpessoais',h:0,hA:5,f:'',
     formadores:[{nome:'',nif:'',carta:''}]},
    {cod:'M02',n:'Normas legais de condução',h:5,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira'),fd('Telmo Santos')]},
    {cod:'M03',n:'Técnicas de condução',h:5,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira'),fd('Telmo Santos')]},
    {cod:'M04',n:'Regulamentação da atividade',h:0,hA:5,f:'',
     formadores:[{nome:'',nif:'',carta:''}]},
    {cod:'M05',n:'Situações de emergência e primeiros socorros',h:0,hA:2.5,f:'',
     formadores:[{nome:'',nif:'',carta:''}]},
    {cod:'M06',n:'Segurança e Saúde no Transporte em Táxi',h:0,hA:1,f:'',
     formadores:[{nome:'',nif:'',carta:''}]},
    {cod:'M07',n:'Segurança do Posto de Trabalho',h:0,hA:1.5,f:'',
     formadores:[{nome:'',nif:'',carta:''}]},
  ],
  TCC: [
    {cod:'M01',n:'Prevenção Rodoviária',h:5,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M02',n:'Legislação Rodoviária',h:4,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M03',n:'Legislação sobre Transporte Colectivo de Crianças',h:4,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M04',n:'Teoria e Prática de Condução',h:5,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M05',n:'Aspectos Psicossociológicos da Função de Motorista',h:6,hA:0,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa')]},
    {cod:'M06',n:'Primeiros Socorros',h:6,hA:0,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa'),fd('Isabel Santos')]},
    {cod:'M07',n:'Relacionamento Interpessoal',h:5,hA:0,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa')]},
  ],
  TCC_C: [
    {cod:'M01',n:'Prevenção Rodoviária',h:2,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M02',n:'Legislação Rodoviária',h:3,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M03',n:'Legislação sobre Transporte Colectivo de Crianças',h:3,hA:0,f:'Rafaela Mendes',
     formadores:[fd('Rafaela Mendes')]},
    {cod:'M04',n:'Teoria e Prática de Condução',h:3,hA:0,f:'Nuno da Cunha Ferreira',
     formadores:[fd('Nuno da Cunha Ferreira')]},
    {cod:'M05',n:'Aspectos Psicossociológicos da Função de Motorista',h:3,hA:0,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa')]},
    {cod:'M06',n:'Primeiros Socorros',h:3,hA:0,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa'),fd('Isabel Santos')]},
    {cod:'M07',n:'Relacionamento Interpessoal',h:3,hA:0,f:'Flávia Corrêa',
     formadores:[fd('Flávia Corrêa')]},
  ],
};
var CURSO_KEY_MAP = [
  ['FIA_C',  ['FIA_C','FIAC','FIA C']],
  ['FIA_D',  ['FIA_D','FIAD','FIA D']],
  ['FC_C',   ['FC_C','FCC','FC C']],
  ['FC_D',   ['FC_D','FCD','FC D']],
  ['TVDE_C', ['TVDE_C','TVDE C','TVDE CONT','TVDE REN','CONTÍNUO TVDE','CONTINUO TVDE']],
  ['TVDE',   ['TVDE']],
  ['CMT_C',  ['CMT_C','CMT C','CMT CONT','CMT REN','CONTÍNUO CMT','CONTINUO CMT','RENOVAÇÃO CMT','RENOVACAO CMT']],
  ['CMT',    ['CMT']],
  ['TCC_C',  ['TCC_C','TCC C','TCC COMP','COMPLEMENTAR TCC']],
  ['TCC',    ['TCC']],
];

  var NOME_CURSO = { FC_C: 'CAM contínua · Mercadorias', FC_D: 'CAM contínua · Passageiros', FIA_C: 'CAM inicial · Mercadorias', FIA_D: 'CAM inicial · Passageiros', TVDE: 'TVDE inicial', TVDE_C: 'TVDE contínua', CMT: 'Táxi inicial', CMT_C: 'Táxi contínua', TCC: 'TCC inicial', TCC_C: 'TCC contínua' };
  var CERT_DE = { FC_C: 'cam', FC_D: 'cam', FIA_C: 'cam', FIA_D: 'cam', TVDE: 'tvde', TVDE_C: 'tvde', CMT: 'cmt', CMT_C: 'cmt', TCC: 'tcc', TCC_C: 'tcc' };
  var ESTADOS_T = [['planeada', 'Planeada'], ['confirmada', 'Confirmada'], ['a_decorrer', 'A decorrer'], ['concluida', 'Concluída'], ['cancelada', 'Cancelada']];
  var ESTADOS_I = [['pre_inscrito', 'Pré-inscrito'], ['inscrito', 'Inscrito'], ['concluiu', 'Concluiu'], ['desistiu', 'Desistiu'], ['transitou', 'Passou para outra turma']];
  var HORARIOS = { 'Pós-Laboral': [['19:00', '23:00']], 'Laboral': [['09:00', '13:00'], ['14:00', '18:00']], 'Manhã': [['09:00', '13:00']], 'Tarde': [['14:00', '18:00']], 'Sábados': [['09:00', '13:00'], ['14:00', '18:00']] };
  var DOCS = [
    ['2', 'MOD 19', 'Ficha de caracterização da formação'], ['2', 'MOD 20', 'Programa de formação'], ['2', 'MOD 26', 'Planos de sessão (um por módulo)'],
    ['3', 'MOD 27', 'Fichas dos formadores e coordenador'], ['3', 'MOD 32', 'Contratos dos formadores'],
    ['4', 'MOD 02', 'Fichas de inscrição dos formandos'], ['4', 'MOD 25', 'Listagem de participantes'], ['4', 'MOD 61', 'Contratos dos formandos + RGPD'],
    ['5', 'MOD 43', 'Equipamento e recursos didáticos'],
    ['6', 'MOD 24', 'Sumários e presenças (uma por módulo)'], ['6', 'MOD 33', 'Justificação de faltas'],
    ['7', 'MOD 29', 'Ficha de ocorrências'], ['7', 'MOD 35', 'Registo de entrega de certificados'], ['7', 'MOD 38', 'Ata de reunião'],
    ['8', 'MOD 28', 'Capa do dossier'], ['8', 'MOD 59', 'Manual de formação'],
    ['9', 'MOD 22', 'Avaliação pelos formandos'], ['9', 'MOD 23', 'Avaliação pelo formador'], ['9', 'MOD 44', 'Avaliação pelo coordenador'],
    ['10', 'MOD 51', 'Avaliação final dos formandos'], ['10', 'MOD 45', 'Avaliação por módulo / testes'],
    ['11', 'MOD 34', 'Relatório final da ação'], ['12', 'CERT', 'Certificados (um por formando)']
  ];

  function ck(t) {
    var c = String((t && t.curso) || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    if (CFG_CURSO[c]) return c;
    for (var i = 0; i < CURSO_KEY_MAP.length; i++) { var k = CURSO_KEY_MAP[i]; if (k[1].some(function (p) { return c.indexOf(p.normalize('NFD').replace(/[̀-ͯ]/g, '')) >= 0; })) return k[0]; }
    return 'FC_C';
  }
  function dt(x) { return x ? String(x).slice(0, 10).split('-').reverse().join('/') : '—'; }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dia(s) { return new Date(s + 'T12:00:00'); }
  function horas(das, ate) { if (!das || !ate) return 0; var a = das.split(':'), b = ate.split(':'); return Math.max(0, Math.round(((+b[0] * 60 + +b[1]) - (+a[0] * 60 + +a[1])) / 30) / 2); }
  function sel(id, ops, v, attrs) { return '<select id="' + id + '"' + (attrs || '') + '>' + ops.map(function (o) { var k = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(k) + '"' + (String(v == null ? '' : v) === String(k) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>'; }
  function inp(id, lab, v, tipo, extra) { return '<div class="fg"' + (extra || '') + '><label>' + lab + '</label><input id="' + id + '" type="' + (tipo || 'text') + '" value="' + esc(v == null ? '' : v) + '"></div>'; }
  function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }
  function baixar(bytes, nome, tipo) { var b = bytes instanceof Blob ? bytes : new Blob([bytes], { type: tipo || 'application/octet-stream' }); var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 3000); }
  function seguro(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '_').slice(0, 50); }

  // ───────── feriados e prazo IMT (5 dias úteis completos entre a comunicação e o início)
  var FER = null;
  function carregarFeriados() { if (FER) return Promise.resolve(FER); return sb.from('feriados').select('data').then(function (r) { FER = {}; (r.data || []).forEach(function (x) { FER[x.data] = 1; }); return FER; }); }
  function util(d) { var w = d.getDay(); return w !== 0 && w !== 6 && !(FER && FER[iso(d)]); }
  function prazoIMT(ini) {
    if (!ini) return null; var d = dia(ini), n = 0;
    while (n < 5) { d.setDate(d.getDate() - 1); if (util(d)) n++; }
    do { d.setDate(d.getDate() - 1); } while (!util(d));
    return iso(d);
  }

  // ───────── dados
  var F = { turmas: null, form: null, t: null, insc: null, tab: 'resumo', busca: null, q: '' };
  function carregarTurmas() { return sb.from('turmas').select('*').order('ini', { ascending: false, nullsFirst: true }).then(function (r) { F.turmas = r.data || []; return sb.from('inscricoes').select('turma_id,estado'); }).then(function (r) { var c = {}; (r.data || []).forEach(function (i) { if (i.estado !== 'desistiu' && i.estado !== 'transitou') c[i.turma_id] = (c[i.turma_id] || 0) + 1; }); F.turmas.forEach(function (t) { t._n = c[t.id] || 0; }); G.render(); }); }
  function carregarFormadores() { return sb.from('formadores').select('*').order('nome').then(function (r) { F.form = r.data || []; return F.form; }); }
  function carregarInsc(tid) { return sb.from('inscricoes').select('*, pessoas(id,pid,nome,nif,nasc,nac,nat,doc_num,doc_val,morada,cp,loc,tel,email,opt_out)').eq('turma_id', tid).order('created_at').then(function (r) { F.insc = (r.data || []).sort(function (a, b) { return String((a.pessoas || {}).nome).localeCompare(String((b.pessoas || {}).nome), 'pt'); }); G.render(); }); }
  function abrir(id) { F.t = (F.turmas || []).find(function (t) { return t.id === id; }) || null; F.insc = null; F.busca = null; F.tab = F.tab || 'resumo'; if (F.t) { F.t.sessoes = normSess(F.t.sessoes); carregarInsc(id); } G.render(); }
  function normSess(s) { return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; }

  // ───────── página Turmas
  function pag() {
    if (!F.form) { carregarFormadores().then(G.render); }
    if (!FER) carregarFeriados().then(G.render);
    if (F.t) return pagTurma();
    var h = '<div class="ph"><div><h1>Turmas & <em>cursos</em></h1><p>Crie a turma, inscreva os formandos e faça o cronograma. O dossier DGERT sai daqui já preenchido.</p></div><div class="ph-acts"><button class="btn btn-gold btn-sm" data-knova="1">+ Nova turma</button></div></div>';
    if (!F.turmas) { carregarTurmas(); return h + '<p class="muted">A carregar…</p>'; }
    if (!F.turmas.length) return h + '<div class="card"><p class="muted">Ainda não há turmas. Comece por «+ Nova turma».</p></div>';
    var hoje = S.hoje;
    var grupos = [['Em curso e próximas', F.turmas.filter(function (t) { return t.estado !== 'concluida' && t.estado !== 'cancelada' && (!t.fim || t.fim >= hoje); })], ['Concluídas e antigas', F.turmas.filter(function (t) { return !(t.estado !== 'concluida' && t.estado !== 'cancelada' && (!t.fim || t.fim >= hoje)); })]];
    grupos.forEach(function (g) {
      if (!g[1].length) return;
      h += '<div class="dia-h">' + g[0] + '</div><div class="card" style="padding:0">' + g[1].map(function (t) {
        var k = ck(t), pr = t.prazo_comunicacao_imt || prazoIMT(t.ini), aviso = '';
        if (t.estado !== 'cancelada' && t.ini && t.ini >= hoje && !t.data_comunicacao_imt) aviso = pr && pr < hoje ? '<span class="chip cr">IMT fora de prazo</span>' : '<span class="chip co">Comunicar ao IMT até ' + dt(pr) + '</span>';
        return '<div class="slot" style="cursor:pointer" data-kabrir="' + t.id + '"><div class="slot-bar" style="background:' + (t.estado === 'cancelada' ? 'var(--border)' : t.estado === 'concluida' ? 'var(--sage)' : 'var(--gold)') + ';align-self:stretch"></div><div><div class="slot-h" style="font-size:13px">' + dt(t.ini) + '</div></div><div class="slot-body"><div class="slot-title">' + esc(t.nome || NOME_CURSO[k]) + ' ' + aviso + '</div><div class="slot-sub">' + [NOME_CURSO[k], t.horario, t.modalidade, (t._n || 0) + '/' + (t.n_vagas || 20) + ' formandos', t.fim ? 'até ' + dt(t.fim) : ''].filter(Boolean).map(esc).join(' · ') + '</div></div><div class="slot-acts"><button class="btn btn-out btn-xs" data-kabrir="' + t.id + '">Abrir</button></div></div>';
      }).join('') + '</div>';
    });
    return h;
  }
  function novaTurma() {
    var ops = Object.keys(CFG_CURSO).map(function (k) { return [k, NOME_CURSO[k] + ' (' + CFG_CURSO[k].total + ' h)']; });
    G.modal('<div class="md-hd"><div><h2>Nova turma</h2><p>Depois de criar, acrescente os formandos e o cronograma.</p></div><button class="md-x" data-fechar>✕</button></div><div class="md-body"><div class="fgrid"><div class="fg full"><label>Curso</label>' + sel('kn-curso', ops, 'TVDE') + '</div>' + inp('kn-ini', 'Data de início', '', 'date') + '<div class="fg"><label>Horário</label>' + sel('kn-hor', Object.keys(HORARIOS), 'Pós-Laboral') + '</div><div class="fg"><label>Modalidade</label>' + sel('kn-mod', ['Presencial', 'MS Teams', 'B-learning'], 'Presencial') + '</div>' + inp('kn-vagas', 'Vagas', 20, 'number') + '</div></div><div class="md-foot"><button class="btn btn-out" data-fechar>Voltar</button><button class="btn btn-gold" data-kcriar="1">Criar turma</button></div>');
  }
  function criarTurma(btn) {
    var k = val('kn-curso'), ini = val('kn-ini'); if (!ini) { toast('Escolha a data de início.', 'warn'); return; }
    var d = dia(ini);
    var mesmo = (F.turmas || []).filter(function (t) { return ck(t) === k && t.ini && t.ini.slice(0, 4) === ini.slice(0, 4); }).length + 1;
    var nome = k + '_' + ('0' + mesmo).slice(-2) + String(d.getFullYear()).slice(-2);
    btn.disabled = true;
    carregarFeriados().then(function () {
      return sb.from('turmas').insert({ nome: nome, curso: k, ini: ini, ini_prevista_original: ini, horario: val('kn-hor'), modalidade: val('kn-mod'), local: val('kn-mod') === 'MS Teams' ? 'MS Teams' : 'Instituto 31 — Guimarães', n_vagas: +val('kn-vagas') || 20, estado: 'planeada', coord: 'Flávia Corrêa', acao: ('0' + mesmo).slice(-2) + '/' + d.getFullYear(), prox_cert: 1, sessoes: {}, prazo_comunicacao_imt: prazoIMT(ini) }).select('*').single();
    }).then(function (r) {
      if (r.error) { btn.disabled = false; toast('Não foi possível criar: ' + r.error.message, 'warn'); return; }
      G.fecharModal(); F.turmas = null; F.tab = 'cronograma'; F.t = r.data; F.t.sessoes = {}; F.insc = []; toast('Turma ' + nome + ' criada. Agora o cronograma.'); G.render(); carregarTurmas();
    });
  }

  // ───────── uma turma
  function pagTurma() {
    var t = F.t, k = ck(t), cfg = CFG_CURSO[k];
    var h = '<div class="ph"><div><p style="margin:0 0 4px"><button class="link" data-kvoltar="1">← Todas as turmas</button></p><h1>' + esc(t.nome) + '</h1><p>' + esc(NOME_CURSO[k]) + ' · ' + cfg.total + ' h · ' + dt(t.ini) + (t.fim ? ' a ' + dt(t.fim) : '') + ' · ' + esc(t.horario || '') + ' · ' + esc(t.modalidade || '') + '</p></div></div>';
    var tabs = [['resumo', 'Resumo'], ['formandos', 'Formandos' + (F.insc ? ' (' + F.insc.filter(ativo).length + ')' : '')], ['cronograma', 'Cronograma'], ['dossier', 'Dossier DGERT']];
    h += '<div class="perfil-tabs">' + tabs.map(function (x) { return '<div class="ptab' + (F.tab === x[0] ? ' on' : '') + '" data-ktab="' + x[0] + '">' + x[1] + '</div>'; }).join('') + '</div>';
    h += F.tab === 'formandos' ? tabFormandos() : F.tab === 'cronograma' ? tabCrono() : F.tab === 'dossier' ? tabDossier() : tabResumo();
    return h;
  }
  function ativo(i) { return i.estado !== 'desistiu' && i.estado !== 'transitou'; }
  function tabResumo() {
    var t = F.t, form = F.form || [], pr = prazoIMT(t.ini), hoje = S.hoje;
    var h = '';
    if (t.ini && t.estado !== 'cancelada') {
      if (t.data_comunicacao_imt) h += '<div class="alert as">Comunicada ao IMT a ' + dt(t.data_comunicacao_imt) + '.</div>';
      else if (pr && pr < hoje && t.ini >= hoje) h += '<div class="alert ar">O prazo para comunicar ao IMT era ' + dt(pr) + '. Com a data de início atual já não cumpre os 5 dias úteis: mude a data de início ou confirme com o IMT.</div>';
      else if (t.ini >= hoje) h += '<div class="alert aw">Comunicar a ação ao IMT até <b>' + dt(pr) + '</b> (5 dias úteis antes do início, sem contar o dia da comunicação nem o do início).</div>';
    }
    h += '<div class="card"><div class="fgrid">' + inp('kt-nome', 'Nome da turma', t.nome) + inp('kt-acao', 'N.º da ação', t.acao) + inp('kt-ini', 'Início', t.ini, 'date') + inp('kt-fim', 'Fim', t.fim, 'date');
    h += '<div class="fg"><label>Horário</label>' + sel('kt-hor', Object.keys(HORARIOS), t.horario) + '</div><div class="fg"><label>Modalidade</label>' + sel('kt-mod', ['Presencial', 'MS Teams', 'B-learning'], t.modalidade) + '</div>' + inp('kt-local', 'Local', t.local) + inp('kt-vagas', 'Vagas', t.n_vagas || 20, 'number');
    h += '<div class="fg"><label>Coordenador(a)</label>' + sel('kt-coord', [''].concat(form.map(function (f) { return f.nome; })), t.coord) + '</div><div class="fg"><label>Estado</label>' + sel('kt-est', ESTADOS_T, t.estado || 'planeada') + '</div>' + inp('kt-imt', 'Comunicada ao IMT em', t.data_comunicacao_imt, 'date') + inp('kt-cert', 'Próximo n.º de certificado', t.prox_cert || 1, 'number');
    h += '<div class="fg full"><label>Formadores da turma</label><div style="display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13px">' + (form.length ? form.filter(function (f) { return f.ativo !== false; }).map(function (f) { return '<label style="text-transform:none;letter-spacing:0;display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:400;color:var(--ink);margin:0"><input type="checkbox" class="kt-fid" value="' + f.id + '"' + ((t.formadores_ids || []).indexOf(f.id) >= 0 ? ' checked' : '') + '> ' + esc(f.nome) + '</label>'; }).join('') : '<span class="muted">Sem formadores. Acrescente-os em Formadores.</span>') + '</div></div>';
    h += '<div class="fg full"><label>Notas</label><textarea id="kt-obs" rows="2" style="width:100%;background:var(--bg);border:1px solid var(--border);border-radius:var(--r2);padding:8px 11px;font:inherit">' + esc(t.obs || '') + '</textarea></div></div>';
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn btn-gold btn-sm" data-kguardar="1">Guardar</button>' + (t.ini && t.ini > S.hoje ? '<button class="btn btn-out btn-sm" data-kemail="inicio">Email aos formandos: datas e horário</button>' : '') + '<button class="btn btn-out btn-sm" data-kemail="livre">Email à turma</button><button class="btn btn-out btn-sm" data-kconcluir="1">Concluir turma e registar certificados</button><button class="btn btn-rose btn-sm" data-kapagar="1" style="margin-left:auto">Apagar turma</button></div></div>';
    return h;
  }
  function guardarTurma(btn) {
    var t = F.t, d = { nome: val('kt-nome'), acao: val('kt-acao') || null, ini: val('kt-ini') || null, fim: val('kt-fim') || null, horario: val('kt-hor'), modalidade: val('kt-mod'), local: val('kt-local') || null, n_vagas: +val('kt-vagas') || 20, coord: val('kt-coord') || null, estado: val('kt-est'), data_comunicacao_imt: val('kt-imt') || null, prox_cert: +val('kt-cert') || 1, obs: val('kt-obs') || null };
    d.formadores_ids = Array.prototype.map.call(document.querySelectorAll('.kt-fid:checked'), function (e) { return e.value; });
    if (d.ini) d.prazo_comunicacao_imt = prazoIMT(d.ini);
    if (t.ini && d.ini && d.ini !== t.ini) d.obs = (d.obs ? d.obs + '\n' : '') + 'Data de início alterada de ' + dt(t.ini) + ' para ' + dt(d.ini) + ' em ' + dt(S.hoje) + '.';
    if (btn) btn.disabled = true;
    return sb.from('turmas').update(d).eq('id', t.id).select('*').single().then(function (r) {
      if (btn) btn.disabled = false;
      if (r.error) { toast('Não foi possível guardar: ' + r.error.message, 'warn'); return; }
      r.data.sessoes = normSess(r.data.sessoes); F.t = r.data; F.turmas = null; carregarTurmas(); toast('Turma guardada.'); G.render();
    });
  }

  // ───────── formandos
  function tabFormandos() {
    if (!F.insc) return '<p class="muted">A carregar…</p>';
    var t = F.t, h = '<div class="card" style="margin-bottom:14px"><label class="muted">Inscrever: procure por nome, NIF ou telemóvel</label><div style="display:flex;gap:8px;margin-top:6px"><input id="kf-q" style="flex:1;background:var(--bg);border:1px solid var(--border);border-radius:var(--r2);padding:8px 11px" value="' + esc(F.q) + '" placeholder="ex.: Maria Silva ou 123456789"><button class="btn btn-out btn-sm" data-kfbusca="1">Procurar</button><button class="btn btn-out btn-sm" data-kfpre="1">Das pré-inscrições</button></div>';
    if (F.busca) h += '<div style="margin-top:8px">' + (F.busca.length ? F.busca.map(function (p) { var ja = F.insc.some(function (i) { return i.pessoa_id === p.id; }); return '<button class="btn btn-out btn-xs" style="margin:2px"' + (ja ? ' disabled' : ' data-kfadd="' + p.id + '"') + '>' + (ja ? '✓ ' : '+ ') + esc(p.nome) + (p.nif ? ' · ' + esc(p.nif) : '') + (p.tel ? ' · ' + esc(p.tel) : '') + '</button>'; }).join('') : '<span class="muted">Ninguém encontrado. Crie a ficha em Pessoas ou pelo formulário do site.</span>') + '</div>';
    h += '</div>';
    if (!F.insc.length) return h + '<div class="card"><p class="muted">Ainda sem formandos nesta turma.</p></div>';
    var falta = function (p) { return ['nif', 'nasc', 'doc_num', 'morada', 'cp', 'email'].filter(function (c) { return !p[c]; }); };
    h += '<div class="card" style="padding:0"><div class="tw"><table><thead><tr><th>Formando</th><th>Estado</th><th>Pago</th><th>Ficha</th><th>N.º cert.</th><th></th></tr></thead><tbody>' + F.insc.map(function (i) {
      var p = i.pessoas || {}, fl = falta(p);
      return '<tr><td><b>' + esc(p.nome || '—') + '</b><div class="muted">' + [p.nif ? 'NIF ' + p.nif : '', p.tel].filter(Boolean).map(esc).join(' · ') + (fl.length ? ' · <span style="color:var(--rose)">faltam dados: ' + fl.join(', ').replace('doc_num', 'CC').replace('nasc', 'nascimento') + '</span>' : '') + '</div></td><td>' + sel('ki-est-' + i.id, ESTADOS_I, i.estado || 'inscrito', ' data-kiest="' + i.id + '" style="font-size:12px;padding:3px 6px"') + '</td><td><input data-kipago="' + i.id + '" type="number" step="0.01" value="' + esc(i.valor_pago == null ? '' : i.valor_pago) + '" style="width:80px;font-size:12px;padding:3px 6px" placeholder="€"></td><td><input type="checkbox" data-kificha="' + i.id + '"' + (i.ficha_assinada ? ' checked' : '') + '></td><td><input data-kicert="' + i.id + '" value="' + esc(i.certificado_num || '') + '" style="width:70px;font-size:12px;padding:3px 6px"></td><td style="white-space:nowrap"><button class="btn btn-out btn-xs" data-kficha="' + p.id + '">Ficha</button> <button class="btn btn-out btn-xs" data-kitira="' + i.id + '" title="Retirar da turma">✕</button></td></tr>';
    }).join('') + '</tbody></table></div></div><p class="muted" style="margin-top:8px">As alterações na tabela gravam logo. Dados em falta ficam em branco nos documentos: complete-os na ficha.</p>';
    void t; return h;
  }
  function buscarPessoas() {
    var q = (val('kf-q') || '').replace(/[%_,()]/g, ''); F.q = q; if (q.length < 3) { toast('Escreva pelo menos 3 letras.', 'warn'); return; }
    var b = sb.from('pessoas').select('id,nome,nif,tel').limit(12);
    if (/^[\d\s+]{6,}$/.test(q)) { var n = q.replace(/\D/g, '').replace(/^351/, ''); b = b.or('nif.eq.' + n + ',tel.ilike.%' + n + '%'); } else b = b.ilike('nome', '%' + q + '%').order('nome');
    b.then(function (r) { F.busca = r.data || []; G.render(); });
  }
  function daPreinscricao() {
    var k = ck(F.t), palavras = { FC_C: 'CAM', FC_D: 'CAM', FIA_C: 'CAM', FIA_D: 'CAM', TVDE: 'TVDE', TVDE_C: 'TVDE', CMT: 'T', CMT_C: 'T', TCC: 'TCC', TCC_C: 'TCC' }[k];
    sb.from('pedidos_site').select('nome,telemovel,email,curso,estado').in('estado', ['novo', 'contactado']).limit(200).then(function (r) {
      var L = (r.data || []).filter(function (x) { return String(x.curso || '').toUpperCase().indexOf(palavras === 'T' ? 'TÁXI' : palavras) >= 0 || (palavras === 'T' && /TAXI|CMT/i.test(x.curso || '')); });
      if (!L.length) { F.busca = []; toast('Sem pré-inscrições por tratar para este curso.', 'info'); G.render(); return; }
      var tels = L.map(function (x) { return String(x.telemovel || '').replace(/\D/g, '').replace(/^351/, ''); }).filter(Boolean);
      sb.from('pessoas').select('id,nome,nif,tel').in('tel', tels).limit(50).then(function (x) { F.busca = x.data || []; if (!F.busca.length) toast('As pré-inscrições ainda não têm ficha: abra-as em Pré-inscrições.', 'info'); G.render(); });
    });
  }
  function inscrever(pid, btn) {
    btn.disabled = true;
    sb.from('inscricoes').insert({ turma_id: F.t.id, pessoa_id: pid, estado: 'inscrito', origem: 'gestao' }).then(function (r) { if (r.error) { btn.disabled = false; toast('Não foi possível: ' + r.error.message, 'warn'); return; } toast('Inscrito.'); carregarInsc(F.t.id); F.turmas = null; });
  }
  function mudaInsc(id, campo, v) { var d = {}; d[campo] = v; sb.from('inscricoes').update(d).eq('id', id).then(function (r) { if (r.error) toast('Não foi possível: ' + r.error.message, 'warn'); else { var i = F.insc.find(function (x) { return x.id === id; }); if (i) i[campo] = v; toast('Guardado.'); } }); }

  // ───────── cronograma
  function tabCrono() {
    var t = F.t, k = ck(t), cfg = CFG_CURSO[k], mods = MODULOS_CURSO[k] || [], ss = t.sessoes, form = (F.form || []).map(function (f) { return f.nome; });
    mods.forEach(function (m) { m.f && form.indexOf(m.f) < 0 && form.push(m.f); });
    var tot = 0; mods.forEach(function (m) { (ss[m.cod] || []).forEach(function (s) { tot += +s.h || 0; }); });
    var h = '<div class="alert at"><div><b>' + esc(NOME_CURSO[k]) + ' · ' + cfg.total + ' h</b> · ' + esc(cfg.regra) + '</div></div>';
    h += '<div class="card" style="margin-bottom:14px"><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end"><div class="fg"><label>Preencher automaticamente a partir de</label><input id="kc-ini" type="date" value="' + esc(t.ini || '') + '"></div><div class="fg"><label>Horário</label>' + sel('kc-hor', Object.keys(HORARIOS), t.horario || 'Pós-Laboral') + '</div><div class="fg"><label>Dias</label>' + sel('kc-dias', [['12345', 'Segunda a sexta'], ['1234', 'Segunda a quinta'], ['135', 'Seg., qua. e sex.'], ['24', 'Ter. e qui.'], ['6', 'Sábados']], t.horario === 'Sábados' ? '6' : '12345') + '</div><button class="btn btn-gold btn-sm" data-kcauto="1">Gerar sessões</button><button class="btn btn-out btn-sm" data-kcxls="1">Descarregar Excel</button><button class="btn btn-out btn-sm" data-kcgcal="1">Pôr na agenda Google</button></div><p class="muted" style="margin:8px 0 0">Gera as sessões módulo a módulo, saltando fins de semana e feriados, com o formador habitual de cada módulo. Depois ajuste à mão o que for preciso. Substitui as sessões que já existem.</p></div>';
    h += '<p style="margin:0 0 10px"><b>' + tot + ' h</b> marcadas de ' + cfg.total + ' h' + (tot >= cfg.total ? ' <span class="chip cg">completo</span>' : ' <span class="chip co">faltam ' + (cfg.total - tot) + ' h</span>') + '</p>';
    h += mods.map(function (m) {
      var L = ss[m.cod] || [], hu = L.reduce(function (a, s) { return a + (+s.h || 0); }, 0), need = m.h || 0;
      return '<div class="card" style="margin-bottom:10px;padding:12px 14px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><div><b>' + esc(m.cod) + ' · ' + esc(m.n) + '</b> <span class="muted">' + need + ' h' + (m.hA ? ' (das quais ' + m.hA + ' h assíncronas)' : '') + '</span></div><span class="chip ' + (hu >= need ? 'cg' : 'co') + '">' + hu + '/' + need + ' h</span></div>' +
        (L.length ? '<div class="tw" style="margin-top:8px"><table><tbody>' + L.map(function (s, i) {
          var id = m.cod + '|' + i;
          return '<tr><td style="padding:4px"><input type="date" data-kcs="' + id + '|data" value="' + esc(s.data || '') + '" style="font-size:12px"></td><td style="padding:4px"><input type="time" data-kcs="' + id + '|das" value="' + esc(s.das || '') + '" style="font-size:12px"></td><td style="padding:4px"><input type="time" data-kcs="' + id + '|ate" value="' + esc(s.ate || '') + '" style="font-size:12px"></td><td style="padding:4px"><input type="number" step="0.5" data-kcs="' + id + '|h" value="' + esc(s.h || '') + '" style="width:60px;font-size:12px"> h</td><td style="padding:4px">' + sel('kcs-f-' + id, [''].concat(form), s.formador, ' data-kcs="' + id + '|formador" style="font-size:12px"') + '</td><td style="padding:4px">' + sel('kcs-m-' + id, ['Presencial', 'Síncrona', 'Assíncrona'], s.modal || 'Presencial', ' data-kcs="' + id + '|modal" style="font-size:12px"') + '</td><td style="padding:4px"><button class="btn btn-out btn-xs" data-kcdel="' + id + '">✕</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '') + '<button class="link" style="margin-top:6px" data-kcadd="' + m.cod + '">+ sessão</button></div>';
    }).join('');
    return h;
  }
  var tGuardar = null;
  function guardarSessoes(imediato) {
    clearTimeout(tGuardar);
    var fazer = function () {
      var t = F.t, ss = t.sessoes, datas = [];
      Object.keys(ss).forEach(function (k) { (ss[k] || []).forEach(function (s) { if (s.data) datas.push(s.data); }); });
      datas.sort(); var d = { sessoes: ss };
      if (datas.length) { d.ini = datas[0]; d.fim = datas[datas.length - 1]; d.prazo_comunicacao_imt = prazoIMT(d.ini); }
      sb.from('turmas').update(d).eq('id', t.id).then(function (r) { if (r.error) toast('Não foi possível guardar o cronograma: ' + r.error.message, 'warn'); else { if (d.ini) { t.ini = d.ini; t.fim = d.fim; t.prazo_comunicacao_imt = d.prazo_comunicacao_imt; } F.turmas = null; } });
    };
    if (imediato) fazer(); else tGuardar = setTimeout(fazer, 900);
  }
  function autoCrono() {
    var t = F.t, k = ck(t), mods = MODULOS_CURSO[k] || [], ini = val('kc-ini'), blocos = HORARIOS[val('kc-hor')] || HORARIOS['Pós-Laboral'], dias = val('kc-dias').split('').map(Number);
    if (!ini) { toast('Escolha a data de início.', 'warn'); return; }
    var temAlgo = Object.keys(t.sessoes).some(function (x) { return (t.sessoes[x] || []).length; });
    if (temAlgo && !confirm('Isto substitui as sessões que já estão no cronograma. Continuar?')) return;
    carregarFeriados().then(function () {
      var d = dia(ini), ss = {}, bi = 0, livreNoBloco = 0, cur = null;
      var okDia = function (x) { return dias.indexOf(x.getDay()) >= 0 && !FER[iso(x)]; };
      while (!okDia(d)) d.setDate(d.getDate() + 1);
      var proxBloco = function () { bi++; if (bi >= blocos.length) { bi = 0; do { d.setDate(d.getDate() + 1); } while (!okDia(d)); } };
      var hBloco = function () { return horas(blocos[bi][0], blocos[bi][1]); };
      livreNoBloco = hBloco(); cur = blocos[bi][0];
      var mais = function (hhmm, hh) { var p = hhmm.split(':'), m = +p[0] * 60 + +p[1] + Math.round(hh * 60); return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); };
      mods.forEach(function (m) {
        var falta = (+m.h || 0) - (+m.hA || 0); ss[m.cod] = [];
        while (falta > 0) {
          if (livreNoBloco <= 0) { proxBloco(); livreNoBloco = hBloco(); cur = blocos[bi][0]; }
          var hh = Math.min(falta, livreNoBloco), fim = mais(cur, hh);
          ss[m.cod].push({ data: iso(d), das: cur, ate: fim, h: hh, formador: m.f || '', modal: t.modalidade === 'MS Teams' ? 'Síncrona' : 'Presencial' });
          falta -= hh; livreNoBloco -= hh; cur = fim;
        }
        if (m.hA) ss[m.cod].push({ data: iso(d), das: '', ate: '', h: m.hA, formador: m.f || '', modal: 'Assíncrona' });
      });
      t.sessoes = ss; guardarSessoes(true); toast('Cronograma gerado. Confira e ajuste o que for preciso.'); G.render();
    });
  }
  function cronoPayload() {
    var t = F.t, k = ck(t), cfg = CFG_CURSO[k], mods = MODULOS_CURSO[k] || [], nif = {};
    (F.form || []).forEach(function (f) { nif[f.nome] = f.nif || ''; });
    return { curso: t.nome, label: cfg.label, coord: t.coord || '', acao: t.acao || '', n_form: (F.insc || []).filter(ativo).length, total_h: cfg.total, regra: cfg.regra, h_conducao: cfg.hConducao || 14,
      modulos: mods.map(function (m) { return { cod: m.cod, nome: m.n, h_sinc: m.h, h_assinc: m.hA || 0, sessoes: (t.sessoes[m.cod] || []).map(function (s) { return { data: s.data || '', das: s.das || '', ate: s.ate || '', formador: s.formador || '', nif: nif[s.formador] || '', modal: s.modal || 'Presencial', h: +s.h || 0 }; }), formadores: (m.formadores || []).map(function (f) { return { nome: f.nome, nif: nif[f.nome] || '', carta: '' }; }) }; }), conducao: [] };
  }

  function paraAgenda(btn) {
    btn.disabled = true; var txt = btn.textContent; btn.textContent = 'A enviar…';
    clearTimeout(tGuardar);
    sb.from('turmas').update({ sessoes: F.t.sessoes }).eq('id', F.t.id).then(function () { return sb.auth.getSession(); })
      .then(function (r) { return fetch(G.FN + '/turma-agenda', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + r.data.session.access_token }, body: JSON.stringify({ turma_id: F.t.id }) }); })
      .then(function (x) { return x.json(); }).then(function (j) { btn.disabled = false; btn.textContent = txt; if (!j.ok) { toast(j.erro || 'Não foi possível.', 'warn'); return; } toast(j.criados + ' sessões na agenda Google «Formação»' + (j.apagados ? ' (substituídas ' + j.apagados + ' antigas)' : '') + '.'); })
      .catch(function () { btn.disabled = false; btn.textContent = txt; toast('Sem ligação.', 'warn'); });
  }

  // ───────── dossier (Pyodide + gerador da app de abril)
  var PYO = 'https://cdn.jsdelivr.net/pyodide/v0.27.2/full/';
  var WHEELS = ['python_docx-1.2.0-py3-none-any.whl', 'openpyxl-3.1.5-py2.py3-none-any.whl', 'et_xmlfile-2.0.0-py3-none-any.whl'];
  var PYF = ['gerar_crono_turma.py', 'dossier_web.py']; // o gerador (com dados dos modelos originais) fica na pasta privada
  var pyP = null, estadoPy = '';
  function script(src) { return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { ko(new Error('não foi possível carregar ' + src)); }; document.head.appendChild(s); }); }
  function py() {
    if (pyP) return pyP;
    estadoPy = 'A preparar o gerador (só na primeira vez, cerca de 20 segundos)…'; G.render();
    pyP = (window.loadPyodide ? Promise.resolve() : script((window.PYO_URL || PYO) + 'pyodide.js')).then(function () { return window.loadPyodide({ indexURL: window.PYO_URL || PYO }); }).then(function (pyo) {
      return pyo.loadPackage(['lxml', 'typing-extensions']).then(function () {
        return Promise.all(WHEELS.map(function (w) { return fetch('py/' + w).then(function (r) { if (!r.ok) throw new Error('falta ' + w); return r.arrayBuffer(); }).then(function (b) { pyo.unpackArchive(b, 'zip', { extractDir: '/lib/python3.12/site-packages' }); }); }));
      }).then(function () {
        return Promise.all(PYF.map(function (f) { return fetch('py/' + f + '?v=' + (window.GVER || '1')).then(function (r) { if (!r.ok) throw new Error('falta ' + f); return r.text(); }).then(function (s) { pyo.FS.writeFile('/home/pyodide/' + f, s); }); }));
      }).then(function () {
        return sb.storage.from('dossier').download('gerar_docs_dossier.py').then(function (r) { if (r.error || !r.data) throw new Error('falta o gerador na pasta privada. Carregue os modelos em Dossier DGERT › Modelos.'); return r.data.text(); }).then(function (s) { pyo.FS.writeFile('/home/pyodide/gerar_docs_dossier.py', s); });
      }).then(function () {
        try { pyo.FS.mkdir('/dossier'); } catch (e) { /* já existe */ }
        pyo.runPython('import sys\nif "/home/pyodide" not in sys.path: sys.path.insert(0, "/home/pyodide")\nimport dossier_web');
        estadoPy = ''; return pyo;
      });
    }).catch(function (e) { pyP = null; estadoPy = ''; throw e; });
    return pyP;
  }
  var MODELOS_OK = {};
  function modelo(pyo, nome) {
    if (MODELOS_OK[nome]) return Promise.resolve();
    return sb.storage.from('dossier').download(nome).then(function (r) {
      if (r.error || !r.data) throw new Error('modelos em falta (' + nome + '). Carregue-os em Dossier DGERT › Modelos.');
      return r.data.arrayBuffer();
    }).then(function (b) { pyo.FS.writeFile('/dossier/' + nome, new Uint8Array(b)); MODELOS_OK[nome] = 1; });
  }
  function payloadDoc() {
    var t = F.t, k = ck(t), cfg = CFG_CURSO[k], mods = MODULOS_CURSO[k] || [], fl = F.form || [];
    var nomes = {}; (t.formadores_ids || []).forEach(function (id) { var f = fl.find(function (x) { return x.id === id; }); if (f) nomes[f.nome] = 1; });
    Object.keys(t.sessoes).forEach(function (c) { (t.sessoes[c] || []).forEach(function (s) { if (s.formador) nomes[s.formador] = 1; }); });
    var formadores = Object.keys(nomes).map(function (n) { var f = fl.find(function (x) { return x.nome === n; }) || {}; return { nome: n, nif: f.nif || '', cc: f.cc || '', validade_cc: f.cc_val ? dt(f.cc_val) : '', carta: f.carta || '', hab: f.hab || '', ccp: f.ccp || '', email: f.email || '', tel: f.tel || '', morada: f.morada || '', cp: f.cp || '', loc: f.loc || '', valor_h: f.valor_h || 0, irs: f.irs || 0, iban: f.iban || '', banco: f.banco || '', tipo: f.tipo || 'externo' }; });
    var sm = {}; mods.forEach(function (m) { var L = t.sessoes[m.cod] || []; if (L.length) sm[m.cod] = { formador: L[0].formador || '', nome_modulo: m.n, sessoes: L.map(function (s) { return { data: s.data || '', das: s.das || '', ate: s.ate || '', h: +s.h || 0, formador: s.formador || '', modal: s.modal || 'Síncrona' }; }) }; });
    var insc = (F.insc || []).filter(ativo);
    return { turma: { nome: t.nome, ck: k, curso: ({ TVDE: 'TVDE_I', CMT: 'CMT_I', TCC: 'TCC_I' })[k] || k, ini: t.ini, fim: t.fim, mod: t.modalidade === 'MS Teams' ? 'teams' : 'presencial', horario: t.horario || 'Pós-Laboral', n: insc.length, n_vagas: t.n_vagas || 20, coord: t.coord || '', modalidade: t.modalidade || 'Presencial', local: t.local || 'Instituto 31 — Guimarães' },
      coordenador: t.coord || '', formandos: insc.map(function (i) { var p = i.pessoas || {}; return { pid: p.pid || '', nome: p.nome || '', nif: p.nif || '', nasc: p.nasc || '', cc: p.doc_num || '', validade_cc: p.doc_val ? dt(p.doc_val) : '', morada: p.morada || '', cp: p.cp || '', loc: p.loc || '', tel: p.tel || '', email: p.email || '', naturalidade: p.nat || '', nac: p.nac || 'Portuguesa', certificado_num: i.certificado_num || '' }; }),
      formadores: formadores, sessoes_modulos: sm, total_h: cfg.total, acao: t.acao || '', prox_cert: t.prox_cert || 1 };
  }
  function tabDossier() {
    if (!F.insc) return '<p class="muted">A carregar…</p>';
    var t = F.t, insc = F.insc.filter(ativo), semSess = !Object.keys(t.sessoes).some(function (x) { return (t.sessoes[x] || []).length; });
    var h = '';
    if (semSess) h += '<div class="alert aw">Ainda não há cronograma. Os documentos saem sem datas nem formadores: faça primeiro o cronograma.</div>';
    if (!insc.length) h += '<div class="alert aw">Ainda não há formandos inscritos. As listas e fichas saem vazias.</div>';
    if (estadoPy) h += '<div class="alert at">' + esc(estadoPy) + '</div>';
    h += '<div class="card" style="margin-bottom:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="btn btn-gold" data-kdoc="todos">Descarregar dossier completo (zip)</button><span class="muted">Todos os documentos, por pastas, já preenchidos com a turma, as sessões, os formadores e os formandos. Os modelos são os originais em Word.</span></div>';
    var pasta = '';
    h += '<div class="card" style="padding:0">' + DOCS.map(function (d) {
      var x = ''; if (d[0] !== pasta) { pasta = d[0]; x = '<div style="padding:8px 14px;background:var(--bg);font-size:11px;font-weight:600;color:var(--ink3);text-transform:uppercase;letter-spacing:.8px">Pasta ' + d[0] + '</div>'; }
      return x + '<div class="slot"><div class="slot-body"><div class="slot-title">' + esc(d[1]) + ' · ' + esc(d[2]) + '</div></div><div class="slot-acts"><button class="btn btn-out btn-xs" data-kdoc="' + esc(d[1]) + '">Descarregar</button></div></div>';
    }).join('') + '</div>';
    return h;
  }
  function gerarDoc(mod, btn) {
    var t = F.t, k = ck(t), txt = btn.textContent; btn.disabled = true; btn.textContent = 'A gerar…';
    var fim = function () { btn.disabled = false; btn.textContent = txt; G.render(); };
    py().then(function (pyo) {
      G.render();
      var precisa = [(k === 'FIA_C' ? 'FIA_D' : k) + '.zip']; if (mod === 'MOD 32' || mod === 'todos') precisa.push('mod32_template.docx');
      return Promise.all(precisa.map(function (n) { return modelo(pyo, n); })).then(function () { return pyo; });
    }).then(function (pyo) {
      var w = pyo.pyimport('dossier_web'), dados = JSON.stringify(payloadDoc()), r, bytes, zip, erros = [];
      if (mod === 'todos') { r = w.completo(dados); bytes = r.get(0).toJs(); erros = r.get(1).toJs(); zip = true; r.destroy(); }
      else { r = w.gerar(mod, dados); bytes = r.get(0).toJs(); zip = r.get(1); r.destroy(); }
      w.destroy();
      var ext = zip ? '.zip' : (bytes[0] === 0xD0 && bytes[1] === 0xCF ? '.doc' : '.docx');
      baixar(bytes, (mod === 'todos' ? 'Dossier' : mod.replace(/ /g, '_')) + '_' + seguro(t.nome) + ext);
      toast(erros.length ? 'Descarregado, mas ' + erros.length + ' documento(s) falharam: ' + erros.join(' · ') : 'Descarregado.', erros.length ? 'warn' : 'ok');
      fim();
    }).catch(function (e) { console.error(e); toast('Não foi possível gerar: ' + (e.message || e), 'warn'); fim(); });
  }
  function gerarCrono(btn) {
    btn.disabled = true;
    py().then(function (pyo) {
      var w = pyo.pyimport('dossier_web'), b = w.cronograma(JSON.stringify(cronoPayload())), bytes = b.toJs(); b.destroy(); w.destroy();
      baixar(bytes, 'Cronograma_' + seguro(F.t.nome) + '.xlsx'); btn.disabled = false; G.render();
    }).catch(function (e) { btn.disabled = false; toast('Não foi possível gerar o Excel: ' + (e.message || e), 'warn'); G.render(); });
  }

  // ───────── página Dossier DGERT (escolher turma + modelos)
  function pagDossier() {
    var h = '<div class="ph"><div><h1>Dossier <em>DGERT</em></h1><p>Escolha a turma. Os documentos saem já preenchidos, nos modelos originais em Word.</p></div></div>';
    if (!F.turmas) { carregarTurmas(); return h + '<p class="muted">A carregar…</p>'; }
    h += '<div class="card" style="padding:0;margin-bottom:16px">' + (F.turmas.length ? F.turmas.map(function (t) { return '<div class="slot" style="cursor:pointer" data-kdossier="' + t.id + '"><div class="slot-body"><div class="slot-title">' + esc(t.nome) + '</div><div class="slot-sub">' + esc(NOME_CURSO[ck(t)]) + ' · ' + dt(t.ini) + '</div></div><div class="slot-acts"><button class="btn btn-out btn-xs" data-kdossier="' + t.id + '">Abrir dossier</button></div></div>'; }).join('') : '<p class="muted" style="padding:14px">Sem turmas.</p>') + '</div>';
    h += '<div class="card"><h3 style="margin:0 0 6px;font-size:14px">Modelos</h3><p class="muted" style="margin:0 0 10px">Os modelos Word estão guardados numa pasta privada (só a equipa tem acesso). Para os atualizar, escolha os ficheiros <b>dtp_a.zip</b>, <b>dtp_b.zip</b>, <b>dtp_c.zip</b> e <b>mod32_template.docx</b> e <b>gerar_docs_dossier.py</b> da pasta Dropbox › instituto31.</p><div id="kmod-estado" class="muted" style="margin-bottom:8px">' + (F.modelos ? esc(F.modelos) : '') + '</div><input type="file" id="kmod-f" multiple accept=".zip,.docx,.py"> <button class="btn btn-out btn-sm" data-kmodup="1">Carregar modelos</button></div>';
    if (F.modelos == null) { F.modelos = ''; sb.storage.from('dossier').list('', { limit: 100 }).then(function (r) { var L = (Array.isArray(r.data) ? r.data : []).filter(function (x) { return x.name && x.name[0] !== '.'; }); F.modelos = L.length ? 'Guardados: ' + L.map(function (x) { return x.name.replace('.zip', ''); }).join(', ') : 'Ainda não há modelos guardados.'; var e = document.getElementById('kmod-estado'); if (e) e.textContent = F.modelos; }); }
    return h;
  }
  function carregarModelos(btn) {
    var lista = juntarPartes(F.pend || []); if (!lista.length) { toast('Escolha os ficheiros.', 'warn'); return; }
    btn.disabled = true; var est = document.getElementById('kmod-estado'), feitos = [];
    var diz = function (s) { if (est) est.textContent = s; };
    G.jszip().then(function (JSZip) {
      var seq = Promise.resolve();
      lista.forEach(function (f) {
        seq = seq.then(function () {
          if (/\.py$/i.test(f.name)) { diz('A enviar ' + f.name + '…'); return sb.storage.from('dossier').upload('gerar_docs_dossier.py', f, { upsert: true, contentType: 'text/plain' }).then(function (r) { if (r.error) throw r.error; feitos.push('gerador'); }); }
          if (/\.docx$/i.test(f.name)) { diz('A enviar ' + f.name + '…'); return sb.storage.from('dossier').upload('mod32_template.docx', f, { upsert: true }).then(function (r) { if (r.error) throw r.error; feitos.push('MOD 32'); }); }
          // separar o zip grande num zip por curso
          diz('A abrir ' + f.name + '…');
          return JSZip.loadAsync(f).then(function (z) {
            var por = {};
            z.forEach(function (p, e) { if (e.dir) return; var n = p.replace(/\\/g, '/'), c = n.split('/')[0]; (por[c] = por[c] || []).push([n, e]); });
            var s2 = Promise.resolve();
            Object.keys(por).forEach(function (c) {
              if (!CFG_CURSO[c]) return;
              s2 = s2.then(function () {
                diz('A preparar ' + c + '…'); var nz = new JSZip();
                return Promise.all(por[c].map(function (x) { return x[1].async('uint8array').then(function (b) { nz.file(x[0], b); }); })).then(function () { return nz.generateAsync({ type: 'blob', compression: 'DEFLATE' }); }).then(function (blob) { diz('A enviar ' + c + '…'); return sb.storage.from('dossier').upload(c + '.zip', blob, { upsert: true, contentType: 'application/zip' }); }).then(function (r) { if (r.error) throw r.error; feitos.push(c); });
              });
            });
            return s2;
          });
        });
      });
      return seq;
    }).then(function () { btn.disabled = false; MODELOS_OK = {}; F.modelos = null; F.pend = []; toast('Modelos guardados: ' + feitos.join(', ')); G.render(); })
      .catch(function (e) { btn.disabled = false; diz(''); toast('Não foi possível: ' + (e.message || e), 'warn'); });
  }

  // ficheiros grandes podem vir em partes (nome.zip.part01, part02…): juntam-se aqui
  function juntarPartes(files) {
    var por = {}, fora = [];
    files.forEach(function (f) { var m = f.name.match(/^(.*)\.part(\d+)$/); if (m) { (por[m[1]] = por[m[1]] || {})[+m[2]] = f; } else fora.push(f); });
    Object.keys(por).forEach(function (n) { var ks = Object.keys(por[n]).map(Number).sort(function (a, b) { return a - b; }); fora.push(new File(ks.map(function (k) { return por[n][k]; }), n)); });
    return fora;
  }

  // ───────── concluir turma → certificados
  function concluir() {
    var t = F.t, k = ck(t), L = (F.insc || []).filter(function (i) { return i.estado === 'concluiu' || i.estado === 'inscrito'; });
    if (!t.fim) { toast('Falta a data de fim da turma.', 'warn'); return; }
    if (!L.length) { toast('Não há formandos inscritos.', 'warn'); return; }
    G.modal('<div class="md-hd"><div><h2>Concluir ' + esc(t.nome) + '</h2><p>Regista o certificado de cada formando (válido 5 anos) e põe a turma como concluída. Os avisos de renovação e o pedido de avaliação no Google passam a contar com estas pessoas.</p></div><button class="md-x" data-fechar>✕</button></div><div class="md-body"><p class="muted">Marque quem concluiu com aproveitamento:</p>' + L.map(function (i) { return '<label style="display:block;padding:4px 0;font-size:13.5px"><input type="checkbox" class="kcc" value="' + i.id + '" checked> ' + esc((i.pessoas || {}).nome) + (i.certificado_num ? ' · cert. ' + esc(i.certificado_num) : '') + '</label>'; }).join('') + '<div class="fgrid" style="margin-top:10px">' + inp('kcc-data', 'Data de conclusão', t.fim, 'date') + '</div></div><div class="md-foot"><button class="btn btn-out" data-fechar>Voltar</button><button class="btn btn-gold" data-kccok="1">Concluir e registar</button></div>');
    void k;
  }
  function concluirOk(btn) {
    var t = F.t, k = ck(t), dataC = val('kcc-data') || t.fim, ids = Array.prototype.map.call(document.querySelectorAll('.kcc:checked'), function (e) { return e.value; });
    if (!ids.length) { toast('Marque pelo menos um formando.', 'warn'); return; }
    btn.disabled = true; var n = t.prox_cert || 1, L = F.insc.filter(function (i) { return ids.indexOf(i.id) >= 0; });
    var certs = L.map(function (i) { var num = i.certificado_num || String(n++); i.certificado_num = num; return { pessoa_id: i.pessoa_id, tipo: CERT_DE[k], curso: NOME_CURSO[k] + ' · ' + t.nome, concluido_em: dataC, aproximado: false, numero: num, origem: 'gestao' }; });
    sb.from('certificados').upsert(certs, { onConflict: 'pessoa_id,tipo,concluido_em' }).then(function (r) {
      if (r.error) throw r.error;
      return Promise.all(L.map(function (i) { return sb.from('inscricoes').update({ estado: 'concluiu', certificado_num: i.certificado_num, data_cert: dataC }).eq('id', i.id); }));
    }).then(function () { return Promise.all(L.map(function (i) { return sb.from('pessoas').update({ data_fim_formacao: dataC }).eq('id', i.pessoa_id); })); })
      .then(function () { return sb.from('turmas').update({ estado: 'concluida', fim: dataC, prox_cert: n }).eq('id', t.id).select('*').single(); })
      .then(function (r) { G.fecharModal(); if (r.data) { r.data.sessoes = normSess(r.data.sessoes); F.t = r.data; } S.renov = null; F.turmas = null; carregarInsc(t.id); toast(certs.length + ' certificados registados. Turma concluída.'); })
      .catch(function (e) { btn.disabled = false; toast('Não foi possível: ' + (e.message || e), 'warn'); });
  }

  // ───────── emails à turma
  function emailTurma(tipo) {
    var t = F.t, L = (F.insc || []).filter(function (i) { return ativo(i) && /@/.test((i.pessoas || {}).email || ''); });
    if (!L.length) { toast('Nenhum formando com email.', 'warn'); return; }
    var primeira = null; Object.keys(t.sessoes).forEach(function (c) { (t.sessoes[c] || []).forEach(function (s) { if (s.data && s.das && (!primeira || s.data + s.das < primeira.data + primeira.das)) primeira = s; }); });
    var assunto = tipo === 'inicio' ? t.nome + ': datas e horário da formação' : '', corpo = '';
    if (tipo === 'inicio') corpo = 'Olá {nome},\n\nA formação ' + NOME_CURSO[ck(t)] + ' começa ' + (primeira ? 'no dia ' + dt(primeira.data) + ' às ' + primeira.das : 'a ' + dt(t.ini)) + ' e termina a ' + dt(t.fim) + '.\nHorário: ' + (t.horario || '') + '.\nLocal: ' + (t.local || 'Instituto 31, Rua Dr. João Afonso de Almeida 315, Guimarães') + '.\n\nTraga o Cartão de Cidadão e a carta de condução. Qualquer dúvida, responda a este email ou ligue 916 31 31 31.\n\nAté breve,\nInstituto 31';
    G.modal('<div class="md-hd"><div><h2>Email à turma</h2><p>Vai para ' + L.length + ' formando(s) com email, um a um (ninguém vê os outros endereços). {nome} é trocado pelo primeiro nome.</p></div><button class="md-x" data-fechar>✕</button></div><div class="md-body"><div class="fg"><label>Assunto</label><input id="ke-ass" value="' + esc(assunto) + '"></div><div class="fg" style="margin-top:10px"><label>Mensagem</label><textarea id="ke-txt" rows="12" style="width:100%;background:var(--bg);border:1px solid var(--border);border-radius:var(--r2);padding:8px 11px;font:inherit">' + esc(corpo) + '</textarea></div></div><div class="md-foot"><button class="btn btn-out" data-fechar>Voltar</button><button class="btn btn-gold" data-keok="1">Enviar</button></div>');
  }
  function emailOk(btn) {
    var ass = val('ke-ass'), txt = (document.getElementById('ke-txt') || {}).value || ''; if (ass.length < 3 || txt.trim().length < 10) { toast('Escreva o assunto e a mensagem.', 'warn'); return; }
    btn.disabled = true;
    var para = (F.insc || []).filter(function (i) { return ativo(i) && /@/.test((i.pessoas || {}).email || ''); }).map(function (i) { return { nome: (i.pessoas || {}).nome, email: i.pessoas.email }; });
    sb.auth.getSession().then(function (r) { return fetch(G.FN + '/turma-email', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + r.data.session.access_token }, body: JSON.stringify({ turma_id: F.t.id, assunto: ass, texto: txt, para: para }) }); })
      .then(function (x) { return x.json(); }).then(function (j) { btn.disabled = false; if (!j.ok) { toast(j.erro || 'Não foi possível enviar.', 'warn'); return; } G.fecharModal(); toast('Enviados ' + j.enviados + (j.erros ? ' · ' + j.erros + ' com erro' : '') + '.'); })
      .catch(function () { btn.disabled = false; toast('Sem ligação.', 'warn'); });
  }

  // ───────── formadores
  var CP_F = [['nome', 'Nome completo', 'text', 2], ['nif', 'NIF', 'text'], ['tipo', 'Tipo', 'text'], ['email', 'Email', 'email'], ['tel', 'Telemóvel', 'tel'], ['cc', 'N.º CC', 'text'], ['cc_val', 'Validade do CC', 'date'], ['nasc', 'Nascimento', 'date'], ['nac', 'Nacionalidade', 'text'], ['morada', 'Morada', 'text', 2], ['cp', 'Código postal', 'text'], ['loc', 'Localidade', 'text'], ['hab', 'Habilitações', 'text'], ['hab_curso', 'Curso', 'text'], ['ccp', 'N.º CCP', 'text'], ['ccp_val', 'Validade do CCP', 'date'], ['ccp_entidade', 'Entidade do CCP', 'text'], ['carta', 'N.º carta', 'text'], ['carta_val', 'Validade da carta', 'date'], ['carta_cats', 'Categorias', 'text'], ['valor_h', 'Valor por hora (€)', 'number'], ['irs', 'Retenção IRS (%)', 'number'], ['iban', 'IBAN', 'text', 2], ['banco', 'Banco', 'text']];
  function pagFormadores() {
    var h = '<div class="ph"><div><h1><em>Formadores</em></h1><p>Fichas da equipa pedagógica. São usadas no cronograma, nos contratos (MOD 32) e nas fichas (MOD 27) do dossier.</p></div><div class="ph-acts"><button class="btn btn-gold btn-sm" data-kfnovo="1">+ Formador</button></div></div>';
    if (!F.form) { carregarFormadores().then(G.render); return h + '<p class="muted">A carregar…</p>'; }
    var hoje = S.hoje, em60 = iso(new Date(Date.now() + 60 * 864e5));
    return h + '<div class="card" style="padding:0">' + F.form.map(function (f) {
      var al = []; if (f.ccp_val && f.ccp_val < em60) al.push('<span class="chip ' + (f.ccp_val < hoje ? 'cr' : 'co') + '">CCP ' + (f.ccp_val < hoje ? 'caducado' : 'caduca') + ' ' + dt(f.ccp_val) + '</span>'); if (f.cc_val && f.cc_val < em60) al.push('<span class="chip ' + (f.cc_val < hoje ? 'cr' : 'co') + '">CC ' + dt(f.cc_val) + '</span>'); if (!f.nif || !f.ccp) al.push('<span class="chip cn">ficha incompleta</span>');
      return '<div class="slot" style="cursor:pointer" data-kfabrir="' + f.id + '"><div class="slot-bar" style="background:' + (f.ativo === false ? 'var(--border)' : 'var(--teal)') + ';align-self:stretch"></div><div class="slot-body"><div class="slot-title">' + esc(f.nome) + ' ' + al.join(' ') + '</div><div class="slot-sub">' + [f.tipo, f.email, f.tel, f.valor_h ? f.valor_h + ' €/h' : ''].filter(Boolean).map(esc).join(' · ') + '</div></div><div class="slot-acts"><button class="btn btn-out btn-xs" data-kfabrir="' + f.id + '">Abrir</button></div></div>';
    }).join('') + '</div>';
  }
  function abrirFormador(id) {
    var f = id ? F.form.find(function (x) { return x.id === id; }) : { tipo: 'externo', ativo: true, nac: 'Portuguesa' }; F.fe = f;
    G.modal('<div class="md-hd"><div><h2>' + esc(f.nome || 'Novo formador') + '</h2></div><button class="md-x" data-fechar>✕</button></div><div class="md-body"><div class="fgrid">' + CP_F.map(function (c) { return inp('kfe-' + c[0], c[1], f[c[0]], c[2], c[3] === 2 ? ' style="grid-column:1/-1"' : ''); }).join('') + '<div class="fg full"><label style="text-transform:none;letter-spacing:0;display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:400;color:var(--ink);margin:0"><input type="checkbox" id="kfe-ativo"' + (f.ativo !== false ? ' checked' : '') + '> Ativo</label></div><div class="fg full"><label>Notas</label><textarea id="kfe-obs" rows="2" style="width:100%;background:var(--bg);border:1px solid var(--border);border-radius:var(--r2);padding:8px 11px;font:inherit">' + esc(f.obs || '') + '</textarea></div></div></div><div class="md-foot"><button class="btn btn-out" data-fechar>Voltar</button><button class="btn btn-gold" data-kfguardar="1">Guardar</button></div>');
  }
  function guardarFormador(btn) {
    var f = F.fe, d = {}; CP_F.forEach(function (c) { var v = val('kfe-' + c[0]); d[c[0]] = v === '' ? null : (c[2] === 'number' ? +v : v); });
    d.ativo = !!(document.getElementById('kfe-ativo') || {}).checked; d.obs = val('kfe-obs') || null;
    if (!d.nome || d.nome.length < 3) { toast('Falta o nome.', 'warn'); return; }
    btn.disabled = true;
    (f.id ? sb.from('formadores').update(d).eq('id', f.id) : sb.from('formadores').insert(d)).then(function (r) { btn.disabled = false; if (r.error) { toast('Não foi possível: ' + r.error.message, 'warn'); return; } G.fecharModal(); toast('Guardado.'); F.form = null; G.render(); });
  }

  // ───────── eventos
  document.addEventListener('click', function (e) {
    var np = e.target.closest('[data-pag]'); if (np && (np.dataset.pag === 'turmas' || np.dataset.pag === 'dossier')) { F.t = null; F.turmas = null; }
    var t = e.target.closest('[data-knova],[data-kcriar],[data-kabrir],[data-kvoltar],[data-ktab],[data-kguardar],[data-kapagar],[data-kfbusca],[data-kfpre],[data-kfadd],[data-kitira],[data-kficha],[data-kcauto],[data-kcxls],[data-kcgcal],[data-kcadd],[data-kcdel],[data-kdoc],[data-kdossier],[data-kmodup],[data-kconcluir],[data-kccok],[data-kemail],[data-keok],[data-kfnovo],[data-kfabrir],[data-kfguardar]');
    if (!t) return; var d = t.dataset;
    if (d.knova) return novaTurma();
    if (d.kcriar) return criarTurma(t);
    if (d.kabrir) { S.pag = 'turmas'; F.tab = 'resumo'; return abrir(d.kabrir); }
    if (d.kdossier) { S.pag = 'turmas'; F.tab = 'dossier'; return abrir(d.kdossier); }
    if (d.kvoltar) { F.t = null; F.turmas = null; return G.render(); }
    if (d.ktab) { F.tab = d.ktab; F.busca = null; return G.render(); }
    if (d.kguardar) return guardarTurma(t);
    if (d.kapagar) { if ((F.insc || []).length) { toast('Retire primeiro os formandos (ou mude o estado para Cancelada).', 'warn'); return; } if (!confirm('Apagar a turma ' + F.t.nome + '? Não dá para desfazer.')) return; sb.from('turmas').delete().eq('id', F.t.id).then(function (r) { if (r.error) toast('Não foi possível: ' + r.error.message, 'warn'); else { F.t = null; F.turmas = null; toast('Turma apagada.'); G.render(); } }); return; }
    if (d.kfbusca) return buscarPessoas();
    if (d.kfpre) return daPreinscricao();
    if (d.kfadd) return inscrever(d.kfadd, t);
    if (d.kitira) { var ii = F.insc.find(function (x) { return x.id === d.kitira; }); if (!confirm('Retirar ' + ((ii && ii.pessoas) || {}).nome + ' desta turma? (Se desistiu, prefira mudar o estado para Desistiu.)')) return; sb.from('inscricoes').delete().eq('id', d.kitira).then(function (r) { if (r.error) toast('Não foi possível: ' + r.error.message, 'warn'); else { carregarInsc(F.t.id); F.turmas = null; } }); return; }
    if (d.kficha) { if (G.abrirPessoa) G.abrirPessoa(d.kficha); return; }
    if (d.kcauto) return autoCrono();
    if (d.kcxls) return gerarCrono(t);
    if (d.kcgcal) return paraAgenda(t);
    if (d.kcadd) { var L = F.t.sessoes[d.kcadd] = F.t.sessoes[d.kcadd] || [], ul = L[L.length - 1] || {}, m = (MODULOS_CURSO[ck(F.t)] || []).find(function (x) { return x.cod === d.kcadd; }) || {}; L.push({ data: ul.data || F.t.ini || '', das: ul.ate || '19:00', ate: '', h: 0, formador: ul.formador || m.f || '', modal: ul.modal || 'Presencial' }); guardarSessoes(); return G.render(); }
    if (d.kcdel) { var p = d.kcdel.split('|'); F.t.sessoes[p[0]].splice(+p[1], 1); guardarSessoes(); return G.render(); }
    if (d.kdoc) return gerarDoc(d.kdoc, t);
    if (d.kmodup) return carregarModelos(t);
    if (d.kconcluir) return concluir();
    if (d.kccok) return concluirOk(t);
    if (d.kemail) return emailTurma(d.kemail);
    if (d.keok) return emailOk(t);
    if (d.kfnovo) return abrirFormador(null);
    if (d.kfabrir) return abrirFormador(d.kfabrir);
    if (d.kfguardar) return guardarFormador(t);
  });
  document.addEventListener('change', function (e) {
    var d = e.target.dataset || {};
    if (e.target.id === 'kmod-f') { var nomes = {}; F.pend = (F.pend || []).concat(Array.prototype.slice.call(e.target.files)).filter(function (f) { if (nomes[f.name]) return false; nomes[f.name] = 1; return true; }); var es = document.getElementById('kmod-estado'); if (es) es.textContent = F.pend.length + ' ficheiro(s) escolhido(s): ' + F.pend.map(function (f) { return f.name; }).join(', '); return; }
    if (d.kcs) {
      var p = d.kcs.split('|'), s = F.t.sessoes[p[0]][+p[1]], v = e.target.value;
      s[p[2]] = p[2] === 'h' ? (+v || 0) : v;
      if ((p[2] === 'das' || p[2] === 'ate') && s.das && s.ate) s.h = horas(s.das, s.ate);
      guardarSessoes(); if (p[2] !== 'formador' && p[2] !== 'modal' && p[2] !== 'data') G.render(); return;
    }
    if (d.kiest) return mudaInsc(d.kiest, 'estado', e.target.value);
    if (d.kipago) return mudaInsc(d.kipago, 'valor_pago', e.target.value === '' ? null : +e.target.value);
    if (d.kificha) return mudaInsc(d.kificha, 'ficha_assinada', e.target.checked);
    if (d.kicert) return mudaInsc(d.kicert, 'certificado_num', e.target.value.trim() || null);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'kf-q') { e.preventDefault(); buscarPessoas(); } });

  window.Formacao = { pag: pag, pagDossier: pagDossier, pagFormadores: pagFormadores, prazoIMT: prazoIMT, _F: F };
})();
