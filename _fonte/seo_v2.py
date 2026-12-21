"""SEO v2 (19/12/2026) — aplicado diretamente às páginas publicadas (raiz do repositório).

Idempotente: pode correr-se várias vezes. Uso: python3 _fonte/seo_v2.py  (a partir da raiz)
- títulos com a pesquisa que as pessoas fazem ("curso TVDE Guimarães", "renovar CAM"…)
- meta description com ≤ 160 caracteres
- og:type/og:url/og:locale + twitter:card
- dados estruturados Course + FAQPage + BreadcrumbList nas páginas de curso
- hreflang nas páginas do psicotécnico PT/EN/FR
- imagens com loading="lazy" (exceto logótipo e primeira foto)
- sitemap.xml com lastmod
"""
import glob, json, re, datetime

BASE = "https://instituto31.pt/"
HOJE = datetime.date.today().isoformat()
ORG = {"@id": BASE + "#instituto31"}

TITULOS = {
    "index.html": "Instituto 31 — Cursos de motorista e psicotécnicos em Guimarães",
    "Psicotecnicos.html": "Psicotécnico em Guimarães — 35 €, marcação online · Instituto 31",
    "Curso-TVDE.html": "Curso TVDE em Guimarães — 200 € · Instituto 31",
    "Curso-TVDE-Continua.html": "Renovação TVDE — formação contínua 80 € · Instituto 31",
    "Curso-CAM-Mercadorias-Inicial.html": "Curso CAM Mercadorias em Guimarães — 750 € · Instituto 31",
    "Curso-CAM-Mercadorias-Continua.html": "Renovar CAM Mercadorias — formação contínua online · Instituto 31",
    "Curso-CAM-Passageiros-Inicial.html": "Curso CAM Passageiros em Guimarães — 750 € · Instituto 31",
    "Curso-CAM-Passageiros-Continua.html": "Renovar CAM Passageiros — formação contínua online · Instituto 31",
    "Curso-TCC-Inicial.html": "Curso TCC — transporte coletivo de crianças · Instituto 31",
    "Curso-TCC-Continua.html": "Renovar TCC — transporte de crianças, online · Instituto 31",
    "Curso-Taxi-Inicial.html": "Curso de Taxista (CMT) em Guimarães — 550 € · Instituto 31",
    "Curso-Taxi-Continua.html": "Renovar CMT Táxi — formação contínua 130 € · Instituto 31",
    "Curso-ADR-BaseCisternas-Inicial.html": "Curso ADR Base + Cisternas em Guimarães — 350 € · Instituto 31",
    "Curso-ADR-BaseCisternas-Reciclagem.html": "Reciclagem ADR Base + Cisternas — 280 € · Instituto 31",
    "Curso-ADR-Base-Inicial.html": "Curso ADR Base em Guimarães · Instituto 31",
    "Curso-ADR-Base-Reciclagem.html": "Reciclagem ADR Base · Instituto 31",
    "Curso-ADR-Cisternas-Inicial.html": "Curso ADR Cisternas em Guimarães · Instituto 31",
    "Curso-ADR-Cisternas-Reciclagem.html": "Reciclagem ADR Cisternas · Instituto 31",
    "Curso-Tacografos.html": "Curso de Tacógrafos e regulamentação social · Instituto 31",
    "Multas.html": "Contestação de multas de trânsito — Guimarães · Instituto 31",
    "Empresas.html": "Formação para empresas de transporte (DGERT) · Instituto 31",
}

DESCS = {
    "index.html": "Cursos TVDE, CAM, Táxi, ADR e transporte de crianças em Guimarães, com certificação DGERT. Psicotécnico a 35 €, marcação e MB WAY online.",
    "Psicotecnicos.html": "Psicotécnico (avaliação psicológica de condutores) em Guimarães: 35 €, relatório na hora, de segunda a sexta. Marque e pague por MB WAY online.",
    "Multas.html": "Recebeu uma multa de trânsito? Analisamos a notificação e preparamos a defesa ou o recurso. Envie por WhatsApp e respondemos com a análise.",
    "Empresas.html": "Formação obrigatória para motoristas (CAM, TCC, TVDE, ADR, Táxi) feita à medida da empresa, com certificação DGERT e horas de formação contínua.",
}

PSI_LANG = {"Psicotecnicos.html": "pt-PT", "Psicotecnicos-EN.html": "en", "Psicotecnicos-FR.html": "fr"}
LOCALE = {"pt-PT": "pt_PT", "en": "en_GB", "fr": "fr_FR"}


