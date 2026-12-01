"""Páginas por segmento (câmaras/juntas, IPSS, bombeiros, táxis, TCC), feitas a partir de Empresas.html.
Os emails de proposta apontam para estas páginas. Correr na raiz do repositório: python3 _fonte/segmentos_site.py"""
import json, re, html

BASE = open("Empresas.html", encoding="utf-8").read()
ESC = html.escape
CARD = '<div style="border: 1px solid #E3E6EA; border-radius: 18px; padding: 24px; background: #FFFFFF"><h3 style="margin: 0 0 8px; font-size: 20px">{t}</h3><p style="margin: 0; color: #555B63">{x}</p></div>'
CHK = '<label style="display: flex; gap: 10px; align-items: center"><input type="checkbox" name="servicos" value="{v}" style="width: 18px; height: 18px; margin: 0">{v}</label>'
FIN = "Avaliamos convosco a possibilidade de financiar a formação, por exemplo pelo Cheque-Formação do IEFP, e tratamos do pedido."
FCT = "Aceitamos o Cheque-Formação do IEFP. Se a empresa tem saldo no Fundo de Compensação do Trabalho (FCT), pode usá-lo para pagar a formação só até 31 de dezembro de 2026."
VAL = "Envia-nos a lista de motoristas e avisamos 120, 60 e 15 dias antes de caducar o certificado ou a carta. Este controlo não tem custo."

