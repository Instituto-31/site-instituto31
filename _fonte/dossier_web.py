# Ponte entre a Gestão (browser, Pyodide) e o gerador da app de abril (gerar_docs_dossier.py).
# Os modelos de cada curso ficam em /dossier/<CURSO>.zip (descarregados do Storage privado).
import io, json, re, zipfile, unicodedata
import gerar_docs_dossier as g
import gerar_crono_turma as crono

g.BASE_DIR = '/dossier'
g.MOD32_TEMPLATE_PATH = '/dossier/mod32_template.docx'
CURSOS = ['FC_C', 'FC_D', 'FIA_C', 'FIA_D', 'TVDE', 'TVDE_C', 'CMT', 'CMT_C', 'TCC', 'TCC_C']
g.CURSO_ZIP = {ck: ck + '.zip' for ck in CURSOS}
g.CURSO_ZIP['FIA_C'] = 'FIA_D.zip'  # a app antiga não tinha modelos próprios para FIA_C


def _fia_c(ck):
    return 'FIA_D' if ck == 'FIA_C' else ck


_orig_get_zip = g.get_zip
g.get_zip = lambda ck: _orig_get_zip(_fia_c(ck))
_orig_bytes, _orig_lista = g.get_bytes, g.get_lista
g.get_bytes = lambda ck, k: _orig_bytes(_fia_c(ck), k)
g.get_lista = lambda ck, k: _orig_lista(_fia_c(ck), k)

PASTAS = [
    ('2', 'MOD 19', 'Ficha de Caracterizacao'), ('2', 'MOD 20', 'Programa'), ('2', 'MOD 26', 'Planos de Sessao'),
    ('3', 'MOD 27', 'Fichas dos Formadores'), ('3', 'MOD 32', 'Contratos dos Formadores'),
    ('4', 'MOD 02', 'Fichas dos Formandos'), ('4', 'MOD 25', 'Listagem de Participantes'), ('4', 'MOD 61', 'Contratos dos Formandos'),
    ('5', 'MOD 43', 'Equipamento'),
    ('6', 'MOD 24', 'Sumarios e Presencas'), ('6', 'MOD 33', 'Justificacao de Faltas'),
    ('7', 'MOD 29', 'Ocorrencias'), ('7', 'MOD 35', 'Entrega de Certificados'), ('7', 'MOD 38', 'Ata de Reuniao'),
    ('8', 'MOD 28', 'Capa'), ('8', 'MOD 59', 'Manual de Formacao'),
    ('9', 'MOD 22', 'Avaliacao Formandos'), ('9', 'MOD 23', 'Avaliacao Formador'), ('9', 'MOD 44', 'Avaliacao Coordenador'),
    ('10', 'MOD 51', 'Avaliacao Final'), ('10', 'MOD 45', 'Avaliacao por Modulo'),
    ('11', 'MOD 34', 'Relatorio Final'), ('12', 'CERT', 'Certificados'),
]


# ── Correções ao MOD 24 (folhas de sumários e presenças) dos modelos antigos:
#    os modelos traziam nomes de formandos de uma turma antiga nas linhas a mais
#    e, em alguns cursos, o curso/carga do curso inicial.
def _sessoes_do_ficheiro(dados, nome_f):
    m = re.search(r'Presencas[_ ]?(\w+)', nome_f, re.I)
    suf = m.group(1) if m else ''
    ck = (dados.get('turma', {}).get('ck') or '')
    desc = {'TC': 'Técnicas de condução'}.get(suf.upper(), '') if ck.startswith('CMT') else ''
    desc = desc or g.ABREV.get(suf.upper(), g.ABREV.get(suf, ''))
    if not desc:
        return [], ''
    for cod, info in (dados.get('sessoes_modulos') or {}).items():
        if isinstance(info, dict) and desc.lower() in (info.get('nome_modulo') or '').lower():
            return [x for x in info.get('sessoes', []) if (x.get('modal') or '') != 'Assíncrona'], f"{cod} – {info.get('nome_modulo')}"
    return [], ''


def _iso_pt(d):
    m = re.match(r'^(\d{4})-(\d{2})-(\d{2})$', d or '')
    return f'{m.group(3)}/{m.group(2)}/{m.group(1)}' if m else (d or '')


def _uniq(cells):
    out = []
    for c in cells:
        if not out or out[-1]._tc is not c._tc: out.append(c)
    return out