def corta(s, n=158):
    s = re.sub(r"\s+", " ", s).strip()
    if len(s) <= n:
        return s
    s = s[:n].rsplit(" ", 1)[0].rstrip(",;·—-")
    return s + "…"


def esc(s):
    return s.replace("&", "&amp;").replace('"', "&quot;").replace("<", "&lt;")


def txt(html):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html)).replace("&nbsp;", " ").replace("&amp;", "&").strip()


def set_meta(h, attr, key, val):
    """Substitui ou acrescenta <meta {attr}="{key}" content="...">."""
    tag = f'<meta {attr}="{key}" content="{esc(val)}">'
    pat = re.compile(rf'<meta {attr}="{re.escape(key)}" content="[^"]*">')
    if pat.search(h):
        return pat.sub(lambda m: tag, h, count=1)
    return h.replace("</head>", tag + "\n</head>", 1)


def ld_block(h, marca, obj):
    """Bloco JSON-LD com marca própria (data-seo) para poder ser substituído."""
    bloco = f'<script type="application/ld+json" data-seo="{marca}">' + json.dumps(obj, ensure_ascii=False) + "</script>"
    pat = re.compile(rf'<script type="application/ld\+json" data-seo="{marca}">.*?</script>', re.S)
    if pat.search(h):
        return pat.sub(lambda m: bloco, h, count=1)
    return h.replace("</head>", bloco + "\n</head>", 1)


def info_curso(h, fname):
    h1 = txt(re.search(r"<h1[^>]*>(.*?)</h1>", h, re.S).group(1))
    # 1.ª vez: lê a descrição original; depois: os dados guardados no comentário seo-dados (idempotente)
    guard = re.search(r"<!-- seo-dados: (.*?) -->", h)
    if guard:
        d = guard.group(1)
    else:
        d = re.search(r'<meta name="description" content="(.*?)"', h).group(1)
        h_dados = d.replace("--", "—")
        info_curso.novo_comentario = f"<!-- seo-dados: {h_dados} -->"
    m = re.search(r"em Guimarães: (.*?)\. Entidade", d)
    dados = m.group(1) if m else ""
    horas = re.search(r"(\d+) h(?: (\d+) min)?", dados)
    preco = re.search(r"(\d+) €", dados)
    breve = "Brevemente" in dados or "A anunciar" in dados
    online = "100% online" in d
    exame = "80 € de taxa de exame" in d
    faq = []
    for q, a in re.findall(r"<details[^>]*><summary[^>]*>(.*?)</summary>(.*?)</details>", h, re.S):
        a = txt(a)
        if a and "[" not in a:
            faq.append((txt(q), a))
    return dict(h1=h1, horas=horas, preco=preco, breve=breve, online=online, exame=exame, faq=faq)


def desc_curso(i):
    partes = []
    if i["horas"]:
        partes.append(i["horas"].group(0))
    if i["preco"] and not i["breve"]:
        partes.append(i["preco"].group(0) + (" + 80 € de exame" if i["exame"] else ""))
    onde = "online para todo o país ou presencial em Guimarães" if i["online"] else "em Guimarães"
    base = f'{i["h1"]} {onde}' + (": " + ", ".join(partes) if partes else "") + "."
    if i["breve"]:
        base += " Abre brevemente — deixe o contacto e avisamos."
    else:
        base += " Certificado DGERT. Psicotécnico no mesmo sítio por 25 €."
    return corta(base)


def ld_curso(i, url, desc):
    c = {"@context": "https://schema.org", "@type": "Course", "@id": url + "#curso", "name": i["h1"],
         "description": desc, "url": url, "inLanguage": "pt-PT", "provider": ORG,
         "educationalCredentialAwarded": "Certificado de formação (entidade certificada pela DGERT)"}
    inst = {"@type": "CourseInstance", "courseMode": ["Online", "Onsite"] if i["online"] else ["Onsite"],
            "location": {"@type": "Place", "name": "Instituto 31",
                         "address": {"@type": "PostalAddress", "streetAddress": "Rua Doutor João Afonso de Almeida 315 R/C",
                                     "postalCode": "4800-045", "addressLocality": "Guimarães", "addressCountry": "PT"}}}
    if i["horas"]:
        hh, mm = i["horas"].group(1), i["horas"].group(2)
        inst["courseWorkload"] = f"PT{hh}H" + (f"{mm}M" if mm else "")
    c["hasCourseInstance"] = [inst]
    if i["preco"] and not i["breve"]:
        c["offers"] = [{"@type": "Offer", "category": "Paid", "price": i["preco"].group(1), "priceCurrency": "EUR",
                        "availability": "https://schema.org/InStock", "url": url}]
    return c


