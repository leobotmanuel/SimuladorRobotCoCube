// Simulador web del robot CoCube · Copyright (C) 2026 Manuel Hidalgo · Club Robótica Granada
// SPDX-License-Identifier: CC-BY-NC-ND-4.0
// =====================================================================
//  Módulo de cámara del CoCube (simulado)
//  · Modo COLOR: como «Blob Detect»: caja (x, y, ancho, alto en %) y etiqueta de color.
//  · Modo APRENDIZAJE: reconoce lo que se le ha enseñado antes. Es un clasificador de verdad
//    (k vecinos más próximos) sobre 6 características medidas con ruido y afectadas por la luz.
//  El módulo real no da la posición en el modo de aprendizaje; aquí se dan juntas la etiqueta
//  y la caja para que la misión se entienda con un solo modo.
// =====================================================================
"use strict";

const CAM = {
  hfov: 64,          // ángulo horizontal de visión (grados)
  min: 20, max: 140, // alcance (unidades del tapete, desde la cámara)
  front: 12,         // la cámara va 12 unidades por delante del centro del robot
  y0: 30, K: 1430,   // la base de un objeto a distancia d sale en y = y0 + K / d (en %)
  lejos: 72,         // distancia que guarda el que busca para que otro robot pueda coger lo encontrado
  size: 10,          // tamaño con el que se ven los objetos (unidades)
  maxClases: 15, maxMuestras: 40,
};
const TAN = Math.tan((CAM.hfov / 2) * Math.PI / 180);
const LUCES = { sol: ["Pleno sol", 1], penumbra: ["Penumbra", 0.7], sombra: ["Sombra de un cráter", 0.45] };
// etiquetas de color que da el modo COLOR del módulo: el magenta, el cian y el marrón no tienen
const BLOB_LABEL = { rojo: "Rojo", lata: "Azul", botella: "Verde" };
// forma de cada tipo de cosa: [redondez, alargamiento, brillo]
const FORMA = { objeto: [0.1, 0.1, 0.3], muestra: [1, 0.1, 0.5], lata: [0.5, 0.6, 0.9], botella: [0.6, 1, 0.6], carton: [0.05, 0.35, 0.1] };
const TIPOS = [["objeto", "rojo"], ["objeto", "magenta"], ["objeto", "cian"], ["muestra", "rojo"], ["muestra", "magenta"], ["muestra", "cian"],
  ["residuo", "lata"], ["residuo", "botella"], ["residuo", "carton"]];
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const pct = (v) => Math.round(v * 100) + " %";

