// Simulador web del robot CoCube · Copyright (C) 2026 Manuel Hidalgo · Club Robótica Granada
// SPDX-License-Identifier: CC-BY-NC-ND-4.0
// =====================================================================
//  Escenas preparadas para el tutorial, velocidad de simulación y descargas
//  Una escena se abre con  index.html?escena=<nombre>
// =====================================================================
"use strict";

const ESCENAS = {
  paseo: { titulo: "Actividad 1 · Primer paseo", lista: "lugar" },
  coordenadas: { titulo: "Actividad 2 · Coordenadas", lista: "xy" },
  ordenes: { titulo: "Actividad 3 · Habla con el robot", lista: "lugar", orden: "El CoCube 1 explora el cráter Shackleton y vuelve a la base" },
  pinza: { titulo: "Actividad 4 · Recoge y entrega", lista: "obj", pinza: [1],
    objetos: [["muestra", "rojo", 180, 250], ["objeto", "cian", 200, 350]], orden: "El CoCube 1 recoge la muestra roja y la lleva a la base" },
  equipo: { titulo: "Actividad 5 · Trabajo en equipo", lista: "obj", pinza: [1, 2],
    objetos: [["muestra", "rojo", 180, 240], ["muestra", "magenta", 330, 225], ["muestra", "cian", 180, 60], ["objeto", "rojo", 440, 230], ["objeto", "magenta", 270, 355], ["objeto", "cian", 60, 180]],
    orden: "Los CoCube 1 y 2 recogen todas las muestras y las llevan a la base" },
  ensenar: { titulo: "Actividad 6 · Enseña a la cámara", lista: "cam", camara: [1], modelo: [], pose: { 1: [170, 250, 0] } },
  clasificar: { titulo: "Actividad 7 · Clasifica los residuos", lista: "cam", camara: [1], pinza: [1], modelo: [["residuo", "lata"], ["residuo", "botella"], ["residuo", "carton"]],
    objetos: [["residuo", "lata", 190, 240], ["residuo", "botella", 325, 210], ["residuo", "carton", 180, 60], ["muestra", "rojo", 180, 350]],
    orden: "El CoCube 1 clasifica con la cámara los residuos y los lleva al depósito de reciclaje" },
  pareja: { titulo: "Actividad 7 · Uno busca y otro recoge", lista: "cam", camara: [1], pinza: [2], modelo: [["residuo", "lata"], ["residuo", "botella"], ["residuo", "carton"], ["muestra", "rojo"]],
    objetos: [["residuo", "lata", 190, 240], ["residuo", "botella", 440, 230], ["residuo", "carton", 180, 60], ["muestra", "rojo", 180, 350]],
    orden: "El CoCube 1 busca con la cámara los residuos y el CoCube 2 los lleva al depósito de reciclaje" },
  desconocido: { titulo: "Actividad 7 · ¿Y esto qué es?", lista: "cam", camara: [1], pinza: [2], modelo: [["residuo", "lata"]],
    objetos: [["residuo", "lata", 190, 240], ["muestra", "magenta", 180, 60], ["residuo", "carton", 440, 230]],
    orden: "El CoCube 1 busca con la cámara objetos desconocidos y el CoCube 2 los lleva a la base" },
  luz: { titulo: "Actividad 8 · ¿Y si cambia la luz?", lista: "cam", camara: [1], pose: { 1: [170, 250, 0] }, objetos: [["muestra", "rojo", 230, 250]],
    modelo: [["muestra", "rojo"], ["muestra", "magenta"], ["muestra", "cian"], ["objeto", "rojo"], ["objeto", "magenta"], ["objeto", "cian"]] },
  matriz: { titulo: "Actividad 9 · Examina tu modelo", lista: "cam", camara: [1], pose: { 1: [170, 250, 0] },
    modelo: [["muestra", "rojo"], ["muestra", "magenta"], ["muestra", "cian"], ["residuo", "lata"], ["residuo", "botella"], ["residuo", "carton"]] },
  geometria: { titulo: "Actividad 10 · De la imagen al mapa", lista: "cam", camara: [1], pose: { 1: [170, 250, 0] },
    modelo: [["objeto", "rojo"], ["residuo", "lata"], ["residuo", "botella"]], objetos: [["objeto", "rojo", 242, 250], ["residuo", "lata", 262, 278], ["residuo", "botella", 292, 220]] },
  reto: { titulo: "Reto final · Artemis limpia", lista: "cam", modelo: [],
    objetos: [["residuo", "lata", 190, 240], ["residuo", "botella", 440, 230], ["residuo", "carton", 60, 180], ["muestra", "rojo", 180, 60], ["muestra", "magenta", 330, 225], ["muestra", "cian", 180, 350]] },
};

