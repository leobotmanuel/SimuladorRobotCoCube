#!/usr/bin/env python3
# Simulador web del robot CoCube · Copyright (C) 2026 Manuel Hidalgo · Club Robótica Granada
# SPDX-License-Identifier: CC-BY-NC-ND-4.0
"""Crea fuentes/tutorial-cocube.elpx a partir de contenidos.py.

  python3 crear_tutorial.py plantillas.json ../docs/tutorial/content/resources ../salida.elpx
El resultado es un proyecto mínimo; al pasarlo por eXeLearning (abrir y guardar, o su línea de
comandos) queda completo, con el estilo y las páginas ya generadas."""
import json, re, sys, zipfile, os, urllib.parse
from contenidos import PAGINAS, T, VF, REL, ORD, FORM

TS = "20261230120000"
B36 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
n = 0
def nid(p):
    global n; n += 1; v, s = n, ""
    while v: s = B36[v % 36] + s; v //= 36
    return TS + p + s.rjust(5, "0")
def cd(s): return "<![CDATA[" + s.replace("]]>", "]]]]><![CDATA[>") + "]]>"
def esc(s): return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

PL = json.load(open(sys.argv[1], encoding="utf8"))
PIDS = {p[0]: nid("P") for p in PAGINAS}

def js_escape(s): return urllib.parse.quote(s, safe="@*_+-./")
def comp(tipo, d, iid):
    if tipo == T:
        for k, v in PIDS.items(): d = d.replace(f'exe-node:{k}"', f'exe-node:{v}"')
        d = d.strip()
        return (f'<div class="exe-text-template"><div class="textIdeviceContent"><div class="exe-text-activity"><div><div class="exe-text">{d}</div></div></div></div></div>',
                {"ideviceId": iid, "textInfoDurationInput": "", "textInfoParticipantsInput": "", "textInfoDurationTextInput": "Duración", "textInfoParticipantsTextInput": "Agrupamiento", "textTextarea": f'<div class="exe-text">{d}</div>'})
    h, j = PL[tipo]["html"], json.loads(json.dumps(PL[tipo]["json"]))
    old = PL[tipo]["id"]; h = h.replace(old, iid)
    h = re.sub(r'data-evaluationid="[^"]*"', 'data-evaluationid=""', h)
    ins, items = d
    if tipo == VF:
        j.update(id=iid, eXeGameInstructions=ins, isTest=False, percentageQuestions=100, evaluation=False, evaluationID="", isScorm=0,
                 questionsGame=[{"question": f"<p>{q}</p>", "feedback": f"<p>{f}</p>", "suggestion": "", "solution": s} for q, s, f in items])
        h = re.sub(r'(<div class="TOFP-instructions">).*?(</div>)', lambda m: m[1] + ins + m[2], h, flags=re.S)
    elif tipo == FORM:
        j.update(id=iid, ideviceId=iid, eXeFormInstructions=ins, evaluation=False, evaluationID="", isScorm=0, questionsRandom=False,
                 questionsData=[{"activityType": "selection", "selectionType": "single", "baseText": f"<p>{q}</p>", "answers": [[a.startswith("*"), a.lstrip("*")] for a in r]} for q, r in items])
        j["msgs"]["msgYouScore"] = "Tu puntuación"; j["msgs"]["msgWeight"] = "Peso"
        h = re.sub(r'(<div class="form-instructions">).*?(</div>)', lambda m: m[1] + ins + m[2], h, count=1, flags=re.S)
    elif tipo == ORD:
        j.update(id=iid, main="sl" + iid, instructions=ins, options=items, evaluation=False, evaluationID="", rightText="¡Correcto!", wrongText="No es ese orden. La respuesta correcta es:")
        h = re.sub(r'(<div class="exe-sortableList-instructions">).*?(</div>)', lambda m: m[1] + ins + m[2], h, flags=re.S)
        h = re.sub(r'(<ul class="exe-sortableList-list">).*?(</ul>)', lambda m: m[1] + "".join(f"<li>{esc(x)}</li>" for x in items) + m[2], h, flags=re.S)
        h = h.replace("Correcto!", "¡Correcto!").replace("Lo siento... La respuesta correcta es:", "No es ese orden. La respuesta correcta es:")
    elif tipo == REL:
        g = PL[tipo]["game"]; g = json.loads(json.dumps(g)); base = dict(g["cardsGame"][0], url="", alt="", audio="", urlBk="", audioBk="", author="")
        g.update(id=iid, instructions=ins, evaluation=False, evaluationID="", isScorm=0, percentajeCards=100,
                 cardsGame=[dict(base, eText=js_escape(a), eTextBk=js_escape(b), color="#000000", colorBk="#000000", backcolor="#dbe9ff", backcolorBk="#fff1d6") for a, b in items])
        data = json.dumps(g, ensure_ascii=False).replace("<", "\\u003c")
        h = (f'<div class="relaciona-IDevice"><div class="relaciona-instructions gameQP-instructions">{ins}</div>'
             f'<div class="relaciona-DataGame js-hidden">{data}</div>'
             f'<div class="game-evaluation-ids js-hidden" data-id="{iid}" data-evaluationid=""></div>'
             '<div class="relaciona-bns js-hidden">Su navegador no es compatible con esta herramienta</div></div>')
        j = {"ideviceId": iid}
    return h, j

