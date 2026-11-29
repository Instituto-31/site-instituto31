#!/usr/bin/env python3
import sys, json, openpyxl
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

C = {
    'preto':'1A1916','branco':'FFFFFF','ouro':'B5913A',
    'cinza1':'2C2C2C','cinza2':'4A4A4A','cinza3':'6B6B6B',
    'bege1':'F5F4F1','bege2':'EEECE8','borda':'D0CCC4',
    'ouro_bg':'FDF6E7','sep':'E8E4DC','pratica':'F0EBE0',
}

def sd(color=None,style='thin'):
    return Side(style=style,color=color or C['borda'])

def brd(color=None):
    s=sd(color); return Border(left=s,right=s,top=s,bottom=s)

def w(ws,r,c,val,bold=False,size=10,color=None,bg=None,
      h='left',v='center',wrap=False,b=None,italic=False,fmt=None):
    cell=ws.cell(row=r,column=c)
    cell.value=val
    cell.font=Font(name='Calibri',bold=bold,size=size,
                   color=color or C['preto'],italic=italic)
    cell.alignment=Alignment(horizontal=h,vertical=v,wrap_text=wrap)
    if bg: cell.fill=PatternFill('solid',fgColor=bg)
    if b:  cell.border=b
    if fmt: cell.number_format=fmt
    return cell

def merge(ws,r1,c1,r2,c2):
    ws.merge_cells(start_row=r1,start_column=c1,end_row=r2,end_column=c2)

def hhmm(h):
    if h is None or h=='': return ''
    try:
        h=float(str(h).replace('h','').replace(':00',''))
        hh=int(h); mm=round((h-hh)*60)
        return f'{hh:02d}:{mm:02d}'
    except: return str(h)

