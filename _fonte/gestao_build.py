import os
s=open('/home/claude/site/gestao/app.html').read().replace('/*OLDCSS*/',open('/home/claude/site/gestao/_old.css').read())
os.makedirs('/home/claude/site/gestao/dist',exist_ok=True)
open('/home/claude/site/gestao/dist/index.html','w').write(s)
open('/home/claude/site/gestao/dist/robots.txt','w').write('User-agent: *\nDisallow: /\n')
print(len(s))
import shutil
shutil.copy('/home/claude/site/gestao/psidocs.js','/home/claude/site/gestao/dist/psidocs.js')
os.makedirs('/home/claude/site/gestao/dist/modelos',exist_ok=True)
U='/mnt/user-data/uploads/Dropbox/instituto31/'
for f in ['psi_relatorio.docx','psi_certificado.docx','psi_consentimento.docx']: shutil.copy(U+f,'/home/claude/site/gestao/dist/modelos/'+f)
shutil.copy('/home/claude/psi/psi_certificado_2via.docx','/home/claude/site/gestao/dist/modelos/psi_certificado_2via.docx')
# Formação (turmas, cronograma, dossier): cursos da app de abril + gerador em Python (Pyodide)
f=open('/home/claude/site/gestao/formacao.js').read().replace('/*CURSOS*/',open('/home/claude/site/gestao/cursos.js').read().replace('const ','var '))
open('/home/claude/site/gestao/dist/formacao.js','w').write(f)
os.makedirs('/home/claude/site/gestao/dist/py',exist_ok=True)
for x in [y for y in os.listdir('/home/claude/site/gestao/py') if not y.startswith('__') and y!='gerar_docs_dossier.py']: shutil.copy('/home/claude/site/gestao/py/'+x,'/home/claude/site/gestao/dist/py/'+x)
shutil.copy('/home/claude/site/gestao/ocr.js','/home/claude/site/gestao/dist/ocr.js')
shutil.copy('/home/claude/site/gestao/numeros.js','/home/claude/site/gestao/dist/numeros.js')