def _pos_mod24(dados, zbytes):
    from docx import Document
    forms = [(f.get('nome') or '').upper() for f in dados.get('formandos', [])]
    curso = g._curso_nome(dados.get('turma', {}))
    total = str(dados.get('total_h', '') or '')
    entrada = zipfile.ZipFile(io.BytesIO(zbytes)); out = io.BytesIO()
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zo:
        for info in entrada.infolist():
            b = entrada.read(info)
            if info.filename.lower().endswith('.docx'):
                try:
                    doc = Document(io.BytesIO(b))
                    sess, modn = _sessoes_do_ficheiro(dados, info.filename)
                    pagina = -1
                    for tbl in doc.tables:
                        rows = tbl.rows
                        for ri, row in enumerate(rows):
                            cs = _uniq(row.cells)
                            ts = [c.text.strip().rstrip(':').strip().lower() for c in cs]
                            # curso e carga total
                            for i, tx in enumerate(ts[:-1]):
                                if tx == 'curso' and curso:
                                    g.escrever_celula(cs[i + 1], curso + (' · ' + modn if modn else ''))
                                    for px in cs[i + 1].paragraphs[1:]: px._p.getparent().remove(px._p)
                                elif tx in ('duração/total', 'duração / total') and total:
                                    g.escrever_celula(cs[i + 1], total + 'h')
                            # cabeçalho da sessão → linha seguinte com os valores
                            if any(t.startswith('formador') for t in ts) and 'data' in ts and ri + 1 < len(rows):
                                pagina += 1
                                s = sess[pagina] if pagina < len(sess) else None
                                vals = _uniq(rows[ri + 1].cells)
                                for ci, h in enumerate(ts):
                                    if ci >= len(vals): break
                                    if h.startswith('formador') and s and s.get('formador'):
                                        g.escrever_celula(vals[ci], s['formador'])
                                    elif h == 'data':
                                        g.escrever_celula(vals[ci], _iso_pt(s.get('data')) if s else '')
                                    elif h.startswith('duração'):
                                        g.escrever_celula(vals[ci], (str(s.get('h')).replace('.0', '') + ' H') if s and s.get('h') else '')
                                    elif h.startswith('horário'):
                                        g.escrever_celula(vals[ci], f"{s.get('das','')} – {s.get('ate','')}" if s and s.get('das') else '')
                            # presenças: linha com «Assinatura - Formando/a»
                            if any('assinatura' in t and 'formand' in t for t in ts):
                                g.escrever_celula(cs[0], 'Presenças - Nome dos/as Formandos')
                                for k, r2 in enumerate(rows[ri + 1:]):
                                    c2 = _uniq(r2.cells)
                                    if not c2: continue
                                    t0 = c2[0].text.strip().lower()
                                    if any(w in t0 for w in ('videoprojetor', 'câmara', 'assinatura formador', 'sumário')): break
                                    g.escrever_celula(c2[0], forms[k] if k < len(forms) else '')
                    buf = io.BytesIO(); doc.save(buf); b = buf.getvalue()
                except Exception as e:
                    print('pos MOD24', info.filename, e)
            zo.writestr(info, b)
    return out.getvalue()


_orig_mod24 = g.mod24
def _mod24(dados):
    b, z = _orig_mod24(dados)
    return (_pos_mod24(dados, b) if z else b), z
g.mod24 = _mod24
if hasattr(g, 'GERADORES') and isinstance(getattr(g, 'GERADORES'), dict):
    for k, v in list(g.GERADORES.items()):
        if v is _orig_mod24: g.GERADORES[k] = _mod24


_CK = {'v': None}
_orig_ck = g.curso_key
g.curso_key = lambda nome: _CK['v'] or _orig_ck(nome)


def _prep(d):
    _CK['v'] = d.get('turma', {}).get('ck') or None
    return d


def _limpa(n):
    # alguns modelos antigos trazem nomes de ficheiro estragados (ex.: «sess++----+o»)
    n = re.sub(r'Identifica[+\-]{4,}o', 'Identificacao', n)
    n = re.sub(r'sess[+\-]{4,}o', 'sessao', n)
    n = re.sub(r'Fl[+\-]{3,}[^ ]*via', 'Flavia', n)
    n = re.sub(r'Corr[+\-]{3,}a', 'Correa', n)
    n = re.sub(r'[+\-]{3,}', '_', n)
    return n


def _ext(b):
    return '.doc' if b[:4] == b'\xd0\xcf\x11\xe0' else ('.zip' if False else '.docx')


def gerar(mod, dados_json):
    """Devolve (bytes, é_zip)."""
    d = _prep(json.loads(dados_json))
    b, z = g.gerar_doc(mod, d, d.get('turma', {}).get('nome', ''))
    return bytes(b), bool(z)


def completo(dados_json):
    """Dossier inteiro num zip, por pastas. Devolve (bytes, lista_de_erros)."""
    d = _prep(json.loads(dados_json))
    out = io.BytesIO(); erros = []
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as zf:
        for pasta, mod, nome in PASTAS:
            try:
                b, z = g.gerar_doc(mod, d, d.get('turma', {}).get('nome', ''))
            except Exception as e:
                erros.append(f'{mod}: {e}')
                continue
            base = f'Pasta {pasta.zfill(2)}/{mod} {nome}'
            if z:
                with zipfile.ZipFile(io.BytesIO(b)) as inn:
                    vistos = set()
                    for n in inn.namelist():
                        if n.endswith('/'):
                            continue
                        nome = _limpa(n.split('/')[-1])
                        if nome in vistos:  # dois formandos com o mesmo nome
                            r, e = nome.rsplit('.', 1) if '.' in nome else (nome, '')
                            i = 2
                            while f'{r} ({i}).{e}' in vistos: i += 1
                            nome = f'{r} ({i}).{e}'
                        vistos.add(nome)
                        zf.writestr(f'{base}/{nome}', inn.read(n))
            else:
                zf.writestr(base + _ext(b), b)
    return out.getvalue(), erros


def cronograma(dados_json):
    d = json.loads(dados_json)
    buf = io.BytesIO()
    crono.gerar(d, buf)
    return buf.getvalue()