def props(tag, d): return "".join(f"<{tag}><key>{k}</key><value>{esc(v)}</value></{tag}>" for k, v in d.items())
CSS = """<style>
.cc-lead{font-size:1.15em}
.cc-btn a{display:inline-block;background:#0b5cad;color:#fff!important;padding:.7em 1.2em;border-radius:8px;text-decoration:none;font-weight:600}
.cc-btn a:hover,.cc-btn a:focus{background:#083f78}
.cc-fig{margin:1.2em 0;text-align:center}.cc-fig img{border-radius:8px}.cc-fig figcaption{font-size:.9em;color:#4a5568;margin-top:.4em}
.cc-tabla,.cc-ficha{width:100%;border-collapse:collapse;margin:1em 0}.cc-tabla th,.cc-tabla td,.cc-ficha th,.cc-ficha td{border:1px solid #cbd5e0;padding:.55em .7em;text-align:left;vertical-align:top}
.cc-tabla thead th{background:#14213d;color:#fff}.cc-ficha th{background:#e8f1fb;white-space:nowrap}
.cc-nota{background:#fff7e0;border:1px solid #f0cf7a;border-radius:8px;padding:.8em 1em;margin:1em 0}
.cc-orden{background:#0e1626;color:#dbe6ff;border-radius:8px;padding:.6em 1em;font-family:Consolas,monospace;margin:.5em 0}
.cc-reto{border:1px solid #cbd5e0;border-radius:8px;padding:.6em 1em;margin:.8em 0}.cc-b{background:#effaf3}.cc-m{background:#fffbea}.cc-e{background:#fdf1f1}
.cc-pista{margin:.6em 0;background:#fff;border:1px dashed #94a3b8;border-radius:8px;padding:.5em .9em}.cc-pista summary{cursor:pointer;font-weight:600;color:#0b5cad}
.cc-pista pre{white-space:pre-wrap;background:#f6f8fb;padding:.8em;border-radius:6px}
.cc-dl dt{font-weight:700;margin-top:.7em}.cc-dl dd{margin:0 0 0 1em}
kbd{background:#eef2f7;border:1px solid #b6c2d1;border-radius:4px;padding:.1em .45em;font-family:inherit;color:#111}
@media(max-width:640px){.cc-tabla{display:block;overflow-x:auto}.cc-ficha,.cc-ficha tbody,.cc-ficha tr,.cc-ficha th,.cc-ficha td{display:block;width:auto}}
</style>
<script>
/* Si el tutorial se abre junto al simulador fuera de GitHub (en el ordenador o en un servidor del centro),
   los botones abren ese simulador y no el publicado. */
document.addEventListener("DOMContentLoaded",function(){
  if(location.host==="leobotmanuel.github.io"||!/\\/tutorial\\/(html\\/)?[^\\/]*$/.test(location.pathname))return;
  var web="https://leobotmanuel.github.io/SimuladorRobotCoCube/",base=/\\/html\\/[^\\/]*$/.test(location.pathname)?"../../":"../";
  document.querySelectorAll('a[href^="'+web+'"]').forEach(function(a){a.href=base+"index.html"+a.getAttribute("href").slice(web.length);});
});
</script>"""
meta = {"pp_title": "CoCube en la Luna · Tutorial del simulador", "pp_subtitle": "Misiones, pinza y una cámara que aprende", "pp_author": "Manuel Hidalgo · Club Robótica Granada",
  "pp_description": "Tutorial con diez actividades y un reto final para manejar el simulador web del robot CoCube en Secundaria y Bachillerato.",
  "pp_lang": "es", "pp_theme": "flux", "pp_license": "creative commons: attribution - non derived work - non commercial 4.0", "pp_licenseUrl": "https://creativecommons.org/licenses/by-nc-nd/4.0/",
  "pp_addExeLink": "true", "pp_addPagination": "false", "pp_addSearchBox": "true", "pp_addAccessibilityToolbar": "true", "pp_addMathJax": "true", "exportSource": "true", "pp_extraHeadContent": CSS}