P = {
 "Empresas-Autarquias": dict(
  tag="Para câmaras e juntas de freguesia", titulo="Formação e psicotécnicos para os motoristas do município.",
  sub="CAM, transporte coletivo de crianças (TCC) e avaliação psicológica dos motoristas da câmara e das juntas, nas vossas instalações e com as datas ajustadas ao calendário escolar. Entidade formadora certificada pela DGERT e pelo IMT.",
  meta="Formação CAM e TCC e psicotécnicos para motoristas de câmaras municipais e juntas de freguesia, nas vossas instalações. Proposta para ajuste direto ou consulta prévia.",
  h2="O que fazemos pelo município", ent="Câmara ou junta", curso="Autarquias",
  cards=[("Controlamos as validades", VAL), ("CAM e TCC, inicial e contínua", "Turmas nas vossas instalações, com datas ajustadas ao calendário escolar e ao serviço. A CAM contínua também pode ser feita 100% online."),
         ("Psicotécnicos no local", "Vamos às vossas instalações fazer a avaliação psicológica dos motoristas do grupo 2, com o relatório entregue na hora."),
         ("Proposta para contratação pública", "Orçamento por número de motoristas, com os documentos necessários para ajuste direto ou consulta prévia."),
         ("Possibilidade de financiamento", FIN)],
  servs=["CAM contínua", "CAM inicial", "TCC (transporte de crianças)", "Psicotécnicos", "Controlo de validades"],
  faq=[("Os motoristas do transporte escolar precisam de que formação?", "Quem conduz veículos de transporte coletivo de crianças precisa do certificado TCC, além da carta. Se o veículo for um autocarro ou miniautocarro (categoria D ou D1), também precisa do CAM."),
       ("Podem dar a formação nas instalações da câmara ou da junta?", "Sim. Organizamos a turma no local, nas datas e horários que melhor se ajustarem ao serviço e ao calendário escolar."),
       ("Como é feita a contratação?", "Enviamos orçamento por número de motoristas e os documentos necessários para ajuste direto ou consulta prévia.")]),
 "Empresas-IPSS": dict(
  tag="Para IPSS e instituições sociais", titulo="Os motoristas da vossa instituição sempre em dia.",
  sub="Quem conduz as carrinhas no transporte de crianças precisa do certificado TCC, e quem conduz miniautocarros precisa do CAM. Tratamos da formação, dos psicotécnicos e dos prazos, na própria instituição. Entidade formadora certificada pela DGERT e pelo IMT.",
  meta="Formação TCC e CAM e psicotécnicos para os motoristas de IPSS, misericórdias e centros sociais, na própria instituição. Controlo de validades sem custo.",
  h2="O que fazemos pela instituição", ent="Instituição", curso="IPSS",
  cards=[("Controlamos as validades", VAL), ("TCC e CAM na instituição", "Turmas na instituição, com datas e horários ajustados ao serviço. A CAM contínua também pode ser feita 100% online."),
         ("Psicotécnicos no local", "Vamos à instituição fazer a avaliação psicológica dos motoristas, com o relatório entregue na hora."),
         ("Possibilidade de financiamento", FIN)],
  servs=["TCC (transporte de crianças)", "CAM", "Psicotécnicos", "Controlo de validades"],
  faq=[("Quem conduz a carrinha da creche ou do ATL precisa de formação?", "Sim. O transporte coletivo de crianças exige que o motorista tenha o certificado TCC válido."),
       ("E quem conduz a carrinha dos idosos?", "Depende do veículo: com carta B e até 9 lugares não é preciso CAM; num miniautocarro ou autocarro (D1 ou D) o motorista precisa do CAM."),
       ("A formação pode ser financiada?", FIN)]),
 "Empresas-Bombeiros": dict(
  tag="Para associações de bombeiros", titulo="As cartas dos vossos motoristas sempre em dia.",
  sub="Os motoristas de ambulâncias e de veículos pesados precisam de manter a carta do grupo 2 válida, com a avaliação psicológica em dia. Vamos ao quartel, sem tirar ninguém de serviço. Entidade formadora certificada pela DGERT e pelo IMT.",
  meta="Psicotécnicos no quartel e controlo de validades das cartas dos motoristas de bombeiros. Formação CAM, TCC e ADR quando precisarem.",
  h2="O que fazemos pela associação", ent="Associação", curso="Bombeiros",
  cards=[("Controlamos as validades", "Enviam-nos a lista de motoristas e avisamos 120, 60 e 15 dias antes de caducar a carta. Este controlo não tem custo."),
         ("Psicotécnicos no quartel", "Vamos ao quartel fazer a avaliação psicológica dos motoristas, com o relatório entregue na hora."),
         ("Formação de motoristas", "CAM, transporte de crianças (TCC) e ADR, se precisarem, com turmas no quartel e datas ajustadas às escalas."),
         ("Possibilidade de financiamento", FIN)],
  servs=["Psicotécnicos", "Controlo de validades", "CAM", "TCC", "ADR"],
  faq=[("Quando é que um motorista precisa de avaliação psicológica?", "Na renovação da carta do grupo 2 (pesados e ambulâncias, entre outros), conforme a idade e o tipo de carta. Avisamos com antecedência para não haver cartas caducadas."),
       ("Podem fazer os psicotécnicos no quartel?", "Sim. Marcamos um dia, vamos ao quartel e o relatório fica pronto na hora.")]),
 "Empresas-Taxis": dict(
  tag="Para empresas de táxi", titulo="O CMT dos seus motoristas sempre em dia.",
  sub="O certificado de motorista de táxi (CMT) e a carta têm de ser renovados a tempo, ou o carro fica parado. Tratamos da formação contínua, dos psicotécnicos e dos prazos. Entidade formadora certificada pela DGERT e pelo IMT.",
  meta="Renovação do CMT (formação contínua de táxi, 25 h, quase toda à distância) e psicotécnicos para motoristas de táxi. Controlo de validades sem custo.",
  h2="O que fazemos pela sua empresa", ent="Empresa", curso="Táxis",
  cards=[("Controlamos as validades", "Avisamos 120, 60 e 15 dias antes de caducar o CMT ou a carta. Este controlo não tem custo."),
         ("CMT contínuo (25 h), quase todo à distância", "15 horas ao ritmo de cada um e 10 horas em sessões ao vivo, ao sábado ou em pós-laboral. Também temos o CMT inicial para novos motoristas."),
         ("Psicotécnicos sem esperas", "Avaliação psicológica para a renovação da carta, com o relatório entregue na hora. Para vários motoristas, vamos até à empresa."),
         ("Cheque-Formação e FCT", FCT)],
  servs=["CMT contínuo", "CMT inicial", "Psicotécnicos", "Controlo de validades"],
  faq=[("De quanto em quanto tempo se renova o CMT?", "O CMT é válido por 5 anos e renova-se com a formação contínua de 25 horas."),
       ("A formação pode ser feita à distância?", "Sim: 15 horas ao ritmo de cada um e 10 horas em sessões ao vivo, ao sábado ou em pós-laboral.")]),
 "Empresas-TCC": dict(
  tag="Transporte coletivo de crianças", titulo="O TCC e o CAM dos seus motoristas sempre em dia.",
  sub="Sem o certificado TCC válido, um motorista não pode fazer transporte de crianças. Tratamos da formação inicial e complementar, da CAM e dos prazos, sem parar o serviço. Entidade formadora certificada pela DGERT e pelo IMT.",
  meta="Formação TCC inicial (35 h) e complementar (20 h), CAM contínua online e psicotécnicos para empresas de transporte coletivo de crianças.",
  h2="O que fazemos pela sua empresa", ent="Empresa", curso="TCC",
  cards=[("Controlamos as validades", "Avisamos a empresa e o motorista 120, 60 e 15 dias antes de caducar o TCC, o CAM ou a carta. Este controlo não tem custo."),
         ("TCC inicial (35 h) e complementar (20 h)", "Em sessões ao vivo à distância ou presenciais, ao sábado ou em pós-laboral, para não parar o serviço."),
         ("CAM contínua 100% online", "Os motoristas fazem a formação a partir de casa, ao seu ritmo, com datas ajustadas à empresa."),
         ("Cheque-Formação e FCT", FCT)],
  servs=["TCC inicial", "TCC complementar", "CAM contínua", "Psicotécnicos", "Controlo de validades"],
  faq=[("Quanto tempo dura a formação TCC?", "A formação inicial tem 35 horas e a complementar (renovação) tem 20 horas."),
       ("Os motoristas têm de parar o serviço?", "Não. As sessões podem ser ao vivo à distância, ao sábado ou em pós-laboral.")]),
}

