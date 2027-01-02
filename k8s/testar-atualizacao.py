#!/usr/bin/env python3
"""Roda implantar.sh <versão> com acessos contínuos ao site e conta as falhas.

Uso: k8s/testar-atualizacao.py v2
Falha = erro de conexão, tempo esgotado (10 s) ou resposta diferente de 200.
"""
import collections
import http.client
import os
import pathlib
import re
import ssl
import subprocess
import sys
import threading
import time

HOST = "biblio.localhost"
DEPOIS = 28  # segundos extras, para incluir o encerramento dos pods antigos
if len(sys.argv) != 2:
    sys.exit(__doc__)
os.environ.setdefault("KUBECONFIG", str(pathlib.Path.home() / ".kube/config"))
cert = subprocess.check_output(
    ["kubectl", "-n", "biblio", "get", "secret", "biblio-tls",
     "-o", r'go-template={{index .data "tls.crt" | base64decode}}'], text=True)
ctx = ssl.create_default_context(cadata=cert)

fim = threading.Event()
trava = threading.Lock()
total = collections.Counter()
falhas = []
tempos = []
pods = set()


def pedir(tipo, caminho, cookie=""):
    inicio = time.time()
    corpo = ""
    try:
        c = http.client.HTTPSConnection(HOST, timeout=10, context=ctx)
        c.request("GET", caminho, headers={"Cookie": cookie} if cookie else {})
        r = c.getresponse()
        corpo = r.read().decode("utf-8", "replace")
        novo = re.search(r"biblio_pod=([^;]+)", r.getheader("set-cookie") or "")
        erro = None if r.status == 200 else f"HTTP {r.status}"
        c.close()
    except Exception as e:
        novo, erro = None, f"{type(e).__name__}: {e}"
    with trava:
        total[tipo] += 1
        tempos.append(time.time() - inicio)
        if novo:
            pods.add(novo[1])
        if erro:
            falhas.append((time.strftime("%H:%M:%S"), tipo, caminho, erro))
    return corpo, (f"biblio_pod={novo[1]}" if novo else cookie)


def visitas_novas():
    """Cada acesso é um visitante sem cookie: passa por todos os pods."""
    while not fim.is_set():
        pedir("página (visitante novo)", "/livro/1")
        fim.wait(0.2)


def navegador():
    """Abre a página e os arquivos dela, guardando o cookie de afinidade."""
    cookie = ""
    while not fim.is_set():
        html, cookie = pedir("página (navegador)", "/", cookie)
        for a in sorted(set(re.findall(r'/_next/static/[^"\\ ]+\.(?:js|css)', html))):
            _, cookie = pedir("arquivo estático (navegador)", a, cookie)
        fim.wait(0.5)


threads = [threading.Thread(target=f) for f in (visitas_novas, visitas_novas, navegador)]
for t in threads:
    t.start()
try:
    time.sleep(3)
    inicio = time.time()
    rc = subprocess.run([str(pathlib.Path(__file__).with_name("implantar.sh")), sys.argv[1]],
                        stdout=subprocess.DEVNULL).returncode
    duracao = time.time() - inicio
    time.sleep(DEPOIS)
finally:
    fim.set()
    for t in threads:
        t.join()

tempos.sort()
print(f"implantar.sh {sys.argv[1]}: código {rc}, {duracao:.0f} s")
for tipo, n in total.items():
    print(f"  {n:5d} pedidos - {tipo}")
print(f"  pods que atenderam: {len(pods)}")
print(f"  tempo de resposta: mediana {tempos[len(tempos)//2]*1000:.0f} ms, máximo {tempos[-1]*1000:.0f} ms")
print(f"  FALHAS: {len(falhas)}")
for f in falhas[:20]:
    print("   ", *f)
sys.exit(1 if falhas or rc else 0)