x = ['<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE ode SYSTEM "content.dtd">\n<ode xmlns="http://www.intef.es/xsd/ode" version="2.0">',
  "<userPreferences><userPreference><key>theme</key><value>flux</value></userPreference></userPreferences>",
  "<odeResources>" + props("odeResource", {"odeId": nid("O"), "odeVersionId": nid("V"), "exe_version": "3.0"}) + "</odeResources>",
  "<odeProperties>" + props("odeProperty", meta) + "</odeProperties><odeNavStructures>"]
orden = {}
for pid, padre, titulo, bloques in PAGINAS:
    orden[padre] = orden.get(padre, -1) + 1; P = PIDS[pid]
    x.append(f"<odeNavStructure><odePageId>{P}</odePageId><odeParentPageId>{PIDS.get(padre, '')}</odeParentPageId><pageName>{esc(titulo)}</pageName><odeNavStructureOrder>{orden[padre]}</odeNavStructureOrder>"
             "<odeNavStructureProperties>" + props("odeNavStructureProperty", {"titlePage": titulo, "titleNode": titulo, "visibility": "true"}) + "</odeNavStructureProperties><odePagStructures>")
    for i, (bt, ico, tipo, d) in enumerate(bloques):
        b, iid = nid("B"), nid("I"); h, j = comp(tipo, d, iid)
        x.append(f"<odePagStructure><odePageId>{P}</odePageId><odeBlockId>{b}</odeBlockId><blockName>{esc(bt)}</blockName><iconName>{ico}</iconName><odePagStructureOrder>{i}</odePagStructureOrder>"
                 "<odePagStructureProperties>" + props("odePagStructureProperty", {"visibility": "true", "teacherOnly": "false", "allowToggle": "true", "minimized": "false", "cssClass": ""}) + "</odePagStructureProperties>"
                 f"<odeComponents><odeComponent><odePageId>{P}</odePageId><odeBlockId>{b}</odeBlockId><odeIdeviceId>{iid}</odeIdeviceId><odeIdeviceTypeName>{tipo}</odeIdeviceTypeName>"
                 f"<htmlView>{cd(h)}</htmlView><jsonProperties>{cd(json.dumps(j, ensure_ascii=False))}</jsonProperties><odeComponentsOrder>0</odeComponentsOrder>"
                 "<odeComponentsProperties><odeComponentsProperty><key>visibility</key><value>true</value></odeComponentsProperty></odeComponentsProperties></odeComponent></odeComponents></odePagStructure>")
    x.append("</odePagStructures></odeNavStructure>")
x.append("</odeNavStructures></ode>")
xml = "\n".join(x)
with zipfile.ZipFile(sys.argv[3], "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("content.xml", xml)
    for f in sorted(os.listdir(sys.argv[2])):
        if f"/{f}" in xml: z.write(os.path.join(sys.argv[2], f), "content/resources/" + f)
print(len(PAGINAS), "páginas,", sum(len(p[3]) for p in PAGINAS), "bloques")