const Extras = {
  datos: [],
  download(name, text, type) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff".repeat(type.includes("csv") ? 1 : 0) + text], { type }));
    a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },
  escena(k) {
    const e = ESCENAS[k]; if (!e) return;
    state.objects = []; state.trails = {}; state.drawGrip = {}; Camara.mounted = {};
    for (const t of Object.keys(DRAW)) showKind(t);
    for (const i of e.pinza || []) state.drawGrip[i] = true;
    for (const i of e.camara || []) Camara.mounted[i] = true;
    for (const [i, [x, y, yaw]] of Object.entries(e.pose || {})) { const r = Sim.get(+i); if (r) Object.assign(r, { x, y, yaw }); }
    for (const [t, c, x, y] of e.objetos || []) addObject(x, y, "", t, c, true);
    Camara.setLuz("sol");
    // las escenas con cámara traen su propio aprendizaje; las demás no tocan lo que ya sabía
    if (e.modelo) { Camara.modelo = []; if (e.modelo.length) Camara.trainKinds(e.modelo); else Camara.saveModel(); }
    if (e.lista) { chipTab = e.lista; renderChips(); }
    if (e.orden) $("#ai-text").value = e.orden;
    renderObjects(); gripDrawIds = ""; Camara.renderPanel();
    $("#scene").classList.remove("hidden"); $("#scene b").textContent = e.titulo;
    log(`🎬 Escena preparada: ${e.titulo}`);
  },
  init() {
    for (const b of document.querySelectorAll("#sim-speed button")) b.onclick = () => {
      state.simSpeed = +b.dataset.v;
      for (const q of document.querySelectorAll("#sim-speed button")) { q.classList.toggle("on", q === b); q.setAttribute("aria-pressed", q === b); }
    };
    if (!state.demo) $("#sim-speed").classList.add("hidden");
    // datos para la hoja de cálculo: una fila por robot cada medio segundo simulado
    let last = -1;
    setInterval(() => {
      const t = state.demo ? Sim.time : (Date.now() - state.t0) / 1000;
      if (t - last < 0.5) return; last = t;
      for (const r of state.demo ? Sim.robots : state.robots) {
        const o = state.objects.find((q) => q.carried === r.id);
        this.datos.push([t, r.id, r.x, r.y, r.yaw, r.status, o ? o.nombre : ""]);
      }
      if (this.datos.length > 20000) this.datos.splice(0, 2000);
    }, 100);
    const num = (v) => v.toFixed(1).replace(".", ","), txt = (v) => '"' + String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""') + '"';
    $("#csv").onclick = () => this.download("datos-mision.csv", "tiempo_s;cocube;x;y;angulo;estado;lleva\n" +
      this.datos.map(([t, id, x, y, a, e, o]) => [num(t), id, num(x), num(y), num(a), txt(e), txt(o)].join(";")).join("\n"), "text/csv;charset=utf-8");
    $("#log-save").onclick = () => this.download("registro-mision.txt",
      [...$("#log").children].map((d) => d.querySelector("time").textContent + "  " + d.lastChild.textContent).join("\n"), "text/plain;charset=utf-8");
    $("#exam-close").onclick = () => $("#exam").close();
    $("#scene button").onclick = () => $("#scene").classList.add("hidden");
    const k = new URLSearchParams(location.search).get("escena");
    if (k && Object.hasOwn(ESCENAS, k)) setTimeout(() => this.escena(k), 300);
  },
};