def gerar(dados, outfile):
    wb=Workbook(); ws=wb.active; ws.title='Cronograma'

    # Larguras
    larguras={'A':8,'B':36,'C':12,'D':8,'E':8,'F':26,'G':13,'H':16,'I':10,'J':10}
    for col,w_ in larguras.items():
        ws.column_dimensions[col].width=w_

    curso=dados.get('curso','')
    label=dados.get('label',curso)
    coord=dados.get('coord','Nuno da Cunha Ferreira')
    acao=dados.get('acao','')
    n_form=dados.get('n_form','')
    mods=dados.get('modulos',[])
    conducao=dados.get('conducao',[])
    regra=dados.get('regra','')
    h_conducao=dados.get('h_conducao',14)

    r=1

    # L1 — Instituto
    ws.row_dimensions[r].height=42
    w(ws,r,1,'instituto31  ·  ITR — Formação, Saúde e Consultoria, Lda.  ·  NIPC 515285471',
      bold=True,size=13,color=C['branco'],bg=C['preto'],h='center',b=brd(C['preto']))
    merge(ws,r,1,r,10); r+=1

    # L2 — Curso
    ws.row_dimensions[r].height=22
    w(ws,r,1,'Curso',bold=True,size=9,color=C['cinza3'],bg=C['bege2'],h='center',b=brd())
    w(ws,r,2,f'{label}  —  {curso}',bold=True,size=11,bg=C['branco'],b=brd())
    merge(ws,r,2,r,10); r+=1

    # L3 — Coordenador + acção + formandos
    ws.row_dimensions[r].height=20
    w(ws,r,1,'Coordenador',bold=True,size=9,color=C['cinza3'],bg=C['bege2'],h='center',b=brd())
    w(ws,r,2,coord,size=10,bg=C['branco'],b=brd()); merge(ws,r,2,r,4)
    w(ws,r,5,'Nº Acção',bold=True,size=9,color=C['cinza3'],bg=C['bege2'],h='center',b=brd())
    w(ws,r,6,acao,size=10,bg=C['branco'],b=brd()); merge(ws,r,6,r,7)
    w(ws,r,8,'Formandos',bold=True,size=9,color=C['cinza3'],bg=C['bege2'],h='center',b=brd())
    w(ws,r,9,n_form,size=10,bg=C['branco'],h='center',b=brd())
    r+=1; ws.row_dimensions[r].height=6; r+=1

    # L5 — Cabeçalho colunas
    ws.row_dimensions[r].height=44
    hdrs=['Sigla','Módulo','Data','Das','Às','Formador','NIF','Modalidade','Horas','Total\nMódulo']
    for ci,h_ in enumerate(hdrs,1):
        w(ws,r,ci,h_,bold=True,size=10,color=C['branco'],bg=C['cinza1'],
          h='center',v='center',wrap=True,b=brd(C['cinza1']))
    r+=1

    # Separador módulos
    ws.row_dimensions[r].height=16
    w(ws,r,1,f'{label}  ·  Sessões por Módulo',
      bold=True,size=9,color=C['ouro'],bg=C['sep'],h='left',b=brd(C['ouro']))
    merge(ws,r,1,r,10); r+=1

    total_sinc=0; total_assinc=0

    for mod in mods:
        sessoes=mod.get('sessoes',[])
        h_mod=mod.get('h_sinc',mod.get('h',0))+(mod.get('h_assinc',0) or 0)

        if not sessoes:
            # Sem sessões — linha simples
            ws.row_dimensions[r].height=17
            fds=mod.get('formadores',[{'nome':mod.get('formador',''),'nif':'','carta':''}])
            nome_f=fds[0].get('nome','') if fds else ''
            nif_f=fds[0].get('nif','') if fds else ''
            bg=C['ouro_bg']
            w(ws,r,1,mod['cod'],bold=True,size=10,color=C['ouro'],bg=bg,h='center',b=brd())
            w(ws,r,2,mod.get('nome',''),size=10,bg=bg,b=brd())
            w(ws,r,3,'',bg=bg,b=brd()); w(ws,r,4,'',bg=bg,b=brd()); w(ws,r,5,'',bg=bg,b=brd())
            w(ws,r,6,nome_f,size=10,color=C['cinza3'],bg=bg,b=brd())
            w(ws,r,7,nif_f,size=9,color=C['cinza3'],bg=bg,h='center',b=brd())
            w(ws,r,8,'',bg=bg,b=brd())
            w(ws,r,9,hhmm(h_mod),bold=True,size=10,color=C['ouro'],bg=bg,h='center',b=brd())
            w(ws,r,10,hhmm(h_mod),bold=True,size=10,color=C['ouro'],bg=bg,h='center',b=brd())
            total_sinc+=h_mod; r+=1
        else:
            start_r=r
            for si,s in enumerate(sessoes):
                ws.row_dimensions[r].height=17
                bg=C['ouro_bg'] if si%2==0 else C['bege1']
                is_assinc=(s.get('modal','')=='Assíncrona')
                h_s=float(str(s.get('h',0)).replace('h',''))
                if is_assinc: total_assinc+=h_s
                else: total_sinc+=h_s

                w(ws,r,1,mod['cod'] if si==0 else None,bold=True,size=10,
                  color=C['ouro'],bg=C['ouro_bg'],h='center',b=brd())
                w(ws,r,2,mod.get('nome','') if si==0 else None,size=10,bg=bg,b=brd())
                w(ws,r,3,s.get('data',''),size=10,bg=bg,h='center',b=brd())
                w(ws,r,4,s.get('das',''),size=10,bg=bg,h='center',b=brd())
                w(ws,r,5,s.get('ate',s.get('as','')),size=10,bg=bg,h='center',b=brd())
                w(ws,r,6,s.get('formador',''),size=10,bg=bg,b=brd())
                w(ws,r,7,s.get('nif',''),size=9,color=C['cinza3'],bg=bg,h='center',b=brd())
                w(ws,r,8,s.get('modal',''),size=10,bg=bg,h='center',b=brd())
                w(ws,r,9,hhmm(h_s),bold=True,size=10,color=C['ouro'],bg=bg,h='center',b=brd())
                # Total do módulo só na primeira linha
                w(ws,r,10,hhmm(h_mod) if si==0 else None,
                  bold=True,size=10,color=C['ouro'],bg=C['ouro_bg'],h='center',b=brd())
                r+=1

            if len(sessoes)>1:
                merge(ws,start_r,1,r-1,1)
                merge(ws,start_r,2,r-1,2)
                merge(ws,start_r,10,r-1,10)

    # Subtotal
    ws.row_dimensions[r].height=16
    w(ws,r,1,'Total Módulos Teóricos',bold=True,size=9,color=C['cinza2'],
      bg=C['bege2'],h='right',b=brd(C['borda']))
    merge(ws,r,1,r,8)
    w(ws,r,9,hhmm(total_sinc+total_assinc),bold=True,size=10,
      bg=C['bege2'],h='center',b=brd(C['borda']))
    w(ws,r,10,hhmm(total_sinc+total_assinc),bold=True,size=10,
      bg=C['bege2'],h='center',b=brd(C['borda']))
    r+=2

    # Condução individual
    total_cond=0
    if conducao:
        mod_cod='M12' if 'FIA' in label else 'M6'
        desc='Condução Individual em Veículo Pesado' if 'FIA' in label \
             else 'Condução Individual de Veículo Descaracterizado'

        ws.row_dimensions[r].height=16
        w(ws,r,1,f'{mod_cod}  ·  Condução Individual  ·  {h_conducao}h  ·  Sempre presencial',
          bold=True,size=9,color=C['branco'],bg=C['ouro'],h='left',b=brd(C['ouro']))
        merge(ws,r,1,r,10); r+=1

        hdrs_c=['Sigla','Módulo','Data','Das','Às','Formador','NIF','Matrícula','NIF Formando','Local']
        ws.row_dimensions[r].height=28
        for ci,h_ in enumerate(hdrs_c,1):
            w(ws,r,ci,h_,bold=True,size=9,color=C['branco'],bg=C['ouro'],
              h='center',v='center',wrap=True,b=brd(C['ouro']))
        r+=1

        for li,linha in enumerate(conducao):
            ws.row_dimensions[r].height=17
            bg=C['pratica'] if li%2==0 else C['bege1']
            vals=[mod_cod,desc,
                  linha.get('data',''),linha.get('das',''),linha.get('ate',''),
                  linha.get('formador',''),linha.get('nif',''),
                  linha.get('matricula',''),linha.get('nif_formando',''),
                  linha.get('local','Guimarães')]
            for ci,val in enumerate(vals,1):
                w(ws,r,ci,val,bold=(ci==1),size=10 if ci>1 else 10,
                  color=C['ouro'] if ci==1 else C['preto'],
                  bg=bg,h='left' if ci==2 else 'center',b=brd())
            total_cond+=float(linha.get('h',2))
            r+=1

        ws.row_dimensions[r].height=16
        w(ws,r,1,f'Total {mod_cod}',bold=True,size=9,color=C['cinza2'],
          bg=C['bege2'],h='right',b=brd(C['borda']))
        merge(ws,r,1,r,8)
        w(ws,r,9,hhmm(total_cond),bold=True,size=10,bg=C['bege2'],h='center',b=brd(C['borda']))
        w(ws,r,10,hhmm(total_cond),bold=True,size=10,bg=C['bege2'],h='center',b=brd(C['borda']))
        r+=2

    # Total geral
    ws.row_dimensions[r].height=22
    h_tot=total_sinc+total_assinc+total_cond
    w(ws,r,1,'TOTAL GERAL',bold=True,size=11,color=C['branco'],
      bg=C['preto'],h='right',b=brd(C['preto']))
    merge(ws,r,1,r,8)
    w(ws,r,9,hhmm(h_tot),bold=True,size=11,color=C['branco'],bg=C['preto'],h='center',b=brd(C['preto']))
    w(ws,r,10,hhmm(h_tot),bold=True,size=11,color=C['branco'],bg=C['preto'],h='center',b=brd(C['preto']))
    r+=2

    # Nota rodapé
    ws.row_dimensions[r].height=28
    w(ws,r,1,regra,size=9,color=C['cinza3'],bg=C['bege1'],
      wrap=True,h='left',v='center',italic=True,b=brd(C['borda']))
    merge(ws,r,1,r,10)

    ws.freeze_panes='A6'
    wb.save(outfile)
    if isinstance(outfile, str):
        print(f'✅ {outfile}')

if __name__=='__main__':
    if len(sys.argv)<3:
        print('Uso: python3 gerar_crono_turma.py dados.json output.xlsx')
        sys.exit(1)
    with open(sys.argv[1],encoding='utf-8') as f:
        dados=json.load(f)
    gerar(dados,sys.argv[2])