const Camara = {
  mounted: prefs.get("camaras", {}), modo: "aprender", luz: "sol", umbral: 0.6,
  modelo: [], cache: {}, ground: null,
  curioso: prefs.get("camCuriosa", true), guardar: prefs.get("camDistancia", true),   // preguntar por lo desconocido · guardar distancia
  vistos: new Map(), pregunta: null,

  on(id) { return !!this.mounted[id]; },
  mount(id, v) { this.mounted[id] = v; prefs.set("camaras", this.mounted); delete this.cache[id]; gripDrawIds = ""; renderGripDraw(); renderRobotCards(); this.renderPanel(); },
  unmountAll() { this.mounted = {}; prefs.set("camaras", {}); this.cache = {}; this.renderPanel(); },
  moduleCheck(r) {
    const l = document.createElement("label"); l.className = "check";
    l.innerHTML = '<input type="checkbox">📷 cámara';
    const cb = l.querySelector("input"); cb.checked = this.on(r.id); cb.setAttribute("aria-label", `Cámara en el CoCube ${r.id}`);
    cb.onchange = () => { this.mount(r.id, cb.checked); log(`📷 CoCube ${r.id}: cámara ${cb.checked ? "montada" : "desmontada"}`); };
    return l;
  },

  // ------------------------------------------------------------ lo que ve la cámara
  eye(r) { const a = r.yaw * Math.PI / 180; return { x: r.x + Math.cos(a) * CAM.front, y: r.y + Math.sin(a) * CAM.front, a }; },
  // objetos dentro del cuadro, con su caja en % (0,0 arriba a la izquierda; 100,100 abajo a la derecha)
  inFrame(r) {
    const e = this.eye(r), out = [];
    const robots = (state.demo ? Sim.robots : state.robots).filter((q) => q.id !== r.id)      // también ve a los otros CoCube
      .map((q) => ({ id: "robot" + q.id, robot: q.id, tipo: "robot", nombre: `CoCube ${q.id}`, x: q.x, y: q.y }));
    for (const o of [...state.objects, ...robots]) {
      if (o.carried || (!o.robot && !objVisible(o))) continue;
      const dx = o.x - e.x, dy = o.y - e.y;
      const d = dx * Math.cos(e.a) + dy * Math.sin(e.a), lat = -dx * Math.sin(e.a) + dy * Math.cos(e.a);
      if (d < CAM.min || d > CAM.max) continue;
      const x = 50 + 50 * (lat / d) / TAN;
      if (x < 2 || x > 98) continue;
      const base = CAM.y0 + CAM.K / d, w = (100 / (2 * TAN)) * (o.robot ? 24 : CAM.size) / d, h = w * 4 / 3;
      out.push({ o, d, x, y: base - h / 2, w, h, base });
    }
    return out.sort((p, q) => q.d - p.d);
  },
  // 6 características medidas: rojo, verde y azul (dependen de la luz) y forma, con ruido
  features(tipo, color, d, luz = this.luz) {
    const L = LUCES[luz][1], hex = OBJ_COLORS[color], sd = (0.03 + 0.05 * d / CAM.max) * (luz === "sombra" ? 1.5 : 1);
    const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255 * L);
    const forma = FORMA[tipo === "residuo" ? color : tipo].map((v) => v * 0.6);
    return [...rgb, ...forma].map((v) => v + gauss() * sd);
  },
  // k vecinos más próximos (k = 3); la confianza baja con la distancia al ejemplo más parecido
  classify(v) {
    const all = [];
    for (const c of this.modelo) for (const m of c.muestras) all.push({ c, d: Math.hypot(...v.map((x, i) => x - m.v[i])) });
    if (!all.length) return { clase: null, conf: 0 };
    all.sort((a, b) => a.d - b.d);
    const votos = new Map();
    for (const q of all.slice(0, 3)) votos.set(q.c, (votos.get(q.c) || 0) + 1);
    const clase = [...votos].sort((a, b) => b[1] - a[1])[0][0];
    const best = all.find((q) => q.c === clase).d, conf = Math.exp(-((best / 0.42) ** 2));
    return { clase: conf >= this.umbral ? clase : null, casi: clase, conf };
  },
  detect(r, modo = this.modo) {
    const list = [];
    for (const f of this.inFrame(r)) {
      const jit = (k) => gauss() * k, det = { ...f, x: f.x + jit(0.4), y: f.y + jit(0.4), base: f.base + jit(0.4) };
      if (f.o.robot) {                                  // la flota comparte su posición: no hace falta enseñárselo
        if (modo === "color") continue;
        Object.assign(det, { robot: f.o.robot, clase: null, id: "R" + f.o.robot, etiqueta: f.o.nombre, conf: null, ok: true });
      } else if (modo === "color") {
        const lab = BLOB_LABEL[f.o.color];
        if (!lab || this.luz === "sombra") continue;      // sin etiqueta de color, o demasiado oscuro
        Object.assign(det, { etiqueta: lab, conf: null, ok: true });
      } else {
        det.v = this.features(f.o.tipo, f.o.color, f.d);
        const c = this.classify(det.v);
        Object.assign(det, { clase: c.clase, id: c.clase?.id ?? 0, etiqueta: c.clase ? c.clase.nombre : "desconocido", conf: c.conf, ok: !!c.clase });
      }
      list.push(det);
    }
    return list;
  },
  // lectura para la pantalla: 5 por segundo, para que los números se puedan leer
  read(r) {
    const c = this.cache[r.id], now = performance.now();
    if (c && now - c.t < 200) return c.list;
    const list = this.detect(r); this.cache[r.id] = { t: now, list };
    return list;
  },
  summary(r) {
    const ok = this.read(r).filter((d) => d.ok).map((d) => d.etiqueta);
    return ok.length ? "ve " + [...new Set(ok)].join(", ") : "no reconoce nada";
  },

  // ------------------------------------------------------------ dibujo en el mapa
  drawFov(kpx) {
    const m = state.pois.mapa, [ax, ay] = toPx(m.xmin, m.ymin), [bx, by] = toPx(m.xmax, m.ymax);
    ctx.save(); ctx.beginPath(); ctx.rect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay)); ctx.clip();
    for (const r of state.robots) {
      if (!this.on(r.id)) continue;
      const e = this.eye(r), [x, y] = toPx(e.x, e.y), c = COLORS[(r.id - 1) % COLORS.length], h = CAM.hfov / 2 * Math.PI / 180;
      const a = state.pois.mapa.invertirY ? -e.a : e.a;
      ctx.beginPath(); ctx.arc(x, y, CAM.max * kpx, a - h, a + h); ctx.arc(x, y, CAM.min * kpx, a + h, a - h, true); ctx.closePath();
      ctx.fillStyle = c + "26"; ctx.fill(); ctx.strokeStyle = c + "99"; ctx.lineWidth = 1; ctx.stroke();
      for (const d of this.read(r)) {
        if (!d.ok) continue;
        const [ox, oy] = toPx(d.o.x, d.o.y);
        ctx.beginPath(); ctx.arc(ox, oy, 13, 0, Math.PI * 2); ctx.strokeStyle = "#0b7a4b"; ctx.lineWidth = 2.5; ctx.stroke();
      }
    }
    ctx.restore();
  },
  drawModule() {                         // el robot ya está girado: la cámara va en la cara delantera
    ctx.fillStyle = "#101827"; ctx.strokeStyle = "#e8eefc"; ctx.lineWidth = 1.2;
    ctx.fillRect(4, -8, 11, 16); ctx.strokeRect(4, -8, 11, 16);
    ctx.beginPath(); ctx.arc(10, 0, 4, 0, Math.PI * 2); ctx.fillStyle = "#4fd1ff"; ctx.fill(); ctx.stroke();
  },

  // ------------------------------------------------------------ imagen de la cámara
  drawCosa(g, o, x, y, s, L) {           // un objeto (u otro CoCube) visto por la cámara, con la luz L
    const luz = (hex) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * L)).join(",")})`;
    g.save(); g.fillStyle = luz(o.robot ? COLORS[(o.robot - 1) % COLORS.length] : OBJ_COLORS[o.color]); g.strokeStyle = "rgba(10,16,32,.8)"; g.lineWidth = 1.5;
    if (o.robot) {
      g.fillRect(x - s / 2, y - s / 2, s, s * 0.85); g.strokeRect(x - s / 2, y - s / 2, s, s * 0.85);
      g.fillStyle = "#101827"; g.fillRect(x - s * 0.36, y - s * 0.38, s * 0.72, s * 0.46);                       // pantalla
      g.fillRect(x - s * 0.42, y + s * 0.35, s * 0.22, s * 0.15); g.fillRect(x + s * 0.2, y + s * 0.35, s * 0.22, s * 0.15);   // ruedas
    } else if (o.tipo === "residuo") drawResiduo(g, o.color, x, y, s);
    else if (o.tipo === "muestra") { g.beginPath(); g.arc(x, y, s / 2, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.arc(x - s * 0.15, y - s * 0.15, s * 0.1, 0, Math.PI * 2); g.fillStyle = `rgba(255,255,255,${0.6 * L})`; g.fill(); }
    else { g.fillRect(x - s / 2, y - s / 2, s, s); g.strokeRect(x - s / 2, y - s / 2, s, s); }
    g.restore();
  },
  // Suelo: brillo del relieve lunar a tres tamaños (los pequeños, para lo lejano, evitan que parpadee)
  loadGround() {
    if (this.ground !== null) return;
    this.ground = false;
    if (state.pois.relieve !== "mapa_claro.jpg") return;           // el relieve es el del tapete de 500 x 400
    const im = new Image();
    im.onload = () => {
      const niveles = [];
      for (const [w, h] of [[1000, 800], [500, 400], [250, 200]]) {
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, w, h);
        const p = g.getImageData(0, 0, w, h).data, b = new Float32Array(w * h);
        for (let k = 0; k < b.length; k++) b[k] = Math.max(18, Math.min(250, (p[k * 4] - 150) * 2.1 + 42));     // más contraste: luz rasante del polo
        niveles.push({ w, h, b });
      }
      // grano fino de regolito para lo que está muy cerca, donde la imagen no llega a tener detalle
      const N = 128, r = new Float32Array(N * N); let sem = 7;
      for (let k = 0; k < r.length; k++) { sem = (sem * 1103515245 + 12345) % 2147483648; r[k] = sem / 2147483648 - 0.5; }
      this.grano = { N, r }; this.ground = niveles;
    };
    im.src = SUELO_JPG;
  },
  // brillo en el punto (u, v) del tapete (de 0 a 1), mezclando los cuatro píxeles vecinos; fuera, el terreno sigue en espejo
  brillo(n, u, v) {
    u = Math.abs(u) % 2; if (u > 1) u = 2 - u; v = Math.abs(v) % 2; if (v > 1) v = 2 - v;
    const x = Math.min(n.w - 1.001, u * n.w), y = Math.min(n.h - 1.001, v * n.h), i = x | 0, j = y | 0, a = x - i, c = y - j, k = j * n.w + i;
    return (n.b[k] * (1 - a) + n.b[k + 1] * a) * (1 - c) + (n.b[k + n.w] * (1 - a) + n.b[k + n.w + 1] * a) * c;
  },
  grain(x, y) {                          // ruido suave anclado al suelo: no se mueve con el robot
    const { N, r } = this.grano, i = Math.floor(x), j = Math.floor(y), a = x - i, c = y - j;
    const p = (q, s) => r[((j + s) & (N - 1)) * N + ((i + q) & (N - 1))];
    return (p(0, 0) * (1 - a) + p(1, 0) * a) * (1 - c) + (p(0, 1) * (1 - a) + p(1, 1) * a) * c;
  },
  // altura (en %) de las montañas del horizonte y estrellas, según hacia dónde mire
  monte(a) { return 1.1 + 0.9 * Math.sin(a * 3 + 1) + 0.6 * Math.sin(a * 7 + 2) + 0.35 * Math.sin(a * 17); },
  render() {
    const cv = $("#cam-view"), r = this.robot();
    if (!r || !this.on(r.id) || !cv.offsetParent) return;
    this.loadGround();
    const g = cv.getContext("2d"), W = cv.width, H = cv.height, L = LUCES[this.luz][1], e = this.eye(r), m = state.pois.mapa;
    const w = 320, h = 240, img = (this.img ||= g.createImageData(w, h)), px = img.data, ca = Math.cos(e.a), sa = Math.sin(e.a), G = this.ground;
    const MX = m.xmax - m.xmin, MY = m.ymax - m.ymin;
    for (let i = 0; i < w; i++) {
      const t = ((i + 0.5) / w * 2 - 1) * TAN, az = e.a + Math.atan(t), cima = CAM.y0 - this.monte(az);
      for (let j = 0; j < h; j++) {
        const k = (j * w + i) * 4, v = (j + 0.5) / h * 100; let q = 0, azul = 0;
        if (v < cima) {                  // cielo negro, sin aire que lo ilumine, con estrellas fijas
          const s = Math.floor(az * 160) * 73856093 ^ Math.floor(v * 1.7) * 19349663;
          q = 3; azul = 6; if (((s >>> 3) % 211) === 0) q = 90 + (s >>> 9) % 130;
        } else {
          const d = Math.min(1600, CAM.K / Math.max(0.5, v - CAM.y0)), lat = t * d;
          const x = e.x + ca * d - sa * lat, y = e.y + sa * d + ca * lat;
          if (G) {
            q = this.brillo(G[d < 90 ? 0 : d < 200 ? 1 : 2], (x - m.xmin) / MX, (y - m.ymin) / MY);
            if (d < 110) q += (this.grain(x * 1.7, y * 1.7) * 30 + this.grain(x * 5, y * 5) * 26) * (1 - d / 110);
          } else q = 170;
          if (v < CAM.y0 + 0.6) q = 62 + 34 * (v - cima) / (CAM.y0 + 0.6 - cima);       // montañas lejanas, más claras abajo
          else if (d > 150) q *= Math.max(0.62, 1 - (d - 150) / 1600);
          const b = Math.min(x - m.xmin, m.xmax - x, y - m.ymin, m.ymax - y);          // el borde del tapete se nota; fuera, más oscuro
          if (b < 0) q *= 0.55; else if (b < 1.5 && d < 400) q = q * 0.5 + 20;
          q *= L; azul = 3 * L;
        }
        px[k] = q; px[k + 1] = q; px[k + 2] = q + azul; px[k + 3] = 255;
      }
    }
    const tmp = (this.tmp ||= Object.assign(document.createElement("canvas"), { width: w, height: h }));
    tmp.getContext("2d").putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true; g.globalAlpha = 1; g.drawImage(tmp, 0, 0, W, H);
    const X = (v) => v / 100 * W, Y = (v) => v / 100 * H;
    // edificios, objetos y robots, de lejos a cerca
    const { caras, rotulos } = Lugares.proyecta(e, W, H, L);
    for (const f of caras) if (f.suelo) Lugares.cara(g, f);
    const cosas = [...caras.filter((f) => !f.suelo), ...this.inFrame(r).map((f) => ({ ...f, d: Math.hypot(f.o.x - e.x, f.o.y - e.y) }))].sort((a, b) => b.d - a.d);
    for (const f of cosas) {
      if (f.pts) { Lugares.cara(g, f); continue; }
      // sombra en el suelo: el sol del polo está muy bajo y viene de la derecha
      const sw = X(f.w), by = Y(f.base) - sw * 0.03; g.save(); g.fillStyle = `rgba(5,7,12,${0.55 * L + 0.1})`;
      g.beginPath(); g.ellipse(X(f.x) - sw * 0.55, by, sw * 0.95, Math.max(1.5, sw * 0.13), 0, 0, Math.PI * 2); g.fill(); g.restore();
      this.drawCosa(g, f.o, X(f.x), Y(f.y), X(f.w), L);
    }
    for (const q of rotulos) Lugares.rotulo(g, q, W);
    // cajas y etiquetas
    const list = this.read(r);
    g.font = "bold 13px sans-serif"; g.textBaseline = "bottom"; g.textAlign = "left";
    for (const d of list) {
      const x = X(d.x - d.w / 2) - 3, y = Y(d.y - d.h / 2) - 3, c = d.ok ? "#3ddc84" : "#ffb547";
      g.strokeStyle = c; g.lineWidth = 2; g.strokeRect(x, y, X(d.w) + 6, Y(d.h) + 6);
      const t = (d.id && !d.robot ? `ID${d.id} ` : "") + d.etiqueta, tw = g.measureText(t).width + 8, tx = Math.min(W - tw, Math.max(0, x));
      g.fillStyle = c; g.fillRect(tx, y - 17, tw, 17); g.fillStyle = "#07120c"; g.fillText(t, tx + 4, y - 1);
    }
    g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 1; g.beginPath();   // punto de mira: (50, 50) en horizontal
    g.moveTo(W / 2, H * 0.52); g.lineTo(W / 2, H * 0.62); g.moveTo(W * 0.465, H * 0.57); g.lineTo(W * 0.535, H * 0.57); g.stroke();
    // tabla de datos (solo si cambia la lectura)
    if (this.lastList !== list) {
      this.lastList = list;
      const near = [...list].sort((a, b) => a.d - b.d).slice(0, 4);
      $("#cam-data tbody").innerHTML = near.length ? near.map((d) => `<tr class="${d.ok ? "ok" : ""}"><td>${d.id ?? "–"}</td><td>${escapeHtml(d.etiqueta)}</td>` +
        `<td>${d.conf === null ? "–" : pct(d.conf)}</td><td>${Math.round(d.x)}</td><td>${Math.round(d.y)}</td><td>${Math.round(d.w)}</td><td>${Math.round(d.h)}</td></tr>`).join("")
        : `<tr><td colspan="7">${this.inFrame(r).length ? "Ve algo, pero no tiene etiqueta para ese color" : "Nada en el cuadro"}</td></tr>`;
    }
  },

  // ------------------------------------------------------------ enseñar
  // el robot cuya cámara se ve: el seleccionado, si la lleva; si no, el que la tenga montada; si nadie la tiene, ninguno
  robot() {
    const con = state.robots.filter((r) => this.on(r.id));
    return con.find((r) => r.id === state.selected) || con[0];
  },
  centered(r) { return this.inFrame(r).filter((f) => !f.o.robot && Math.abs(f.x - 50) < 15).sort((a, b) => a.d - b.d)[0]; },
  capture(quiet) {                       // guarda un ejemplo de lo que hay en el centro del cuadro
    const r = this.robot(), nombre = $("#cam-name").value.trim();
    if (!r || !this.on(r.id)) { log("📷 Ningún CoCube lleva la cámara: móntala primero"); return false; }
    if (!nombre) { log("🎓 Escribe primero el nombre de lo que vas a enseñar"); $("#cam-name").focus(); return false; }
    const f = this.centered(r);
    if (!f) { if (!quiet) log("🎓 No hay nada en el centro de la imagen: apunta con el robot o usa «Poner delante»"); return false; }
    let c = this.modelo.find((q) => LocalPlanner.norm(q.nombre) === LocalPlanner.norm(nombre));
    if (!c) {
      if (this.modelo.length >= CAM.maxClases) { log(`🎓 Memoria llena: caben ${CAM.maxClases} clases. Borra alguna`); return false; }
      let id = 1; while (this.modelo.some((q) => q.id === id)) id++;       // el número libre más bajo
      c = { id, nombre, muestras: [] }; this.modelo.push(c);
    }
    if (c.muestras.length >= CAM.maxMuestras) return false;
    c.muestras.push({ v: this.features(f.o.tipo, f.o.color, f.d).map((x) => +x.toFixed(3)), de: f.o.tipo + "-" + f.o.color, luz: this.luz });
    this.saveModel(); return c;
  },
  trainKinds(kinds, n = 12) {            // entrenamiento preparado (escenas y botón de ejemplo)
    for (const [tipo, color] of kinds) {
      const nombre = baseName(tipo, color); let c = this.modelo.find((q) => q.nombre === nombre);
      if (!c) {
        if (this.modelo.length >= CAM.maxClases) { log(`🎓 Memoria llena: no cabe «${nombre}»`); continue; }
        let id = 1; while (this.modelo.some((q) => q.id === id)) id++; c = { id, nombre, muestras: [] }; this.modelo.push(c);
      }
      for (let i = 0; i < n && c.muestras.length < CAM.maxMuestras; i++)
        c.muestras.push({ v: this.features(tipo, color, 35 + Math.random() * 70).map((x) => +x.toFixed(3)), de: tipo + "-" + color, luz: this.luz });
    }
    this.saveModel();
  },
  saveModel() { prefs.set("modeloCamara", this.modelo); this.cache = {}; this.renderModel(); },
  // Un modelo guardado o importado: solo se aceptan los campos y los rangos esperados
  loadModel(data) {
    if (!Array.isArray(data)) return false;
    const tipos = new Set(TIPOS.map((k) => k.join("-"))), out = [];
    for (const c of data.slice(0, CAM.maxClases)) {
      if (!c || typeof c.nombre !== "string" || !c.nombre.trim() || !Array.isArray(c.muestras)) return false;
      const muestras = c.muestras.slice(0, CAM.maxMuestras).filter((m) => m && Array.isArray(m.v) && m.v.length === 6 && m.v.every(Number.isFinite) && tipos.has(m.de))
        .map((m) => ({ v: m.v, de: m.de, luz: LUCES[m.luz] ? m.luz : "sol" }));
      if (muestras.length) out.push({ id: out.length + 1, nombre: c.nombre.trim().slice(0, 24), muestras });
    }
    this.modelo = out; return true;
  },
  renderModel() {
    const box = $("#cam-model");
    $("#cam-count").textContent = `${this.modelo.length} de ${CAM.maxClases}`;
    box.innerHTML = this.modelo.length ? "" : '<p class="muted tiny">Memoria vacía: la cámara todavía no reconoce nada.</p>';
    for (const c of this.modelo) {
      const d = document.createElement("div"), luces = [...new Set(c.muestras.map((m) => m.luz))].map((l) => ({ sol: "☀️", penumbra: "🌓", sombra: "🌑" })[l]).join("");
      d.className = "obj-item";
      d.innerHTML = `<span class="idn">ID${c.id}</span><b></b><span class="muted">${c.muestras.length} ej. ${luces}</span><button title="Olvidar" aria-label="Olvidar">✕</button>`;
      d.querySelector("b").textContent = c.nombre;
      d.querySelector("button").onclick = () => { this.modelo = this.modelo.filter((q) => q !== c); this.saveModel(); log(`🧽 La cámara ha olvidado «${c.nombre}»`); };
      box.appendChild(d);
    }
  },
  setLuz(l) { this.luz = l; $("#cam-luz").value = l; this.cache = {}; },
  setModo(m) {
    this.modo = m; this.cache = {};
    for (const b of document.querySelectorAll("#cam-modo button")) { b.classList.toggle("on", b.dataset.m === m); b.setAttribute("aria-pressed", b.dataset.m === m); }
    $("#cam-learn").classList.toggle("hidden", m !== "aprender");
  },
  renderPanel() {
    const r = this.robot(), on = !!r, sel = state.robots.find((q) => q.id === state.selected), dos = state.robots.filter((q) => this.on(q.id)).length > 1;
    $("#cam-off").classList.toggle("hidden", !!on); $("#cam-on").classList.toggle("hidden", !on);
    $("#cam-who").textContent = r ? `CoCube ${r.id}${dos ? " · toca la tarjeta del otro para ver la suya" : ""}` : "sin señal";
    if (sel) $("#cam-mount").textContent = `📷 Montar la cámara en el CoCube ${sel.id}`;
  },
  putInFront() {
    const r = this.robot(); if (!r) return;
    const [tipo, color] = $("#cam-kind").value.split("-"), e = this.eye(r), m = state.pois.mapa;
    const x = e.x + Math.cos(e.a) * 45, y = e.y + Math.sin(e.a) * 45;
    if (x < m.xmin + 5 || x > m.xmax - 5 || y < m.ymin + 5 || y > m.ymax - 5) return log("🎓 Delante del robot se acaba el tapete: gíralo y vuelve a probar");
    state.objects = state.objects.filter((o) => !o.banco || o.carried);
    const o = addObject(x, y, "", tipo, color, true); o.banco = true;
    log(`🎓 ${o.nombre} puesto delante de la cámara`);
  },

  // ------------------------------------------------------------ examen: matriz de confusión
  exam(n = 20) {
    const kinds = TIPOS.filter((k) => this.modelo.some((c) => c.muestras.some((m) => m.de === k.join("-"))));
    if (!kinds.length) return null;
    const cols = [...this.modelo, null], rows = [];
    let hits = 0;
    for (const [tipo, color] of kinds) {
      const key = tipo + "-" + color, cnt = cols.map(() => 0);
      // la clase correcta: aquella en la que se guardaron más ejemplos de esa cosa
      const real = [...this.modelo].sort((a, b) => b.muestras.filter((m) => m.de === key).length - a.muestras.filter((m) => m.de === key).length)[0];
      for (let i = 0; i < n; i++) {
        const c = this.classify(this.features(tipo, color, 30 + Math.random() * 70)).clase;
        cnt[cols.indexOf(c)]++; if (c === real) hits++;
      }
      rows.push({ nombre: baseName(tipo, color), real, cnt });
    }
    return { cols, rows, n, acc: hits / (n * kinds.length), total: n * kinds.length, hits };
  },
  showExam() {
    const x = this.exam();
    if (!x) return log("📊 No hay nada que examinar: enseña antes algún objeto");
    $("#exam-body").innerHTML = `<p>${x.n} imágenes nuevas de cada cosa, con luz «${LUCES[this.luz][0].toLowerCase()}» y umbral ${pct(this.umbral)}.</p>
      <div class="scroll"><table class="cm"><thead><tr><th>Lo que hay ↓ / lo que dice →</th>${x.cols.map((c) => `<th>${c ? escapeHtml(c.nombre) : "desconocido"}</th>`).join("")}</tr></thead>
      <tbody>${x.rows.map((r) => `<tr><th>${escapeHtml(r.nombre)}</th>${r.cnt.map((v, i) => `<td class="${v ? (x.cols[i] === r.real ? "hit" : "miss") : ""}">${v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="acc">Aciertos: <b>${x.hits} de ${x.total}</b> · Exactitud: <b>${pct(x.acc)}</b></p>`;
    $("#exam").showModal();
    log(`📊 Examen con luz «${LUCES[this.luz][0].toLowerCase()}»: ${x.hits} de ${x.total} aciertos (${pct(x.acc)})`);
  },

  // ------------------------------------------------------------ misiones con cámara
  // «busca…» también es una orden de cámara si alguno de los robots nombrados la lleva
  isOrder(text) {
    const t = LocalPlanner.norm(text);
    return /\bcamara\b|\bclasifica|desconocid/.test(t) || (/\bbusca|\breconoce/.test(t) && LocalPlanner.parse(text).ids.some((i) => this.on(i)));
  },
  // clases aprendidas que nombra un trozo de la orden: por su nombre o por su grupo
  targets(t) {
    const found = [];
    const add = (i, len, cs) => { if (!found.some((f) => i < f.i + f.len && i + len > f.i)) found.push({ i, len, cs }); };
    for (const c of [...this.modelo].sort((a, b) => b.nombre.length - a.nombre.length)) {
      const n = LocalPlanner.norm(c.nombre).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const m = t.match(new RegExp("(?<![a-z0-9])" + n + "(?:e?s)?(?![a-z0-9])")); if (m) add(m.index, m[0].length, [c]);
    }
    for (const tipo of ["residuo", "muestra", "objeto"]) {
      const m = t.match(new RegExp(`\\b${tipo}s\\b`)); if (!m) continue;
      add(m.index, m[0].length, this.modelo.filter((c) => c.muestras.some((q) => q.de.startsWith(tipo))));
    }
    return found;
  },
  plan(text) {
    const t = LocalPlanner.norm(text).replace(/\b(?:objeto|cosa)s? (desconocid)/g, "$1"), fail = (msg) => ({ explicacion: "⚠️ " + msg, plan: [] });
    if (!state.demo) return fail("Las misiones con cámara solo funcionan en el simulador (modo DEMO)");
    const { ids } = LocalPlanner.parse(text);
    if (!ids.length) return fail("Ese CoCube no está conectado");
    const id = ids.find((i) => this.on(i)) ?? ids[0];
    if (!this.on(id)) return fail(`El CoCube ${id} no lleva cámara. Móntala en «Módulos» y repite la orden`);
    if (!this.modelo.length && !this.curioso) return fail("La cámara no ha aprendido nada todavía. Enséñale primero los objetos o marca «Preguntar por lo que no conozca»");
    // «los residuos al reciclaje y las muestras a la base»: cada destino recoge lo nombrado antes de él
    const marks = this.targets(t).map((f) => ({ i: f.i, cs: f.cs }));
    let pos = 0;
    for (const w of t.split(/[\s,.;:()]+/)) {
      if (!w) continue;
      const at = t.indexOf(w, pos); pos = at + w.length;
      const p = LocalPlanner.findPoi(w, t); if (p) marks.push({ i: at, p });
    }
    marks.sort((a, b) => a.i - b.i);
    const reglas = []; let cola = [], nombrado = false;
    for (const m of marks) {
      if (m.cs) { nombrado = true; cola.push(...m.cs); }
      else {
        if (!cola.length && !nombrado && /\btodo\b|aprendid/.test(t)) cola = [...this.modelo];   // «clasifica todo y llévalo a la base»
        if (cola.length) reglas.push({ clases: cola.map((c) => c.id), poi: m.p.id });
        cola = [];
      }
    }
    if (cola.length) reglas.push({ clases: cola.map((c) => c.id), poi: null });
    // Lo que no conozca: se queda a distancia, toma ejemplos y pregunta. Si la orden nombra un solo destino, se propone ese
    const lugares = [...new Set(marks.filter((m) => m.p).map((m) => m.p.id))], nuevos = lugares.length === 1 ? lugares[0] : null;
    const explorar = this.curioso && (!this.modelo.length || /desconocid|\bexplora|\bmira|\btodo\b|que hay|encuentr|residuo|muestra|objeto|\blata|botella|carton/.test(t));
    if (!reglas.length && !nombrado && !explorar) return fail("Dime qué tiene que buscar la cámara: el nombre tiene que ser uno de los que ha aprendido (" + this.modelo.map((c) => c.nombre).join(", ") + ")");
    if (!reglas.length && !explorar) return fail("La cámara no ha aprendido eso. Sabe reconocer: " + this.modelo.map((c) => c.nombre).join(", "));
    this.setModo("aprender");
    // En pareja: uno busca y se queda a distancia, y el otro recoge en las coordenadas que recibe.
    // Se forma si la orden nombra a los dos o si hay otro CoCube con pinza. «sin ayuda» lo evita.
    const otro = state.robots.find((r) => r.online && r.id !== id && state.drawGrip[r.id]);
    const nombrado2 = ids.find((i) => i !== id);
    if (nombrado2 && !state.drawGrip[nombrado2]) return fail(`El CoCube ${nombrado2} no lleva pinza. Móntala en «Módulos» para que pueda recoger`);
    const socio = /sin ayuda|el solo|por su cuenta/.test(t) ? null : nombrado2 ?? otro?.id ?? null;
    const lleva = reglas.some((q) => q.poi) || !!nuevos, extra = { curioso: this.curioso, nuevos };
    if (!socio && !state.drawGrip[id] && lleva) return fail(`Ningún CoCube lleva pinza para recoger. Monta la pinza en el CoCube ${id} o en otro`);
    const pasos = (i, s) => [{ robot: i, accion: "color", color: "azul" }, { robot: i, ...s }, { robot: i, accion: "color", color: "verde" }];
    if (socio) return { explicacion: `Misión en pareja: el CoCube ${id} busca con la cámara y el CoCube ${socio} recoge`,
      plan: [...pasos(id, { accion: "camara", reglas, socio, ...extra }), ...pasos(socio, { accion: "apoyo", jefe: id })] };
    return { explicacion: `Misión con cámara para CoCube ${id} · decide sobre la marcha según lo que reconozca`,
      plan: pasos(id, { accion: "camara", reglas, informar: !state.drawGrip[id], ...extra }) };
  },
  describe(s) {
    const duda = s.curioso ? ["si ve algo que no conoce, quedarse a distancia, aprender cómo es y preguntarte qué es"] : [];
    return "recorrer el tapete mirando con la cámara · " + [...s.reglas.map((q) => {
      const n = q.clases.map((i) => this.modelo.find((c) => c.id === i)?.nombre).filter(Boolean).join(", ");
      const p = state.pois.puntos.find((x) => x.id === q.poi);
      if (s.informar) return `si reconoce ${n} (≥ ${pct(this.umbral)}), informar de sus coordenadas`;
      if (s.socio) return `si reconoce ${n} (≥ ${pct(this.umbral)}), quedarse a distancia y dar las coordenadas al CoCube ${s.socio}${p ? ` para que lo lleve a ${p.nombre}` : ""}`;
      return `si reconoce ${n} (≥ ${pct(this.umbral)}), cogerlo${p ? ` y llevarlo a ${p.nombre}` : ""}`;
    }), ...duda].join(" · ");
  },
  waypoints(r) {                         // puntos de observación que cubren el tapete
    const m = state.pois.mapa, pts = [[0.2, 0.55], [0.36, 0.2], [0.38, 0.62], [0.52, 0.8], [0.66, 0.5], [0.68, 0.16], [0.9, 0.45], [0.88, 0.85], [0.2, 0.3], [0.86, 0.15]];
    return pts.map(([a, b]) => {
      let p = { x: m.xmin + a * (m.xmax - m.xmin), y: m.ymin + b * (m.ymax - m.ymin) };
      for (let k = 0; k < 8 && state.objects.some((o) => !o.carried && Math.hypot(o.x - p.x, o.y - p.y) < 40); k++) {
        const an = k * Math.PI / 4; p = { x: m.xmin + a * (m.xmax - m.xmin) + Math.cos(an) * 45, y: m.ymin + b * (m.ymax - m.ymin) + Math.sin(an) * 45 };
      }
      return LocalPlanner.cercano(LocalPlanner.clamp(p), 2);
    });
  },
  prep() { Object.assign(LocalPlanner, { out: [], avisos: new Set(), desvios: 0, picked: new Set(), placed: [], drops: {}, extra: [] }); },
  // Sitio desde el que vigilar un objeto sin estorbar: a CAM.lejos o algo más, viéndolo, fuera de los
  // cráteres y separado de los demás robots. El más cercano a donde ya está el robot.
  mirador(r, o) {
    const m = state.pois.mapa, Z = LocalPlanner.zones(new Set(), true), llega = LocalPlanner.alcance(r, Z), c = [];
    for (const d of [CAM.lejos + 9, CAM.lejos + 20, CAM.lejos + 32, CAM.lejos + 44]) for (let k = 0; k < 36; k++) {
      const a = k * Math.PI / 18, p = { x: Math.round(o.x + Math.cos(a) * d), y: Math.round(o.y + Math.sin(a) * d) };
      if (p.x < m.xmin + EDGE || p.x > m.xmax - EDGE || p.y < m.ymin + EDGE || p.y > m.ymax - EDGE) continue;
      if (Z.some((z) => Math.hypot(z.x - p.x, z.y - p.y) < z.r)) continue;
      const otro = Math.min(...Sim.otros(r).map((q) => Math.hypot(q.x - p.x, q.y - p.y)));
      if (otro < SEP + 8) continue;
      c.push({ ...p, L: Math.hypot(p.x - r.x, p.y - r.y) + (otro < 60 ? 80 : 0) });       // mejor lejos del otro robot
    }
    c.sort((a, b) => a.L - b.L);
    return c.find((p) => llega(p) && LocalPlanner.route(r, p, Z)) || null;
  },
  // mensaje de un robot a otro: línea entre los dos y marca en las coordenadas enviadas
  drawAviso(kpx) {
    const v = state.aviso; if (!v) return;
    const a = state.robots.find((q) => q.id === v.de), b = state.robots.find((q) => q.id === v.a); if (!a) return;
    ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = "#0b5cad";
    const [x, y] = toPx(v.x, v.y); ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2);
    for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { ctx.moveTo(x + i * 12, y + j * 12); ctx.lineTo(x + i * 23, y + j * 23); } ctx.stroke();
    if (b) {
      const [ax, ay] = toPx(a.x, a.y), [bx, by] = toPx(b.x, b.y), k = (performance.now() / 900) % 1;
      ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = "15px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("📡", ax + (bx - ax) * k, ay + (by - ay) * k);
    }
    ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.fillStyle = "#0b3f78";
    ctx.strokeText(`(${v.x}, ${v.y})`, x, y + 34); ctx.fillText(`(${v.x}, ${v.y})`, x, y + 34);
    ctx.restore();
  },
  // Se llama en cada instante de la simulación mientras dura el paso «camara».
  // Devuelve true (terminado), false (sigue) o una lista de pasos que hay que hacer antes de seguir.
  step(r, s, dt) {
    const st = (s.st ??= { fase: "girar", giro: 0, wps: this.waypoints(r), ign: {}, aqui: {}, hechos: [], drops: {}, t: 0 });
    if (!this.on(r.id)) { log(`📷 CoCube ${r.id}: sin cámara no puede seguir la misión`); r.vr = 0; return true; }
    if (st.fase !== "preguntar") st.total = (st.total || 0) + dt;             // el tiempo que tardes en contestar no cuenta
    if (st.total > 600 && !["vigilar", "comprobar", "preguntar"].includes(st.fase)) {      // diez minutos bastan para todo el tapete
      log(`📷 CoCube ${r.id}: búsqueda terminada por tiempo, ${st.hechos.length} entregados`); r.vr = 0; state.aviso = null; return true;
    }
    const regla = (d) => (d.clase ? s.reglas.find((q) => q.clases.includes(d.clase.id)) : null);
    const entregado = (o) => s.reglas.some((q) => {
      const p = state.pois.puntos.find((x) => x.id === q.poi);
      return p && Math.hypot(o.x - p.x, o.y - p.y) < (p.tipo === "crater" ? LocalPlanner.craterRadius(p) + 34 : p.tipo === "antena" ? ANTENA_R + 36 : 36);
    });
    const socio = s.socio ? Sim.get(s.socio) : null;
    const vale = (d) => regla(d) && !st.vistos?.[d.o.id] && !st.aqui[d.o.id] && !(st.ign[d.o.id] >= 4) && !entregado(d.o);
    const raro = (d) => s.curioso && !d.clase && !d.robot && !st.vistos?.[d.o.id] && !st.aqui[d.o.id] && !(st.ign[d.o.id] >= 4) && !entregado(d.o);
    // si no lo consigue desde aquí, lo intentará desde otro punto de observación (hasta 4 veces)
    const falla = () => { st.ign[st.id] = (st.ign[st.id] || 0) + 1; st.aqui[st.id] = true; };
    if (st.fase === "comprobar") {       // ¿se ha movido de verdad?
      const o = state.objects.find((q) => q.id === st.id);
      if (o && (o.carried === r.id || entregado(o))) st.hechos.push(st.nombre); else falla();
      if (st.fin) { log(`📷 CoCube ${r.id}: lleva «${st.nombre}» en la pinza`); return true; }
      st.fase = "girar"; st.giro = 0;
    }
    if (s.uno && st.fase === "girar") {  // «¿Qué es?»: solo había que mirar una cosa
      r.vr = 0; const c = st.sabe; if (c) log(`📷 CoCube ${r.id}: ahora lo reconoce, es «${c}»`); return true;
    }
    if (st.fase === "ir") {
      // lo que vio y no se pudo coger puede estar ya accesible: una segunda vuelta, solo si queda algo
      if (!st.wps.length && !st.repaso && Object.values(st.ign).some((n) => n > 0) && !(socio && socio.queue[0]?.accion !== "apoyo")) {
        const quedan = Object.keys(st.ign).filter((i) => state.objects.some((o) => o.id === +i && !o.carried && !entregado(o)));
        st.repaso = true; st.ign = {};
        if (quedan.length) { st.wps = this.waypoints(r).filter((w) => state.objects.some((o) => quedan.includes(String(o.id)) && Math.hypot(o.x - w.x, o.y - w.y) < CAM.max)); log(`📷 CoCube ${r.id}: segunda vuelta para lo que ha quedado sin recoger`); }
      }
      if (!st.wps.length) {
        // en pareja, espera a que el compañero termine la última entrega
        if (socio && socio.queue.some((q) => q.accion === "apoyo") && socio.queue[0].accion !== "apoyo") { r.status = `espera a que termine el CoCube ${socio.id}`; return false; }
        if (s.informar && st.hechos.length) { log(`📷 CoCube ${r.id}: búsqueda terminada, ${st.hechos.length} localizado${st.hechos.length > 1 ? "s" : ""}: ${st.hechos.join(", ")}`); return true; }
        const nuevo = st.aprendidos?.length ? ` · ha aprendido: ${st.aprendidos.join(", ")}` : "";
        if (!st.hechos.length && nuevo) { log(`📷 CoCube ${r.id}: búsqueda terminada${nuevo}`); return true; }
        log(st.hechos.length ? `📷 CoCube ${r.id}: búsqueda terminada, ${st.hechos.length} entregado${st.hechos.length > 1 ? "s" : ""} (${st.hechos.join(", ")})${nuevo}`
          : `📷 CoCube ${r.id}: ha recorrido el tapete sin reconocer nada de lo pedido`);
        return true;
      }
      st.wps.sort((a, b) => Math.hypot(a.x - r.x, a.y - r.y) - Math.hypot(b.x - r.x, b.y - r.y));
      const w = st.wps.shift(); st.aqui = {}; this.prep();
      LocalPlanner.go(LocalPlanner.ctx(r.id), { ...w, ajustado: true }, { nota: "punto de observación" });
      st.fase = "girar"; st.giro = 0; return LocalPlanner.out;
    }
    if (st.fase === "girar") {
      r.vr = 70; st.giro += 70 * dt; r.status = "mirando alrededor";
      const d = this.detect(r, "aprender").filter((q) => (vale(q) || raro(q)) && Math.abs(q.x - 50) < 30 &&
        Math.hypot(q.d, (q.x - 50) / 50 * TAN * q.d) < CAM.max - 4).sort((a, b) => a.d - b.d)[0];
      if (d) { Object.assign(st, { fase: "centrar", id: d.o.id, lect: [], t: 0 }); return false; }
      if (st.giro >= 365) { r.vr = 0; st.fase = "ir"; }
      return false;
    }
    if (st.fase === "vigilar") return this.vigilar(r, s, st, socio, regla, falla, dt);
    if (st.fase === "mirar") {           // ya en su sitio: se orienta hacia lo que quiere estudiar
      const d = this.encarar(r, st.src); r.status = "se coloca para verlo bien";
      if (Math.abs(d) < 2.5) { r.vr = 0; Object.assign(st, { fase: "centrar", lect: [], t: 0 }); }
      return false;
    }
    if (st.fase === "preguntar") return this.preguntar(r, s, st, socio, falla);
    // centrar: gira despacio hacia el lado donde está el objeto hasta tenerlo en x = 50
    st.t += dt;
    const d = this.detect(r, "aprender").find((q) => q.o.id === st.id);
    if (!d || st.t > 6) { falla(); st.fase = "girar"; return false; }
    const err = d.x - 50; r.status = `centrando (x = ${Math.round(d.x)})`;
    if (Math.abs(err) > 2 && !st.lect.length) { r.vr = Math.max(-60, Math.min(60, err * 2)); return false; }
    r.vr = 0; st.lect.push(d);
    if (st.lect.length < 12) return false;
    const votos = st.lect.filter((q) => regla(q)), buena = votos[0];       // 12 lecturas: decide la mayoría
    const med = (k) => st.lect.reduce((a, q) => a + q[k], 0) / st.lect.length, pos = this.posicion(r, med("x"), med("base"));
    if (votos.length < 7) {
      const dudas = st.lect.filter((q) => !q.clase).length, otra = st.lect.find((q) => q.clase)?.clase;
      if (dudas >= 7 && s.curioso) return this.estudiar(r, s, st, { id: "obj" + st.id, nombre: "algo desconocido", tipo: "objeto", ...pos });
      if (dudas < 5) { (st.vistos ??= {})[st.id] = true; st.sabe = otra?.nombre; }        // lo conoce, pero no es lo que busca
      else falla();
      st.fase = "girar"; return false;
    }
    const src = { id: "obj" + st.id, nombre: buena.clase.nombre, tipo: "objeto", ...pos };
    log(`📷 CoCube ${r.id} reconoce «${src.nombre}» (${pct(votos.reduce((a, q) => a + q.conf, 0) / votos.length)}) y calcula que está en (${src.x}, ${src.y})`);
    const p = state.pois.puntos.find((x) => x.id === regla(buena).poi);
    if (s.informar) {                    // sin pinza: solo da las coordenadas
      (st.vistos ??= {})[st.id] = true; st.hechos.push(`${src.nombre} en (${src.x}, ${src.y})`);
      state.aviso = { de: r.id, x: src.x, y: src.y }; st.fase = "girar"; return false;
    }
    return this.actuar(r, s, st, socio, src, p, falla);
  },
  // de la imagen al mapa: x y borde inferior de la caja (en %) → coordenadas del tapete
  posicion(r, x, base) {
    const D = CAM.K / (base - CAM.y0), lat = (x - 50) / 50 * TAN * D, e = this.eye(r);
    return { x: Math.round(e.x + Math.cos(e.a) * D - Math.sin(e.a) * lat), y: Math.round(e.y + Math.sin(e.a) * D + Math.cos(e.a) * lat) };
  },
  encarar(r, p) {                        // gira hacia p; devuelve los grados que le faltan
    const ang = Math.atan2(p.y - r.y, p.x - r.x) * 180 / Math.PI, d = ((ang - r.yaw + 540) % 360 + 360) % 360 - 180;
    r.vr = Math.max(-90, Math.min(90, d * 4)); return d;
  },
  // Coger lo encontrado: el compañero si lo hay (este se queda a distancia) o él mismo
  actuar(r, s, st, socio, src, p, falla) {
    if (socio) {                         // en pareja: se queda (o se pone) a distancia y avisa al compañero
      Object.assign(st, { fase: "vigilar", src, poi: p || null, nombre: src.nombre, enviado: false });
      if (Math.hypot(src.x - r.x, src.y - r.y) >= CAM.lejos) return false;
      const w = this.mirador(r, src); if (!w) return false;
      log(`📷 CoCube ${r.id} se aleja de «${src.nombre}» para dejar sitio al CoCube ${socio.id}`);
      this.prep(); LocalPlanner.go(LocalPlanner.ctx(r.id), { ...w, ajustado: true }, { nota: `mirador de ${src.nombre}` });
      return LocalPlanner.out;
    }
    this.prep(); LocalPlanner.drops = st.drops;
    const R = LocalPlanner.ctx(r.id);
    if (!LocalPlanner.pickup(R, src) || (p && !LocalPlanner.drop(R, p))) {
      if (!st.ign[st.id]) for (const a of LocalPlanner.avisos) log(a);
      falla(); st.fase = "girar"; return false;
    }
    if (!p) st.fin = true;
    st.nombre = src.nombre; st.fase = "comprobar";
    return LocalPlanner.out;
  },

  // ------------------------------------------------------------ lo desconocido: distancia, aprender y preguntar
  estudiar(r, s, st, src) {
    const d = Math.hypot(src.x - r.x, src.y - r.y), bien = d >= CAM.lejos && d <= CAM.lejos + 34; st.src = src;
    const veces = (st.cerca ??= {})[st.id] || 0;
    if (veces < 3 && !bien) {   // ni encima (estorbaría) ni tan lejos que no lo vea bien
      st.cerca[st.id] = veces + 1; const w = this.mirador(r, src);
      if (w) {
        if (!veces) log(`❓ CoCube ${r.id} ve algo que no conoce en (${src.x}, ${src.y}). ${d < CAM.lejos ? "Se aleja" : "Se acerca"} hasta una distancia segura para estudiarlo`);
        this.prep(); LocalPlanner.go(LocalPlanner.ctx(r.id), { ...w, ajustado: true }, { nota: "distancia para estudiarlo" });
        st.fase = "mirar"; return LocalPlanner.out;
      }
    }
    // toma 12 ejemplos desde donde está: solo le falta saber cómo se llama
    const o = state.objects.find((q) => q.id === st.id), lejos = Math.round(d);
    const v = Array.from({ length: 12 }, () => this.features(o.tipo, o.color, Math.max(CAM.min, d - CAM.front)).map((x) => +x.toFixed(3)));
    const c = this.classify(v[0].map((_, i) => v.reduce((a, q) => a + q[i], 0) / v.length));
    st.fase = "preguntar"; st.resp = null; r.vr = 0;
    this.pregunta = { robot: r.id, st, s, src, v, o, lejos, luz: this.luz, casi: c.casi, conf: c.conf };
    log(`❓ CoCube ${r.id} no sabe qué es lo que hay en (${src.x}, ${src.y}). Se queda a ${lejos} unidades, toma 12 ejemplos y te pregunta`);
    state.aviso = { de: r.id, a: s.socio, x: src.x, y: src.y };
    this.showPregunta(); return false;
  },
  preguntar(r, s, st, socio, falla) {
    this.encarar(r, st.src); r.status = "espera a que le digas qué es";
    const o = state.objects.find((q) => q.id === st.id), a = st.resp;
    const fin = () => { r.vr = 0; state.aviso = null; st.fase = "girar"; st.giro = 0; this.pregunta = null; this.showPregunta(); };
    if (!o || o.carried) { log(`📷 CoCube ${r.id}: ya no está lo que estudiaba`); fin(); return false; }
    if (!a) return false;
    fin();
    if (a.accion === "ignorar") { (st.vistos ??= {})[st.id] = true; log(`📷 CoCube ${r.id} no hace caso de lo que hay en (${st.src.x}, ${st.src.y})`); return false; }
    (st.aprendidos ??= []).push(a.clase.nombre); st.src.nombre = a.clase.nombre;
    // lo que decidas vale para todo lo que reconozca igual en esta misión
    for (const q of s.reglas) q.clases = q.clases.filter((i) => i !== a.clase.id);
    s.reglas = s.reglas.filter((q) => q.clases.length);
    log(`🎓 CoCube ${r.id} ha aprendido qué es: ID${a.clase.id} «${a.clase.nombre}»`);
    const p = state.pois.puntos.find((x) => x.id === a.poi) || null;
    if (!p) {
      (st.vistos ??= {})[st.id] = true;
      log(`📡 CoCube ${r.id}${socio ? ` → CoCube ${socio.id}` : ""}: «${a.clase.nombre}» está en (${st.src.x}, ${st.src.y})`);
      return false;
    }
    s.reglas.push({ clases: [a.clase.id], poi: p.id });
    return this.actuar(r, s, st, socio, st.src, p, falla);
  },
  responder(accion, nombre, poi) {
    const q = this.pregunta; if (!q) return;
    if (accion === "ignorar") { q.st.resp = { accion }; return this.cerrarPregunta(); }
    nombre = (nombre || "").trim().slice(0, 24);
    if (!nombre) { let n = 1; while (this.modelo.some((c) => c.nombre === `Desconocido ${n}`)) n++; nombre = `Desconocido ${n}`; }
    let c = this.modelo.find((k) => LocalPlanner.norm(k.nombre) === LocalPlanner.norm(nombre));
    if (!c) {
      if (this.modelo.length >= CAM.maxClases) return log(`🎓 Memoria llena: caben ${CAM.maxClases} clases. Borra alguna o pulsa «Ignorar»`);
      let id = 1; while (this.modelo.some((k) => k.id === id)) id++;
      c = { id, nombre, muestras: [] }; this.modelo.push(c);
    }
    // si la clase está llena, los ejemplos nuevos sustituyen a los más antiguos
    c.muestras = [...c.muestras, ...q.v.map((v) => ({ v, de: q.o.tipo + "-" + q.o.color, luz: q.luz }))].slice(-CAM.maxMuestras);
    this.saveModel(); q.st.resp = { accion: "aprender", clase: c, poi: poi || null }; this.cerrarPregunta();
  },
  cerrarPregunta() { this.pregunta = null; this.showPregunta(); },
  showPregunta() {
    const q = this.pregunta, box = $("#pregunta"); box.classList.toggle("hidden", !q); if (!q) return;
    $("#pr-t").textContent = `El CoCube ${q.robot} ve algo que no conoce`;
    $("#pr-d").textContent = `Está en (${q.src.x}, ${q.src.y}). El robot espera a ${q.lejos} unidades y ya ha tomado 12 ejemplos.` + (q.casi ? ` A lo que más se parece es a «${q.casi.nombre}» (${pct(q.conf)}).` : "");
    const g = $("#pr-img").getContext("2d"), L = LUCES[q.luz][1], k = Math.round(200 * L);
    g.fillStyle = `rgb(${k},${k},${Math.min(255, k + 8)})`; g.fillRect(0, 0, 96, 96); this.drawCosa(g, q.o, 48, 48, 52, L);
    $("#pr-n").value = ""; $("#pr-lista").innerHTML = this.modelo.map((c) => `<option value="${escapeHtml(c.nombre)}"></option>`).join("");
    const quien = q.s.socio ?? (state.drawGrip[q.robot] ? q.robot : null), sel = $("#pr-que");
    sel.innerHTML = '<option value="">Solo aprenderlo y dar las coordenadas</option>' + (quien ? state.pois.puntos.filter((p) => p.tipo !== "peligro" && p.tipo !== "crater")
      .map((p) => `<option value="${escapeHtml(p.id)}">Que el CoCube ${quien} lo lleve a: ${escapeHtml(p.nombre)}</option>`).join("") : "");
    sel.value = quien && q.s.nuevos && [...sel.options].some((o) => o.value === q.s.nuevos) ? q.s.nuevos : "";
    $("#pr-nota").textContent = quien ? "Hará lo mismo con todo lo que reconozca igual durante esta misión." : "Para poder recogerlo, monta la pinza en otro CoCube antes de dar la orden.";
    state.selected = q.robot; renderRobotCards();
    if (innerWidth < 1000) box.scrollIntoView({ block: "center" });
    if (!/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName) && !held.size && !document.querySelector("dialog[open]")) $("#pr-n").focus({ preventScroll: true });
  },

  // ------------------------------------------------------------ lo que ha visto la cámara, con sus coordenadas
  avistar() {
    if (!state.demo || this.modo !== "aprender") return;
    const now = performance.now();
    for (const r of Sim.robots) {
      if (!this.on(r.id)) continue;
      for (const d of this.detect(r)) {
        if (d.x < 8 || d.x > 92) continue;
        const p = this.posicion(r, d.x, d.base); let e = this.vistos.get(d.o.id);
        if (!e || Math.hypot(e.x - p.x, e.y - p.y) > 16) this.vistos.set(d.o.id, e = { o: d.o, x: p.x, y: p.y, n: 0, votos: [] });
        e.n = Math.min(20, e.n + 1); e.x += (p.x - e.x) / e.n; e.y += (p.y - e.y) / e.n; e.de = r.id; e.t = now; e.robot = d.robot;
        e.votos = [...e.votos, d.etiqueta].slice(-7);
        e.nombre = [...e.votos].sort((a, b) => e.votos.filter((v) => v === b).length - e.votos.filter((v) => v === a).length)[0];
      }
    }
    for (const [k, e] of this.vistos) {
      const o = e.robot ? null : state.objects.find((q) => q.id === k);
      if (e.robot ? now - e.t > 2500 : !o || o.carried || Math.hypot(o.x - e.x, o.y - e.y) > 16) this.vistos.delete(k);
    }
    const list = [...this.vistos.values()].filter((e) => e.n >= 4), firma = list.map((e) => [e.nombre, Math.round(e.x / 2), Math.round(e.y / 2)]).join("|") + JSON.stringify(state.drawGrip);
    if (firma === this.firmaVistos) return; this.firmaVistos = firma;
    const box = $("#cam-vistos"); box.innerHTML = list.length ? "" : '<span class="muted tiny">Todavía nada.</span>';
    for (const e of list) {
      const d = document.createElement("div"), nose = e.nombre === "desconocido", x = Math.round(e.x), y = Math.round(e.y); d.className = "obj-item";
      d.innerHTML = `${e.robot ? "🤖 " : nose ? "❓ " : ""}<b></b><span class="muted">(${x}, ${y})</span>`; d.querySelector("b").textContent = e.nombre;
      if (!e.robot) {
        const b = document.createElement("button"); b.textContent = nose ? "¿Qué es?" : "📡 Recoger";
        b.title = nose ? "El robot se queda a distancia, lo estudia y te pregunta" : "Pasa las coordenadas a otro CoCube con pinza y propone un plan";
        b.onclick = () => (nose ? this.mirarUno(e) : this.pedirRecogida(e)); d.appendChild(b);
      }
      box.appendChild(d);
    }
  },
  conPinza(menos) { return state.robots.find((q) => q.online && q.id !== menos && state.drawGrip[q.id])?.id ?? null; },
  mirarUno(e) {
    const socio = this.conPinza(e.de), src = { id: "obj" + e.o.id, nombre: "algo desconocido", tipo: "objeto", x: Math.round(e.x), y: Math.round(e.y) };
    const st = { fase: "mirar", id: e.o.id, src, giro: 0, wps: [], ign: {}, aqui: {}, hechos: [], drops: {}, t: 0 };
    send({ t: "plan", plan: [{ robot: e.de, accion: "camara", reglas: [], socio, informar: !state.drawGrip[e.de], curioso: true, nuevos: null, uno: true, st },
      ...(socio ? [{ robot: socio, accion: "apoyo", jefe: e.de }] : [])] });
  },
  pedirRecogida(e) {
    const quien = this.conPinza(e.de), x = Math.round(e.x), y = Math.round(e.y);
    if (!quien) return log("📡 Para recogerlo hace falta la pinza en otro CoCube: móntala en «Módulos montados»");
    const text = `El CoCube ${quien} recoge una muestra en (${x}, ${y}) y la lleva a la base`, p = LocalPlanner.plan(text); if (!p?.plan?.length) return;      // el motivo ya está en el registro
    const r = Sim.get(e.de), w = Math.hypot(r.x - x, r.y - y) < CAM.lejos ? this.mirador(r, { x, y }) : null;
    if (w) p.plan.unshift({ robot: e.de, accion: "ir_a", x: w.x, y: w.y, nota: "dejar sitio al otro robot" });
    $("#ai-text").value = text; log(`📡 CoCube ${e.de} → CoCube ${quien}: «${e.nombre}» está en (${x}, ${y})`); showPlan(p);
    log("💡 Para llevarlo a otro sitio, cambia «la base» en la orden y pulsa «Planificar»");
  },
  // Al conducir a mano: el que lleva cámara y no lleva pinza se queda a CAM.lejos de lo que ve
  frena(r, x, y) {
    if (!this.guardar || !this.on(r.id) || state.drawGrip[r.id]) return false;
    const f = this.inFrame(r).find((q) => Math.abs(q.x - 50) < 40 && Math.hypot(q.o.x - x, q.o.y - y) < CAM.lejos && Math.hypot(q.o.x - x, q.o.y - y) < Math.hypot(q.o.x - r.x, q.o.y - r.y));
    if (!f) return false;
    if (Sim.time - (r.avisoDist ?? -9) > 4) {
      r.avisoDist = Sim.time; const c = f.o.robot ? null : this.classify(this.features(f.o.tipo, f.o.color, f.d)).clase;
      log(`📏 CoCube ${r.id} se para a ${Math.round(Math.hypot(f.o.x - r.x, f.o.y - r.y))} unidades de ${f.o.robot ? "el " + f.o.nombre : c ? `«${c.nombre}»` : "algo desconocido"}, en (${Math.round(f.o.x)}, ${Math.round(f.o.y)}), para dejar sitio`.replace("de el ", "del "));
    }
    return true;
  },

  // El que busca se queda mirando el objeto, sin acercarse, hasta que el compañero lo ha cogido
  vigilar(r, s, st, socio, regla, falla, dt) {
    const o = state.objects.find((q) => q.id === st.id), listo = socio.queue[0]?.accion === "apoyo";
    this.encarar(r, st.src); r.status = `vigila «${st.nombre}» a distancia`;
    const seguir = () => { r.vr = 0; state.aviso = null; st.fase = "girar"; st.giro = 0; };
    if (!socio.queue.some((q) => q.accion === "apoyo")) {
      log(`📷 CoCube ${r.id}: el CoCube ${socio.id} ha dejado la misión`); r.vr = 0; state.aviso = null; return true;
    }
    if (!o || (o.carried && o.carried !== socio.id)) { falla(); seguir(); return false; }
    if (!st.enviado) {
      if (!listo) { r.status += ` · espera al CoCube ${socio.id}`; return false; }
      // primero, una ruta que rodee al que vigila; si no la hay, una que lo ignore: al llegar, se apartará
      let ok = false;
      for (const extra of [[{ id: "jefe", x: r.x, y: r.y, r: SEP + 9, nombre: `CoCube ${r.id}` }], []]) {
        this.prep(); LocalPlanner.drops = { ...st.drops }; LocalPlanner.extra = extra;
        const R = LocalPlanner.ctx(socio.id);
        ok = LocalPlanner.pickup(R, st.src) && (!st.poi || LocalPlanner.drop(R, st.poi));
        if (ok) break;
      }
      LocalPlanner.extra = [];
      if (!ok) {                         // quizá otro objeto cierra el paso: se vuelve a intentar más tarde
        if (!st.ign[st.id]) for (const a of LocalPlanner.avisos) log(a);
        falla(); seguir(); return false;
      }
      st.drops = LocalPlanner.drops;
      socio.step = null; socio.queue.unshift(...LocalPlanner.out); st.enviado = true; st.espera = 0;
      state.aviso = { de: r.id, a: socio.id, x: st.src.x, y: st.src.y };
      log(`📡 CoCube ${r.id} → CoCube ${socio.id}: «${st.nombre}» está en (${st.src.x}, ${st.src.y}). Me quedo a ${Math.round(Math.hypot(st.src.x - r.x, st.src.y - r.y))} unidades`);
      return false;
    }
    if (o.carried === socio.id) {        // ya lo tiene: el que busca sigue mientras el otro lo entrega
      st.hechos.push(st.nombre); (st.vistos ??= {})[st.id] = true; seguir();
      if (!st.poi) { log(`📷 CoCube ${socio.id}: lleva «${st.nombre}» en la pinza`); return true; }
      return false;
    }
    if (listo) { falla(); seguir(); return false; }    // terminó sin cogerlo: se volverá a buscar
    if ((st.espera += dt) > 70) {        // el compañero no consigue llegar: se anula ese encargo y se prueba desde otro sitio
      log(`📷 CoCube ${r.id}: el CoCube ${socio.id} no consigue llegar a «${st.nombre}». Lo intentaremos desde otro punto`);
      Sim.raw(socio, "S"); socio.step = null; socio.via = []; socio.queue.splice(0, socio.queue.findIndex((q) => q.accion === "apoyo"));
      falla(); seguir(); st.fase = "ir";
    }
    return false;
  },

  // ------------------------------------------------------------ inicio
  init() {
    this.loadModel(prefs.get("modeloCamara", []));
    $("#cam-luz").innerHTML = Object.entries(LUCES).map(([k, [n]]) => `<option value="${k}">${n}</option>`).join("");
    $("#cam-luz").onchange = (e) => { this.setLuz(e.target.value); log(`💡 Luz: ${LUCES[this.luz][0].toLowerCase()}`); };
    $("#cam-kind").innerHTML = TIPOS.map(([t, c]) => `<option value="${t}-${c}">${baseName(t, c)}</option>`).join("");
    $("#cam-put").onclick = () => this.putInFront();
    $("#cam-mount").onclick = () => { if (state.selected !== null) { this.mount(state.selected, true); log(`📷 CoCube ${state.selected}: cámara montada`); } };
    for (const b of document.querySelectorAll("#cam-modo button")) b.onclick = () => this.setModo(b.dataset.m);
    $("#cam-umbral").oninput = (e) => { this.umbral = e.target.value / 100; $("#cam-umbral-v").textContent = e.target.value + " %"; this.cache = {}; };
    // «Aprender»: un toque guarda 5 ejemplos; si se mantiene pulsado, sigue guardando
    const b = $("#cam-train"); let timer = null, n = 0, last = null;
    const tick = () => { const c = this.capture(n > 0); if (c) { last = c; n++; } return !!c; };
    const stop = () => {
      if (!timer) return; clearInterval(timer); timer = null; b.classList.remove("rec");
      while (n < 5 && tick());
      if (last) log(`🎓 Aprendido ID${last.id} «${last.nombre}»: ${n} ejemplos nuevos, ${last.muestras.length} en total`);
    };
    const start = () => { if (timer) return; n = 0; last = null; if (!tick()) return; b.classList.add("rec"); timer = setInterval(tick, 150); };
    b.addEventListener("pointerdown", start);
    for (const ev of ["pointerup", "pointerleave", "pointercancel", "blur"]) b.addEventListener(ev, stop);
    b.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.repeat) { e.preventDefault(); start(); } });
    b.addEventListener("keyup", (e) => { if (e.key === "Enter") stop(); });
    $("#cam-quick").onclick = () => { this.trainKinds(TIPOS); log(`🎓 Entrenamiento de ejemplo: 9 clases con luz «${LUCES[this.luz][0].toLowerCase()}»`); };
    $("#cam-forget").onclick = () => { if (this.modelo.length && confirm("¿Borrar todo lo que ha aprendido la cámara?")) { this.modelo = []; this.saveModel(); log("🧽 Memoria de la cámara borrada"); } };
    $("#cam-exam").onclick = () => this.showExam();
    $("#cam-export").onclick = () => Extras.download("modelo-camara.json", JSON.stringify(this.modelo, null, 1), "application/json");
    $("#cam-import").onclick = () => $("#cam-file").click();
    $("#cam-file").onchange = async (e) => {
      const f = e.target.files[0]; e.target.value = ""; if (!f) return;
      try { if (f.size > 2e6 || !this.loadModel(JSON.parse(await f.text()))) throw 0; this.saveModel(); log(`🎓 Modelo cargado: ${this.modelo.length} clases`); }
      catch { log("⚠️ Ese archivo no es un modelo de cámara válido"); }
    };
    this.setModo("aprender"); this.renderModel(); this.renderPanel();
    $("#cam-curiosa").checked = this.curioso; $("#cam-curiosa").onchange = (e) => { this.curioso = e.target.checked; prefs.set("camCuriosa", this.curioso); };
    $("#cam-dist").checked = this.guardar; $("#cam-dist").onchange = (e) => { this.guardar = e.target.checked; prefs.set("camDistancia", this.guardar); };
    $("#pr-si").onclick = () => this.responder("aprender", $("#pr-n").value, $("#pr-que").value);
    $("#pr-no").onclick = () => this.responder("ignorar");
    $("#pr-n").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#pr-si").click(); });
    setInterval(() => {
      this.avistar(); const q = this.pregunta;                 // si la misión se ha cancelado, la pregunta ya no tiene sentido
      if (q && !Sim.get(q.robot)?.queue.some((k) => k.st === q.st)) { state.aviso = null; this.cerrarPregunta(); }
    }, 200);
    let sel = null;
    setInterval(() => { const k = state.selected + "|" + this.robot()?.id; if (sel !== k) { sel = k; this.renderPanel(); } this.render(); }, 100);
  },
};
