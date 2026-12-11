#!/usr/bin/env python3
"""Publicar uma nova versão do Arrancada 3D.
Uso:  python3 publicar.py 3.3 "O que mudou nesta versão"
Gera/atualiza version.json (lista de arquivos com tamanho e SHA-256) e grava o número da versão dentro do jogo.
Depois envie a pasta inteira para o seu servidor https (GitHub Pages, Netlify, seu site...).
Quem apertar ATUALIZAR no jogo baixa só os arquivos que mudaram."""
import sys,os,re,json,hashlib,time
raiz=os.path.dirname(os.path.abspath(__file__))
if len(sys.argv)<2:sys.exit(__doc__)
ver=sys.argv[1];notas=sys.argv[2] if len(sys.argv)>2 else ''
html=os.path.join(raiz,'Arrancada_3D.html');t=open(html,encoding='utf-8').read()
t2,n=re.subn(r'window\.APP_VER="[^"]*"','window.APP_VER="%s"'%ver,t,count=1)
if n!=1:sys.exit('APP_VER não encontrado no HTML')
open(html,'w',encoding='utf-8').write(t2)
IGN={'publicar.py','version.json','sw.js','LEIA-ME_PUBLICAR.txt'};IGND={'launcher_pc','.git','__pycache__','android_ios'}
files=[]
for d,ds,fs in os.walk(raiz):
    ds[:]=[x for x in ds if x not in IGND]
    for fn in sorted(fs):
        p=os.path.relpath(os.path.join(d,fn),raiz).replace(os.sep,'/')
        if p in IGN or fn.startswith('.'):continue
        b=open(os.path.join(raiz,p),'rb').read()
        files.append({'p':p,'s':len(b),'h':hashlib.sha256(b).hexdigest()})
files.sort(key=lambda f:f['p'])
v={'version':ver,'date':time.strftime('%Y-%m-%d'),'notes':notas,'index':'Arrancada_3D.html','files':files,
   'ext':['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js']}
json.dump(v,open(os.path.join(raiz,'version.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
print('Versão',ver,'publicada localmente:',len(files),'arquivos,',round(sum(f['s'] for f in files)/1048576,1),'MB. Envie a pasta ao servidor.')
