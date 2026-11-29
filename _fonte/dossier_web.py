# Ponte entre a Gestão (browser, Pyodide) e o gerador da app de abril (gerar_docs_dossier.py).
# Os modelos de cada curso ficam em /dossier/<CURSO>.zip (descarregados do Storage privado).
import io, json, zipfile, unicodedata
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


_CK = {'v': None}
_orig_ck = g.curso_key
g.curso_key = lambda nome: _CK['v'] or _orig_ck(nome)


def _prep(d):
    _CK['v'] = d.get('turma', {}).get('ck') or None
    return d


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
                    for n in inn.namelist():
                        if not n.endswith('/'):
                            zf.writestr(f'{base}/{n.split("/")[-1]}', inn.read(n))
            else:
                zf.writestr(base + _ext(b), b)
    return out.getvalue(), erros


def cronograma(dados_json):
    d = json.loads(dados_json)
    buf = io.BytesIO()
    crono.gerar(d, buf)
    return buf.getvalue()