def pagina(nome, c):
    s = BASE
    titulo = c["tag"] + " · Instituto 31"
    s = re.sub(r"<title>.*?</title>", "<title>" + ESC(titulo) + "</title>", s, 1)
    s = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + ESC(c["meta"]), s, 1)
    s = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + ESC(titulo), s, 1)
    s = re.sub(r'(<meta property="og:description" content=")[^"]*', lambda m: m.group(1) + ESC(c["meta"]), s, 1)
    s = s.replace('href="https://instituto31.pt/Empresas.html"', 'href="https://instituto31.pt/' + nome + '.html"', 1)
    faq = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in c["faq"]]}
    s = s.replace("</head>", '<script type="application/ld+json">' + json.dumps(faq, ensure_ascii=False) + "</script>\n</head>", 1)
    s = re.sub(r'(<p style="margin: 0 0 14px; font-weight: 600; font-size: 14px; letter-spacing: 0.08em; text-transform: uppercase; color: #C8CDD3">)Para empresas(</p><h1[^>]*>).*?(</h1>)',
               lambda m: m.group(1) + ESC(c["tag"]) + m.group(2) + ESC(c["titulo"]) + m.group(3), s, 1, flags=re.S)
    s = re.sub(r'(<p style="margin: 18px 0 0; font-size: 20px; color: #C8CDD3; max-width: 740px">).*?(</p>)', lambda m: m.group(1) + ESC(c["sub"]) + m.group(2), s, 1, flags=re.S)
    s = re.sub(r'(<h2 id="serv"[^>]*>).*?(</h2>\s*<div[^>]*>).*?(</div>\s*</section>)',
               lambda m: m.group(1) + ESC(c["h2"]) + m.group(2) + "\n" + "\n".join(CARD.format(t=ESC(t), x=ESC(x)) for t, x in c["cards"]) + "\n" + m.group(3), s, 1, flags=re.S)
    faqh = '<section aria-labelledby="faq" style="max-width: 1240px; margin: 0 auto; padding: 0 24px 72px"><h2 id="faq" style="margin: 0 0 20px; font-size: 32px; font-weight: 800">Perguntas frequentes</h2>' + "".join(
        '<details style="border-top: 1px solid #E3E6EA; padding: 16px 0"><summary style="cursor: pointer; font-weight: 700; font-size: 18px">' + ESC(q) + '</summary><p style="margin: 10px 0 0; color: #3C4248">' + ESC(a) + "</p></details>" for q, a in c["faq"]) + "</section>\n"
    s = s.replace('<section id="proposta"', faqh + '<section id="proposta"', 1)
    s = s.replace('data-curso="Empresas"', 'data-curso="' + ESC(c["curso"]) + '"', 1)
    s = s.replace('>Empresa<input name="empresa"', '>' + ESC(c["ent"]) + '<input name="empresa"', 1)
    s = re.sub(r'(<legend[^>]*>Serviços de interesse</legend>\s*<div[^>]*>).*?(</div></fieldset>)',
               lambda m: m.group(1) + "".join(CHK.format(v=ESC(v)) for v in c["servs"]) + m.group(2), s, 1, flags=re.S)
    assert ESC(c["titulo"]) in s and c["cards"][0][0] in s and 'data-curso="' + ESC(c["curso"]) + '"' in s, nome
    open(nome + ".html", "w", encoding="utf-8").write(s)

for n, c in P.items():
    pagina(n, c)

# Empresas.html: ligação às páginas de cada setor; sitemap
LIG = '<section aria-labelledby="setores" style="max-width: 1240px; margin: 0 auto; padding: 0 24px 72px"><h2 id="setores" style="margin: 0 0 16px; font-size: 26px; font-weight: 800">Também trabalhamos com</h2><div style="display: flex; flex-wrap: wrap; gap: 10px">' + "".join(
    '<a href="' + n + '.html" style="text-decoration: none; padding: 12px 18px; border: 1px solid #C9CED4; border-radius: 999px; font-weight: 600">' + ESC(t) + "</a>" for n, t in [("Empresas-Autarquias", "Câmaras e juntas"), ("Empresas-IPSS", "IPSS e instituições sociais"), ("Empresas-Bombeiros", "Bombeiros"), ("Empresas-Taxis", "Empresas de táxi"), ("Empresas-TCC", "Transporte de crianças")]) + "</div></section>\n"
e = open("Empresas.html", encoding="utf-8").read()
if 'id="setores"' not in e:
    e = e.replace('<section id="proposta"', LIG + '<section id="proposta"', 1)
    open("Empresas.html", "w", encoding="utf-8").write(e)
sm = open("sitemap.xml", encoding="utf-8").read()
for n in P:
    u = "https://instituto31.pt/" + n + ".html"
    if u not in sm:
        sm = sm.replace("</urlset>", "<url><loc>" + u + "</loc><lastmod>2026-12-02</lastmod></url>\n</urlset>")
open("sitemap.xml", "w", encoding="utf-8").write(sm)
print("ok", list(P))