def breadcrumb(nome, url):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": "Início", "item": BASE},
        {"@type": "ListItem", "position": 2, "name": "Formação", "item": BASE + "#cursos"},
        {"@type": "ListItem", "position": 3, "name": nome, "item": url}]}


def lazy_imgs(h):
    n = [0]

    def f(m):
        tag = m.group(0)
        if "logo" in tag or "loading=" in tag or "decoding=" in tag:
            return tag
        n[0] += 1
        if n[0] == 1:  # primeira foto: carrega logo
            return tag.replace("<img ", '<img decoding="async" ', 1)
        return tag.replace("<img ", '<img loading="lazy" decoding="async" ', 1)
    return re.sub(r"<img [^>]*>", f, h)


def processa(fname):
    h = open(fname, encoding="utf-8").read()
    if 'name="robots" content="noindex' in h:
        return None
    can = re.search(r'rel="canonical" href="(.*?)"', h)
    url = can.group(1) if can else BASE + ("" if fname == "index.html" else fname)
    lang = re.search(r'<html lang="(.*?)"', h).group(1)

    titulo = TITULOS.get(fname)
    desc = DESCS.get(fname)
    if fname.startswith("Curso-"):
        info_curso.novo_comentario = None
        i = info_curso(h, fname)
        if info_curso.novo_comentario:
            h = h.replace("</head>", info_curso.novo_comentario + "\n</head>", 1)
        desc = desc_curso(i)
        h = ld_block(h, "curso", ld_curso(i, url, desc))
        h = ld_block(h, "migalhas", breadcrumb(i["h1"], url))
        if i["faq"] and "FAQPage" not in h:
            h = ld_block(h, "faq", {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
                {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in i["faq"]]})
    if titulo:
        h = re.sub(r"<title>.*?</title>", lambda m: f"<title>{esc(titulo)}</title>", h, count=1, flags=re.S)
        h = set_meta(h, "property", "og:title", titulo)
    if not desc:
        desc = re.search(r'<meta name="description" content="(.*?)"', h).group(1)
    desc = corta(desc.replace("&quot;", '"').replace("&amp;", "&"))
    h = set_meta(h, "name", "description", desc)
    h = set_meta(h, "property", "og:description", desc)
    h = set_meta(h, "property", "og:type", "website")
    h = set_meta(h, "property", "og:url", url)
    h = set_meta(h, "property", "og:locale", LOCALE.get(lang, "pt_PT"))
    h = set_meta(h, "property", "og:site_name", "Instituto 31")
    h = set_meta(h, "name", "twitter:card", "summary_large_image")

    if fname in PSI_LANG and 'hreflang="fr"' not in h:
        alts = "".join(f'<link rel="alternate" hreflang="{l}" href="{BASE}{f}">' for f, l in PSI_LANG.items())
        alts += f'<link rel="alternate" hreflang="x-default" href="{BASE}Psicotecnicos.html">'
        h = h.replace("</head>", alts + "\n</head>", 1)

    h = lazy_imgs(h)
    open(fname, "w", encoding="utf-8").write(h)
    t = re.search(r"<title>(.*?)</title>", h, re.S).group(1)
    return url, t, desc


def sitemap():
    s = open("sitemap.xml", encoding="utf-8").read()
    locs = re.findall(r"<loc>(.*?)</loc>", s)
    prio = lambda u: "1.0" if u == BASE else "0.9" if ("Curso-" in u or "Psicotecnico" in u) else "0.5"
    urls = "".join(f"<url><loc>{u}</loc><lastmod>{HOJE}</lastmod><priority>{prio(u)}</priority></url>" for u in locs)
    open("sitemap.xml", "w", encoding="utf-8").write(
        f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>')
    return len(locs)


if __name__ == "__main__":
    for f in sorted(glob.glob("*.html")):
        r = processa(f)
        if r:
            print(f"{len(r[1]):3} {len(r[2]):3}  {f:40} {r[1]}")
    print("sitemap:", sitemap(), "URLs")
