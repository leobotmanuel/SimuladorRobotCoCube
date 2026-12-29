// =====================================================================
//  Centro de Control Lunar · interfaz web
//  Se conecta por WebSocket a la ESP32-S3 (ws://<ip>/ws).
//  Modo DEMO (sin hardware): abre index.html?demo  o el archivo local.
// =====================================================================
"use strict";

const $ = (s) => document.querySelector(s);
// colores de los robots: ni rojo ni magenta ni cian, que son los de los objetos y las muestras
const COLORS = ["#3ddc84", "#ffb547", "#b38cff", "#e8f06a", "#7affd4", "#ff9f6b", "#9ad0ff", "#d6c4a8"];
const POI_STYLE = {
  base:    { color: "#3ddc84", icon: "⌂" },
  crater:  { color: "#9aa3b5", icon: "◎" },
  muestra: { color: "#4fd1ff", icon: "❄" },
  antena:  { color: "#ffb547", icon: "📡" },
  peligro: { color: "#ff4d5e", icon: "⚠" },
  reciclaje: { color: "#a6e22e", icon: "♻" },
};
const DEFAULT_POIS = {
  mapa: { nombre: "Polo Sur Lunar", xmin: 0, xmax: 500, ymin: 0, ymax: 400 },
  relieve: "mapa_claro.jpg",
  puntos: [
    { id: "base", nombre: "Base Artemis", x: 90, y: 305, tipo: "base" },
    { id: "antena", nombre: "Antena de comunicaciones", x: 100, y: 95, tipo: "antena" },
    { id: "cabeus", nombre: "Cráter Cabeus", x: 255, y: 130, tipo: "crater", radio: 44 },
    { id: "reciclaje", nombre: "Depósito de reciclaje", x: 410, y: 95, tipo: "reciclaje" },
    { id: "crater", nombre: "Cráter Shackleton", x: 385, y: 300, tipo: "crater", radio: 38 },
  ],
  crateres: [[251.2, 204.7, 7.1], [276.8, 306.0, 16.9], [290.5, 104.2, 19.9], [256.2, 48.3, 25.0], [430.7, 277.5, 14.0], [24.2, 279.1, 16.4], [369.6, 237.9, 15.0], [455.3, 192.1, 13.2], [23.3, 96.0, 15.2], [66.2, 244.3, 22.7], [456.0, 385.0, 14.2], [278.5, 263.9, 15.8], [395.8, 200.7, 10.9], [434.2, 174.6, 14.4], [137.6, 19.5, 10.7], [295.9, 184.5, 18.0], [245.0, 359.1, 15.3], [225.6, 14.4, 13.0], [290.2, 372.3, 4.7], [369.2, 370.4, 17.3], [313.8, 71.8, 18.3], [113.3, 234.6, 7.4], [333.5, 371.9, 6.4], [11.6, 46.2, 8.7], [380.5, 17.8, 11.9], [66.2, 373.0, 11.3], [334.7, 38.8, 16.8], [103.1, 361.2, 12.8], [272.2, 334.5, 5.6], [372.3, 81.6, 13.9], [153.4, 138.3, 6.3], [248.8, 308.7, 10.0], [471.9, 347.4, 9.4], [206.5, 305.5, 17.8]],
};
// Ejemplos según los puntos del mapa cargado (tapete 500 x 400 o 300 x 200)
// Cada ejemplo lleva su grupo: lugares, coordenadas o recogida de muestras y objetos
const EXAMPLES_500 = [
  ["lugar", "El CoCube 1 explora el cráter Shackleton y vuelve a la base"],
  ["lugar", "Todos los CoCube a la antena"],
  ["lugar", "El CoCube 2 lleva los residuos de la base al depósito de reciclaje"],
  ["lugar", "CoCube 2, patrulla alrededor del cráter Cabeus"],
  ["xy", "El CoCube 1 va a (250, 200)"],
  ["xy", "El CoCube 2 va a (150, 120), luego a (350, 120) y vuelve a la base"],
  ["xy", "CoCube 1, ve a x 440 y 360 y vuelve a la base"],
  ["obj", "El CoCube 1 recoge la muestra roja y la lleva a la base"],
  ["obj", "El CoCube 2 coge el objeto cian y lo deja en el depósito de reciclaje"],
  ["obj", "El CoCube 2 recoge el objeto magenta y lo deja en (450, 360)"],
  ["obj", "Los CoCube 1 y 2 recogen todas las muestras y las llevan a la base"],
  ["obj", "El CoCube 1 recoge una muestra en (300, 220) y la lleva a la base"],
];
const EXAMPLES_300 = [
  ["lugar", "El CoCube 1 explora el cráter Shackleton y vuelve a la base"],
  ["lugar", "Todos los CoCube a la antena"],
  ["lugar", "CoCube 2, patrulla alrededor del campo de rocas"],
  ["xy", "El CoCube 1 va a (240, 40)"],
  ["xy", "El CoCube 2 va a (80, 60), luego a (220, 60) y vuelve a la base"],
  ["obj", "El CoCube 2 recoge hielo y lo lleva a la base"],
  ["obj", "El CoCube 1 recoge la muestra roja y la lleva a la base"],
  ["obj", "El CoCube 2 recoge el objeto cian y lo deja en (260, 170)"],
  ["obj", "Los CoCube 1 y 2 recogen todos los objetos y los llevan a la base"],
];
const EXAMPLE_GROUPS = { lugar: "📍 Lugares", xy: "🧭 Coordenadas", obj: "🦾 Recoger muestras y objetos" };
const examples = () => (state.pois.puntos.some((p) => p.id === "reciclaje") ? EXAMPLES_500 : EXAMPLES_300);

const state = {
  robots: [], selected: null, pois: DEFAULT_POIS, link: false, ai: false,
  // DEMO: con ?demo, abierto como archivo, o servido por HTTPS (GitHub Pages…): la placa solo sirve HTTP,
  // así que una página HTTPS nunca tiene estación base detrás
  demo: /[?&]demo/.test(location.search) || location.protocol === "file:" || location.protocol === "https:",
  pendingPlan: null, trails: {}, t0: Date.now(),
  showTrails: true,   // casilla «Marcar trayectoria»
};
const TRAIL_MAX = 1500;   // puntos guardados por robot

// Relieve sombreado del mapa (imagen opcional indicada en pois.json: "relieve")
const reliefImg = new Image();
let reliefSrc = "";
function loadRelief() {
  const src = state.pois.relieve || "";
  if (src === reliefSrc) return;
  reliefSrc = src;
  if (src) reliefImg.src = src;
}
const reliefReady = () => !!reliefSrc && reliefImg.complete && reliefImg.naturalWidth > 0;

// Preferencias guardadas en el navegador (si el navegador lo permite)
const prefs = {
  get(k, def) { try { const v = localStorage.getItem("ccl." + k); return v === null ? def : JSON.parse(v); } catch { return def; } },
  set(k, v) { try { localStorage.setItem("ccl." + k, JSON.stringify(v)); } catch {} },
};

// ------------------------------------------------------------------ log
function log(msg) {
  const el = $("#log");
  const d = document.createElement("div");
  const t = new Date().toLocaleTimeString("es-ES", { hour12: false });
  d.innerHTML = `<time>${t}</time>`;
  d.appendChild(document.createTextNode(msg));
  el.appendChild(d);
  while (el.children.length > 300) el.firstChild.remove();
  el.scrollTop = el.scrollHeight;
}

// ------------------------------------------------------------ transporte
let ws = null, wsFails = 0;
function send(obj) {
  if (state.demo) return Sim.handle(obj);
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj));
  else log("⚠️ Sin enlace con la estación base");
}

function connect() {
  if (state.demo) { startDemo(); return; }
  const fail = () => {
    setLink(false);
    if (++wsFails >= 3 && !state.robots.length) {
      log("No hay estación base: activando MODO DEMO");
      state.demo = true; startDemo(); return;
    }
    setTimeout(connect, 1500);
  };
  try {
    ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`);
  } catch (err) {               // Chrome lanza un error aquí (contenido mixto, URL no válida…): directo a DEMO
    log("No se puede abrir el enlace con la estación base: activando MODO DEMO");
    state.demo = true; startDemo(); return;
  }
  // si en 4 s no abre ni falla (red que no contesta), se cuenta como intento fallido
  const guard = setTimeout(() => { if (ws.readyState !== WebSocket.OPEN) { ws.onclose = null; try { ws.close(); } catch {} fail(); } }, 4000);
  ws.onopen = () => { clearTimeout(guard); wsFails = 0; setLink(true); log("🔗 Enlace con la estación base establecido"); };
  ws.onclose = () => { clearTimeout(guard); fail(); };
  ws.onmessage = (e) => { try { onMessage(JSON.parse(e.data)); } catch (err) { console.error(err); } };
}

function startDemo() {
  $("#st-link").textContent = "DEMO";
  $("#st-link").className = "pill demo";
  state.ai = true; setAI(true, "IA LOCAL");
  Sim.start(onMessage);
  log("🧪 Modo demostración: 2 CoCube simulados");
}

function setLink(on) {
  state.link = on;
  const el = $("#st-link");
  el.textContent = on ? "ENLACE OK" : "SIN ENLACE";
  el.className = "pill " + (on ? "on" : "off");
}
function setAI(on, label) {
  const el = $("#st-ai");
  el.textContent = label || (on ? "IA ONLINE" : "IA LOCAL");
  el.className = "pill " + (on ? "on" : "demo");
}

// ------------------------------------------------------------ mensajes
function onMessage(m) {
  switch (m.t) {
    case "hello":
      if (state.demo) break;
      state.ai = !!m.ai; setAI(m.ai);
      if (m.mic) log("👏 Micrófono de la placa activo: dos palmadas seguidas = PARADA GENERAL");
      if (!m.ai) log("ℹ️ IA en la nube no disponible: se usará el intérprete local de órdenes");
      if (m.cam) {
        $("#cam-panel").classList.remove("hidden");
        $("#cam").src = `http://${location.hostname}:${m.camPort}/stream`;
      }
      break;
    case "state":
      updateRobots(m.data.robots || []);
      if (typeof m.mic === "number" && m.mic >= 0) {
        const el = $("#st-mic"); el.classList.remove("hidden");
        el.querySelector("i").style.width = m.mic + "%";
        el.classList.toggle("loud", m.mic >= 70);
      }
      break;
    case "log": log(m.msg); break;
    case "ai_plan":
      if (!m.local) {          // plan de la IA en la nube: dentro del tapete y sin cruzar cráteres
        const r = LocalPlanner.sanitize(m.plan);
        m = { ...m, plan: r.plan, explicacion: (m.explicacion || "") + (r.desvios ? ` · revisado: ${r.desvios} desvío${r.desvios > 1 ? "s" : ""} añadido${r.desvios > 1 ? "s" : ""}` : "") };
      }
      showPlan(m); break;
    case "ai_error":
      log("❌ IA: " + m.msg);
      { const p = LocalPlanner.plan($("#ai-text").value); if (p) showPlan(p); }
      break;
  }
}

// ------------------------------------------------------------ robots
function updateRobots(list) {
  state.robots = list;
  for (const r of list) trackGrip(r);
  renderGripDraw();
  for (const r of list) {
    const tr = (state.trails[r.id] ||= []);
    const last = tr[tr.length - 1];
    if (!state.showTrails) continue;   // con la casilla desmarcada no se registra el recorrido
    if (!last || Math.hypot(last.x - r.x, last.y - r.y) > 2) { tr.push({ x: r.x, y: r.y }); if (tr.length > TRAIL_MAX) tr.shift(); }
  }
  if (state.selected === null && list.length) state.selected = list[0].id;
  const online = list.filter((r) => r.online).length;
  $("#st-robots").textContent = `${online} COCUBE`;
  $("#st-robots").className = "pill " + (online ? "on" : "");
  renderRobotCards();
  updateGripLabel();
}

const escapeHtml = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function renderRobotCards() {
  const box = $("#robots");
  if (!state.robots.length) return;
  box.innerHTML = "";
  for (const r of state.robots) {
    const c = COLORS[(r.id - 1) % COLORS.length];
    const div = document.createElement("div");
    div.className = "robot" + (r.id === state.selected ? " sel" : "") + (r.online ? "" : " offline");
    const bat = r.bat >= 0 ? r.bat : null;   // el programa MicroBlocks puede no enviar batería
    div.innerHTML = `<b><span class="dot" style="background:${c}"></span>CoCube ${r.id}</b>
      <div class="meta">x ${Math.round(r.x)} · y ${Math.round(r.y)} · ${Math.round(r.yaw)}°</div>
      <div class="meta">${r.online ? r.status : "sin señal"}${r.pasos ? " · " + r.pasos + " pasos" : ""}</div>
      <div class="meta">pinza: ${gripText(r.pinza)}${(() => { const o = state.objects.find((q) => q.carried === r.id); return o ? " · lleva " + escapeHtml(o.nombre) : ""; })()}</div>
      ${bat === null ? "" : `<div class="bat"><i style="width:${bat}%;background:${bat < 25 ? "var(--bad)" : "var(--ok)"}"></i></div>`}`;
    div.onclick = () => { state.selected = r.id; renderRobotCards(); updateGripLabel(); };
    box.appendChild(div);
  }
}

// ------------------------------------------------------------ mapa
const canvas = $("#map"), ctx = canvas.getContext("2d");
const stars = Array.from({ length: 120 }, () => [Math.random(), Math.random(), Math.random()]);
const craters = Array.from({ length: 26 }, () => [Math.random(), Math.random(), 6 + Math.random() * 26]);

// El lienzo toma la proporción del tapete (500 x 400 → 5:4)
function fitCanvas() {
  const m = state.pois.mapa, pad = 30, W = canvas.width;
  canvas.height = Math.round(2 * pad + (W - 2 * pad) * (m.ymax - m.ymin) / (m.xmax - m.xmin));
}

function toPx(x, y) {
  const m = state.pois.mapa, W = canvas.width, H = canvas.height, pad = 30;
  const px = pad + ((x - m.xmin) / (m.xmax - m.xmin)) * (W - 2 * pad);
  let py = pad + ((y - m.ymin) / (m.ymax - m.ymin)) * (H - 2 * pad);
  if (m.invertirY) py = H - py;
  return [px, py];
}
function fromPx(px, py) {
  const m = state.pois.mapa, W = canvas.width, H = canvas.height, pad = 30;
  if (m.invertirY) py = H - py;
  return [m.xmin + ((px - pad) / (W - 2 * pad)) * (m.xmax - m.xmin),
          m.ymin + ((py - pad) / (H - 2 * pad)) * (m.ymax - m.ymin)];
}

function draw() {
  const W = canvas.width, H = canvas.height;
  const g = ctx.createRadialGradient(W * 0.4, H * 0.35, 50, W / 2, H / 2, W * 0.75);
  g.addColorStop(0, "#3a3f4b"); g.addColorStop(1, "#16181e");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const mm = state.pois.mapa, k = (W - 60) / (mm.xmax - mm.xmin);
  const relief = reliefReady();
  if (relief) {
    // relieve sombreado: la misma imagen que el tapete impreso
    const [ax, ay] = toPx(mm.xmin, mm.ymin), [bx, by] = toPx(mm.xmax, mm.ymax);
    ctx.drawImage(reliefImg, Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay));
  }
  // cráteres: los fijos del mapa (los mismos que el tapete impreso) o, si el mapa no trae, al azar
  const list = relief ? [] : state.pois.crateres ? state.pois.crateres.map(([x, y, r]) => [...toPx(x, y), r * k]) : craters.map(([x, y, r]) => [x * W, y * H, r]);
  for (const [x, y, r] of list) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.06)"; ctx.stroke();
  }
  // cuadrícula
  ctx.strokeStyle = relief ? "rgba(40,110,170,.35)" : "rgba(79,209,255,.08)"; ctx.lineWidth = 1;
  // cuadrícula con el mismo paso en X e Y (50 unidades en un tapete de 500 x 400)
  const m = state.pois.mapa, step = (m.xmax - m.xmin) / 10;
  ctx.font = "10px monospace"; ctx.fillStyle = "rgba(125,141,176,.7)";
  for (let gx = m.xmin; gx <= m.xmax + 0.01; gx += step) {
    const [x0, y0] = toPx(gx, m.ymin), [x1, y1] = toPx(gx, m.ymax);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.fillText(Math.round(gx), x0, Math.max(y0, y1) + 4);
  }
  for (let gy = m.ymin; gy <= m.ymax + 0.01; gy += step) {
    const [a0, b0] = toPx(m.xmin, gy), [a1, b1] = toPx(m.xmax, gy);
    ctx.beginPath(); ctx.moveTo(a0, b0); ctx.lineTo(a1, b1); ctx.stroke();
    ctx.textAlign = "right"; ctx.textBaseline = "middle"; ctx.fillText(Math.round(gy), a0 - 4, b0);
  }
  // puntos de interés
  for (const p of state.pois.puntos) {
    const [x, y] = toPx(p.x, p.y), st = POI_STYLE[p.tipo] || POI_STYLE.crater;
    ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fillStyle = st.color + "22"; ctx.fill();
    ctx.setLineDash([4, 4]); ctx.strokeStyle = st.color; ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = st.color; ctx.font = "18px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(st.icon, x, y);
    ctx.font = "12px sans-serif";
    if (relief) {   // sobre el relieve claro: texto oscuro con halo claro, como en el papel
      ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.strokeText(p.nombre, x, y + 34);
      ctx.fillStyle = "#1c3f8f";
    } else ctx.fillStyle = "#dbe6ff";
    ctx.fillText(p.nombre, x, y + 34);
  }
  // objetos para recoger (los que lleva un robot se dibujan con él)
  const kpx = (canvas.width - 60) / (state.pois.mapa.xmax - state.pois.mapa.xmin);
  for (const o of state.objects) {
    if (o.carried || !objVisible(o)) continue;
    const [ox, oy] = toPx(o.x, o.y), h = (OBJ_SIZE * kpx) / 2;
    drawThing(o, ox, oy, 2 * h);
    ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(7,11,20,.75)"; ctx.strokeText(o.nombre, ox, oy - h - 5);
    ctx.fillStyle = "#f3f1eb"; ctx.fillText(o.nombre, ox, oy - h - 5);
  }
  // mientras se arrastra: las zonas que el trayecto no puede cruzar, en rojo si el dedo está dentro
  if (drag.down && drag.moved && !state.placing) {
    const last = drag.points[drag.points.length - 1];
    for (const z of LocalPlanner.zones().filter((q) => q.zona)) {
      const [zx, zy] = toPx(z.x, z.y), inside = Math.hypot(last.x - z.x, last.y - z.y) < z.r;
      ctx.save(); ctx.setLineDash([5, 5]); ctx.lineWidth = inside ? 3 : 1.5;
      ctx.strokeStyle = inside ? "#ff4d4d" : "rgba(255,180,120,.7)";
      ctx.beginPath(); ctx.arc(zx, zy, z.r * kpx, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
  }
  // plan propuesto (antes de aprobarlo): ruta de cada robot y dónde usa la pinza o analiza
  if (state.pendingPlan?.length) {
    const cur = {};
    for (const r of state.robots) cur[r.id] = toPx(r.x, r.y);
    ctx.save(); ctx.setLineDash([4, 5]); ctx.lineWidth = 2;
    for (const s of state.pendingPlan) {
      const c = COLORS[(s.robot - 1) % COLORS.length], from = cur[s.robot];
      if (!from) continue;
      if (s.accion === "ir_a") {
        const to = toPx(s.x, s.y);
        ctx.strokeStyle = c; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.moveTo(...from); ctx.lineTo(...to); ctx.stroke();
        ctx.setLineDash([]); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(...to, s.pasar ? 2.5 : 4.5, 0, Math.PI * 2); ctx.fill(); ctx.setLineDash([4, 5]);
        cur[s.robot] = to;
      } else if (s.accion === "pinza" || (s.accion === "color" && s.color === "amarillo")) {
        ctx.font = "13px sans-serif"; ctx.textAlign = "center"; ctx.globalAlpha = 1;
        ctx.fillText(s.accion === "pinza" ? (s.estado === "cerrar" ? "✊" : "✋") : "🔬", from[0] + 10, from[1] - 8);
      }
    }
    ctx.restore();
  }
  // trayecto que se está dibujando o que se ha enviado
  for (const path of [drag.points, ...Object.values(drawnPaths)]) {
    if (!path || path.length < 2) continue;
    ctx.save(); ctx.strokeStyle = path === drag.points ? "#ffffff" : "rgba(255,255,255,.7)";
    ctx.lineWidth = path === drag.points ? 3 : 2; ctx.setLineDash([7, 6]); ctx.beginPath();
    path.forEach((p, i) => { const [x, y] = toPx(p.x, p.y); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.stroke(); ctx.restore();
  }
  // rastros y robots
  for (const r of state.robots) {
    const c = COLORS[(r.id - 1) % COLORS.length];
    const tr = state.trails[r.id] || [];
    if (state.showTrails && tr.length > 1) {
      ctx.strokeStyle = c + "aa"; ctx.lineWidth = 2; ctx.setLineDash([2, 5]); ctx.beginPath();
      tr.forEach((p, i) => { const [x, y] = toPx(p.x, p.y); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.lineTo(...toPx(r.x, r.y));
      ctx.stroke(); ctx.setLineDash([]);
    }

    const [x, y] = toPx(r.x, r.y);
    const a = (r.yaw * Math.PI) / 180 * (state.pois.mapa.invertirY ? -1 : 1);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.globalAlpha = r.online ? 1 : 0.35;
    if (r.id === state.selected) { ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.stroke(); }
    if (state.drawGrip[r.id]) {   // pinza delante del robot: dos mordazas que se abren o se cierran
      const op = gripOpening(r.pinza);
      const ang = 0.08 + op * 0.55;           // ángulo de cada mordaza (rad)
      ctx.fillStyle = "#c9d3e6"; ctx.strokeStyle = "#1b2436"; ctx.lineWidth = 1.2;
      ctx.fillRect(12, -9, 4, 18); ctx.strokeRect(12, -9, 4, 18);   // soporte
      for (const sgn of [-1, 1]) {
        ctx.save(); ctx.translate(15, sgn * 6); ctx.rotate(sgn * ang);
        ctx.beginPath(); ctx.moveTo(0, -2.5); ctx.lineTo(15, -1.5); ctx.lineTo(16, sgn * -2.5); ctx.lineTo(15, 1.5); ctx.lineTo(0, 2.5); ctx.closePath();
        ctx.fill(); ctx.stroke(); ctx.restore();
      }
    }
    {   // lo que lleva en la pinza (si se dibuja ese tipo)
      const held = state.objects.find((o) => o.carried === r.id);
      if (held && objVisible(held)) drawThing(held, GRIP_REACH * kpx, 0, OBJ_SIZE * kpx);
    }
    ctx.fillStyle = c; ctx.fillRect(-13, -13, 26, 26);
    ctx.fillStyle = "#070b14"; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(4, -7); ctx.lineTo(4, 7); ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(7,11,20,.8)"; ctx.strokeText(`CoCube ${r.id}`, x, y - 27);
    ctx.fillStyle = "#fff"; ctx.fillText(`CoCube ${r.id}`, x, y - 27);
  }
  // reloj de misión
  const s = Math.floor((Date.now() - state.t0) / 1000);
  $("#st-clock").textContent = "T+" + [s / 3600, (s / 60) % 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, "0")).join(":");
  requestAnimationFrame(draw);
}

// Toque o clic = ir a ese punto · arrastrar el dedo o el ratón = dibujar el trayecto
// (en el modo «Colocar en el mapa», el toque coloca un objeto)
const drag = { down: false, moved: false, points: null, sx: 0, sy: 0 };
const drawnPaths = {};                 // último trayecto enviado a cada robot (se borra al llegar)
const MAX_WAYPOINTS = 30;
function mapPoint(e) {
  const rect = canvas.getBoundingClientRect();
  const [x, y] = fromPx((e.clientX - rect.left) * (canvas.width / rect.width), (e.clientY - rect.top) * (canvas.height / rect.height));
  const m = state.pois.mapa;
  return { x: Math.min(m.xmax, Math.max(m.xmin, x)), y: Math.min(m.ymax, Math.max(m.ymin, y)) };
}
function simplify(pts, tol) {            // Douglas-Peucker: quita puntos casi alineados
  if (pts.length < 3) return pts.slice();
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let iMax = 0, dMax = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
    const d = Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / L;
    if (d > dMax) { dMax = d; iMax = i; }
  }
  if (dMax <= tol) return [a, b];
  return [...simplify(pts.slice(0, iMax + 1), tol).slice(0, -1), ...simplify(pts.slice(iMax), tol)];
}
canvas.addEventListener("pointerdown", (e) => {
  if (e.button !== undefined && e.button > 0) return;
  canvas.setPointerCapture(e.pointerId);
  const p = mapPoint(e);
  Object.assign(drag, { down: true, moved: false, points: [p], sx: e.clientX, sy: e.clientY });
  e.preventDefault();
});
canvas.addEventListener("pointermove", (e) => {
  if (!drag.down) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 10) drag.moved = true;
  if (!drag.moved || state.placing) return;
  const p = mapPoint(e), last = drag.points[drag.points.length - 1];
  if (Math.hypot(p.x - last.x, p.y - last.y) >= 3) drag.points.push(p);
  e.preventDefault();
});
function endDrag(e) {
  if (!drag.down) return;
  drag.down = false;
  const pts = drag.points; drag.points = null;
  if (state.placing) {                                   // colocar un objeto
    const p = pts[pts.length - 1];
    addObject(p.x, p.y, $("#obj-name").value); $("#obj-name").value = "";
    state.placing = false; $("#obj-place").classList.remove("on"); $("#obj-place").textContent = "Colocar en el mapa";
    return;
  }
  if (state.selected === null) return log("Selecciona un CoCube");
  const id = state.selected;
  if (!drag.moved) {                                     // toque o clic: ir a un punto, rodeando los cráteres
    const p = pts[0];
    const r = LocalPlanner.sanitize([{ robot: id, accion: "ir_a", x: Math.round(p.x), y: Math.round(p.y) }]);
    if (!r.plan.length) return;
    send({ t: "plan", plan: r.plan });
    const robot = state.robots.find((q) => q.id === id);
    if (r.desvios) drawnPaths[id] = [{ x: robot.x, y: robot.y }, ...r.plan.map((s) => ({ x: s.x, y: s.y }))];
    const end = r.plan[r.plan.length - 1];
    log(`🎯 CoCube ${id} → (${end.x}, ${end.y})` + (r.desvios ? ` rodeando ${[...new Set(r.plan.filter((s) => s.desvio).map((s) => s.nota.replace("rodear ", "")))].join(" y ")}` : ""));
    return;
  }
  // arrastre: trayecto de puntos intermedios
  let way = simplify(pts, 4);              // también el punto donde empezó el dedo: el robot va primero allí
  if (way.length > MAX_WAYPOINTS) {
    const step = way.length / MAX_WAYPOINTS;
    way = Array.from({ length: MAX_WAYPOINTS }, (_, i) => way[Math.min(way.length - 1, Math.round((i + 1) * step) - 1)]);
  }
  way = way.filter((p, i) => i === way.length - 1 || i === 0 || Math.hypot(p.x - way[i - 1].x, p.y - way[i - 1].y) >= 14);
  // los puntos que caen dentro de un cráter o de una zona de peligro se quitan (el último no:
  // se lleva al borde); el planificador rodea esas zonas por fuera entre los que quedan
  const zonas = LocalPlanner.zones().filter((z) => z.zona);
  const dentro = (p) => zonas.find((z) => Math.hypot(p.x - z.x, p.y - z.y) < z.r);
  const quitados = way.filter((p, i) => i < way.length - 1 && dentro(p)).length;
  way = way.filter((p, i) => i === way.length - 1 || !dentro(p));
  if (!way.length) return;
  // los puntos intermedios son «de paso» (el robot no se para); solo para en el último
  const draft = way.map((p, i) => ({ robot: id, accion: "ir_a", x: Math.round(p.x), y: Math.round(p.y),
    ...(i < way.length - 1 ? { pasar: true } : {}) }));
  const r = LocalPlanner.sanitize(draft);
  if (!r.plan.length) return;
  send({ t: "plan", plan: r.plan });
  const robot = state.robots.find((q) => q.id === id);
  drawnPaths[id] = [{ x: robot.x, y: robot.y }, ...r.plan.map((p) => ({ x: p.x, y: p.y }))];
  const rodea = [...new Set(r.plan.filter((s) => s.desvio).map((s) => s.nota.replace("rodear ", "")))];
  log(`✏️ CoCube ${id}: trayecto dibujado con ${r.plan.length} punto${r.plan.length > 1 ? "s" : ""}` +
      (rodea.length || quitados ? ` · corregido para rodear ${rodea.join(" y ") || "los cráteres"}` : ""));
}
canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", () => { drag.down = false; drag.points = null; });
// borra el trayecto dibujado cuando el robot llega al final
setInterval(() => {
  for (const [id, path] of Object.entries(drawnPaths)) {
    const r = state.robots.find((q) => q.id === +id), end = path[path.length - 1];
    if (!r || Math.hypot(r.x - end.x, r.y - end.y) < 10) delete drawnPaths[id];
  }
}, 500);

// ------------------------------------------------------------ control manual
const speed = () => +$("#speed").value;
$("#speed").oninput = () => ($("#speed-v").textContent = speed());
function manual(c) {
  if (state.selected === null) return log("Selecciona un CoCube");
  send({ t: "cmd", id: state.selected, c: c === "S" ? "S" : `${c},${speed()}` });
}
document.querySelectorAll(".pad button").forEach((b) => {
  b.addEventListener("pointerdown", () => manual(b.dataset.c));
  if (b.dataset.c !== "S") {
    b.addEventListener("pointerup", () => manual("S"));
    b.addEventListener("pointerleave", (e) => { if (e.buttons) manual("S"); });
  }
});
const KEYS = { w: "F", s: "B", a: "L", d: "R", arrowup: "F", arrowdown: "B", arrowleft: "L", arrowright: "R" };
const held = new Set();
document.addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return;
  const k = e.key.toLowerCase();
  if (k === " ") { e.preventDefault(); stopAll(); return; }
  if (k === "q" && !e.repeat) { grip("A"); return; }
  if (k === "e" && !e.repeat) { grip("C"); return; }
  if (KEYS[k] && !held.has(k)) { held.add(k); manual(KEYS[k]); e.preventDefault(); }
});
document.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  if (held.delete(k) && !held.size) manual("S");
});
function stopAll() { send({ t: "stop_all" }); state.pendingPlan = null; }
$("#btn-stop").onclick = stopAll;
$("#log-clear").onclick = () => { $("#log").innerHTML = ""; };

// INICIO: tapete limpio, sin objetos ni muestras, y los CoCube en la Base Artemis sin pinzas
function homeSpot(i) {                       // sitio de salida del CoCube i (0, 1, …) junto a la base
  const base = state.pois.puntos.find((p) => p.tipo === "base" || p.id === "base") || { x: 90, y: 305 };
  return LocalPlanner.clamp({ x: base.x - 26 + i * 52, y: base.y + 62 });   // debajo del nombre de la base
}
$("#btn-home").onclick = () => {
  stopAll();
  state.objects = []; renderObjects();
  state.placing = false; $("#obj-place").classList.remove("on"); $("#obj-place").textContent = "Colocar en el mapa";
  state.trails = {}; for (const k of Object.keys(drawnPaths)) delete drawnPaths[k];
  $("#ai-result").classList.add("hidden"); state.pendingPlan = null;
  $("#ai-text").value = "";
  for (const r of state.robots) state.drawGrip[r.id] = false;
  prefs.set("pinzasDibujo2", state.drawGrip); gripDrawIds = ""; renderGripDraw();
  if (state.demo) Sim.reset();
  else {                                     // robots reales: vuelven solos, rodeando cráteres
    const ids = state.robots.filter((r) => r.online).map((r) => r.id).sort((a, b) => a - b);
    const plan = ids.map((id, i) => ({ robot: id, accion: "ir_a", ...homeSpot(i), nota: "volver a la Base Artemis" }));
    setTimeout(() => { const r = LocalPlanner.sanitize(plan); if (r.plan.length) send({ t: "plan", plan: r.plan }); }, 300);
  }
  state.t0 = Date.now();
  log("⌂ INICIO: tapete sin objetos ni muestras y CoCube en la Base Artemis, sin pinzas");
};

// ------------------------------------------------------------ trayectorias
state.showTrails = prefs.get("trails", true);
$("#trail-on").checked = state.showTrails;
$("#trail-on").onchange = (e) => {
  state.showTrails = e.target.checked; prefs.set("trails", state.showTrails);
  log(state.showTrails ? "〰️ Trayectorias activadas" : "〰️ Trayectorias ocultas");
};
$("#btn-trail-clear").onclick = () => { state.trails = {}; log("🧹 Trayectorias borradas"); };

// ------------------------------------------------------------ objetos para recoger
//   Los coloca el usuario (coordenadas o toque en el mapa). Se guardan en este navegador.
//   La pinza no tiene sensor: al cerrarse, se da por cogido el objeto que esté justo delante.
const GRIP_REACH = 16;        // unidades del centro del robot al centro de la pinza
const GRIP_CATCH = 11;        // distancia máxima del objeto a la pinza para darlo por cogido
const OBJ_SIZE = 7;           // lado del objeto (cuadrado) o diámetro de la muestra (círculo), en unidades
// Dos tipos: objeto (cuadrado) y muestra (círculo), en rojo, magenta o cian.
const OBJ_COLORS = { rojo: "#ff4d4d", magenta: "#ff3fd8", cian: "#22d3ee" };
const OBJ_COLOR_F = { rojo: "roja", magenta: "magenta", cian: "cian" };   // «muestra roja»
// Los objetos solo viven mientras la web está abierta: al volver a abrirla se empieza
// sin ninguno; «Generar» coloca 3 objetos y 3 muestras al azar.
state.objects = [];
state.drawObj = prefs.get("dibujarObjetos", true);
state.drawMue = prefs.get("dibujarMuestras", true);
$("#draw-obj").checked = state.drawObj; $("#draw-mue").checked = state.drawMue;
$("#draw-obj").onchange = (e) => { state.drawObj = e.target.checked; prefs.set("dibujarObjetos", state.drawObj); };
$("#draw-mue").onchange = (e) => { state.drawMue = e.target.checked; prefs.set("dibujarMuestras", state.drawMue); };
const objVisible = (o) => (o.tipo === "muestra" ? state.drawMue : state.drawObj);
// dibuja un objeto o una muestra centrado en (x, y) del canvas, con lado o diámetro s
function drawThing(o, x, y, s) {
  ctx.fillStyle = OBJ_COLORS[o.color] || "#ffd23f"; ctx.strokeStyle = "#0b1020"; ctx.lineWidth = 1.5;
  if (o.tipo === "muestra") { ctx.beginPath(); ctx.arc(x, y, s / 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  else { ctx.fillRect(x - s / 2, y - s / 2, s, s); ctx.strokeRect(x - s / 2, y - s / 2, s, s); }
}
try { localStorage.removeItem("ccl.objetos"); } catch {}   // restos de versiones anteriores
state.placing = false;
const saveObjects = () => {};                       // a propósito: no se guardan entre sesiones
const freeObjId = () => { let n = 1; while (state.objects.some((o) => o.id === n)) n++; return n; };
function baseName(tipo, color) {                    // «Objeto rojo», «Muestra roja»
  return tipo === "muestra" ? `Muestra ${OBJ_COLOR_F[color]}` : `Objeto ${color}`;
}
function freeObjName(tipo = $("#obj-tipo").value, color = $("#obj-color").value) {
  const b = baseName(tipo, color), used = (n) => state.objects.some((o) => LocalPlanner.norm(o.nombre) === LocalPlanner.norm(n));
  if (!used(b)) return b;
  let n = 2; while (used(`${b} ${n}`)) n++;
  return `${b} ${n}`;
}

function gripPoint(r) {                       // centro de la pinza en coordenadas del tapete
  const a = (r.yaw * Math.PI) / 180;
  return { x: r.x + Math.cos(a) * GRIP_REACH, y: r.y + Math.sin(a) * GRIP_REACH };
}
function gripClosed(v) { return v === "C" || (/^\d+$/.test(String(v)) && +v <= 15); }
function gripOpen(v) { return v === "A" || (/^\d+$/.test(String(v)) && +v >= 35); }

function addObject(x, y, nombre, tipo = $("#obj-tipo").value, color = $("#obj-color").value, quiet = false) {
  const m = state.pois.mapa;
  x = Math.round(Math.min(m.xmax, Math.max(m.xmin, x))); y = Math.round(Math.min(m.ymax, Math.max(m.ymin, y)));
  const o = { id: freeObjId(), tipo, color, nombre: (nombre || "").trim() || freeObjName(tipo, color), x, y, carried: null };
  state.objects.push(o); saveObjects(); renderObjects();
  if (!quiet) log(`${tipo === "muestra" ? "🔴" : "📦"} ${o.nombre} colocado en (${x}, ${y})`);
  // dentro de un cráter o pegado al borde no se puede recoger
  const z = LocalPlanner.zones(new Set([ "obj" + o.id ])).find((q) => q.zona && Math.hypot(x - q.x, y - q.y) < q.r);
  if (z && !quiet) log(`⚠️ ${o.nombre} está dentro de ${z.nombre}: los CoCube no entran a recogerlo`);
  return o;
}
// Sitio libre al azar: dentro del tapete, lejos de los cráteres, de los puntos de interés,
// de los robots y de los demás objetos, para que se pueda recoger con la pinza.
function freeSpot() {
  const m = state.pois.mapa, M = EDGE + GRIP_REACH + 12;
  for (let k = 0; k < 800; k++) {
    const x = m.xmin + M + Math.random() * (m.xmax - m.xmin - 2 * M), y = m.ymin + M + Math.random() * (m.ymax - m.ymin - 2 * M);
    const okPoi = state.pois.puntos.every((p) => Math.hypot(x - p.x, y - p.y) >
      (p.tipo === "crater" ? LocalPlanner.craterRadius(p) + 22 : p.tipo === "peligro" ? LocalPlanner.dangerRadius(p) + 12 : 36));
    const okRob = state.robots.every((r) => Math.hypot(x - r.x, y - r.y) > 40);
    const okObj = state.objects.every((o) => Math.hypot(x - o.x, y - o.y) > 34);
    if (okPoi && okRob && okObj) return { x, y };
  }
  return null;
}
$("#obj-gen").onclick = () => {
  state.objects = state.objects.filter((o) => o.carried);         // los que lleva un robot se quedan
  let n = 0;
  for (const tipo of ["objeto", "muestra"]) for (const color of ["rojo", "magenta", "cian"]) {
    const p = freeSpot();
    if (p) { addObject(p.x, p.y, "", tipo, color, true); n++; }
  }
  log(`🎲 Generados ${n} de 6: 3 objetos cuadrados y 3 muestras redondas, colocados al azar en zonas libres`);
};
$("#obj-clear").onclick = () => { state.objects = state.objects.filter((o) => o.carried); renderObjects(); log("🧹 Objetos quitados del tapete"); };
$("#obj-tipo").onchange = $("#obj-color").onchange = () => renderObjects();
function renderObjects() {
  const box = $("#obj-list");
  $("#obj-name").placeholder = freeObjName();
  if (!state.objects.length) {
    box.innerHTML = '<p class="muted tiny">Sin objetos. Pulsa «Generar», o añade uno con sus coordenadas o con «Colocar en el mapa».</p>';
    return;
  }
  box.innerHTML = "";
  for (const o of state.objects) {
    const d = document.createElement("div");
    d.className = "obj-item" + (o.carried ? " carried" : "");
    d.innerHTML = `<span class="sw${o.tipo === "muestra" ? " ci" : ""}" style="background:${OBJ_COLORS[o.color] || "#ffd23f"}"></span><b></b><span class="muted"></span><button title="Quitar">✕</button>`;
    d.querySelector("b").textContent = o.nombre;
    d.querySelector(".muted").textContent = o.carried ? `lo lleva el CoCube ${o.carried}` : `(${Math.round(o.x)}, ${Math.round(o.y)})`;
    d.querySelector("button").onclick = () => {
      state.objects = state.objects.filter((q) => q !== o); saveObjects(); renderObjects();
    };
    box.appendChild(d);
  }
}
$("#obj-add").onclick = () => {
  const x = parseFloat($("#obj-x").value), y = parseFloat($("#obj-y").value);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return log("Escribe X e Y del objeto, o usa «Colocar en el mapa»");
  addObject(x, y, $("#obj-name").value); $("#obj-name").value = "";
};
$("#obj-place").onclick = () => {
  state.placing = !state.placing;
  $("#obj-place").classList.toggle("on", state.placing);
  $("#obj-place").textContent = state.placing ? "Toca el mapa…" : "Colocar en el mapa";
};
renderObjects();
// Estimación de «cogido / no cogido» al cambiar la pinza
const lastGrip = {};
function trackGrip(r) {
  const prev = lastGrip[r.id]; lastGrip[r.id] = r.pinza;
  const held = state.objects.find((o) => o.carried === r.id);
  if (held) {                                            // el objeto viaja con la pinza
    const g = gripPoint(r); held.x = g.x; held.y = g.y;
  }
  if (prev === undefined || prev === r.pinza) return;
  if (gripClosed(r.pinza) && !held) {
    const g = gripPoint(r);
    let best = null, bd = 1e9;
    for (const o of state.objects) {
      if (o.carried) continue;
      const d = Math.hypot(o.x - g.x, o.y - g.y);
      if (d < bd) { bd = d; best = o; }
    }
    if (best && bd <= GRIP_CATCH) {
      best.carried = r.id; best.x = g.x; best.y = g.y;
      log(`🦾 CoCube ${r.id} ha cogido «${best.nombre}» (estimado: estaba delante de la pinza)`);
    } else {
      log(`🦾 CoCube ${r.id} ha cerrado la pinza sin nada delante: no ha cogido ningún objeto (estimado` +
          (best ? `; el más cercano, «${best.nombre}», está a ${Math.round(bd)} unidades)` : ")"));
    }
    saveObjects(); renderObjects();
  } else if (gripOpen(r.pinza) && held) {
    held.carried = null; saveObjects(); renderObjects();
    log(`📦 CoCube ${r.id} ha soltado «${held.nombre}» en (${Math.round(held.x)}, ${Math.round(held.y)})`);
  }
}

// Pinzas dibujadas en los robots
// Cada CoCube puede llevar la pinza montada o no: se elige por separado qué robots la dibujan.
state.drawGrip = prefs.get("pinzasDibujo2", {});          // { "1": true, "3": false, ... }
let gripDrawIds = "";
function renderGripDraw() {
  const ids = state.robots.map((r) => r.id).join(",");
  if (ids === gripDrawIds) return;                       // solo se rehace si cambia la flota
  gripDrawIds = ids;
  const box = $("#grip-draw");
  if (!state.robots.length) { box.innerHTML = '<span class="muted tiny">esperando a los CoCube…</span>'; return; }
  box.innerHTML = "";
  for (const r of state.robots) {
    const l = document.createElement("label"); l.className = "check";
    l.innerHTML = `<input type="checkbox"><span class="dot" style="background:${COLORS[(r.id - 1) % COLORS.length]}"></span>CoCube ${r.id}`;
    const cb = l.querySelector("input"); cb.checked = !!state.drawGrip[r.id];
    cb.onchange = () => { state.drawGrip[r.id] = cb.checked; prefs.set("pinzasDibujo2", state.drawGrip); };
    box.appendChild(l);
  }
}
function gripOpening(v) {                    // 0 = cerrada · 1 = abierta del todo
  if (v === "A") return 1;
  if (v === "C") return 0;
  if (/^\d+$/.test(String(v))) return Math.min(1, Math.max(0, +v / 70));
  return 0.5;                                // estado desconocido
}

// ------------------------------------------------------------ pinza (módulo servo del CoCube)
//   P,A = abrir   P,C = cerrar   P,<0-70> = ángulo
function gripText(p) {
  if (p === undefined || p === null || p === "" || p === "?") return "—";
  if (p === "A") return "abierta";
  if (p === "C") return "cerrada";
  return p + "°";
}
function grip(v) {
  if (state.selected === null) return log("Selecciona un CoCube");
  send({ t: "cmd", id: state.selected, c: "P," + v });
  log(`🦾 CoCube ${state.selected}: pinza ${v === "A" ? "abrir" : v === "C" ? "cerrar" : "a " + v + "°"}`);
}
function updateGripLabel() {
  const r = state.robots.find((q) => q.id === state.selected);
  $("#grip-state").textContent = r ? `CoCube ${r.id} · ${gripText(r.pinza)}` : "—";
}
$("#btn-grip-open").onclick = () => grip("A");
$("#btn-grip-close").onclick = () => grip("C");
$("#grip-deg").oninput = () => ($("#grip-deg-v").textContent = $("#grip-deg").value + "°");
$("#grip-deg").onchange = () => grip(+$("#grip-deg").value);

// ------------------------------------------------------------ IA
function describeStep(s) {
  const p = `CoCube ${s.robot}: `;
  switch (s.accion) {
    case "ir_a": {
      if (s.desvio) return p + `pasar por (${s.x}, ${s.y}) para ${s.nota || "rodear una zona de peligro"}`;
      const poi = state.pois.puntos.find((q) => Math.hypot(q.x - s.x, q.y - s.y) < 15);
      const que = s.nota || (poi ? poi.nombre : "");
      return p + (s.pasar ? `pasar por (${s.x}, ${s.y})` : `ir a (${s.x}, ${s.y})`) + (que ? ` · ${que}` : ""); }
    case "mover": return p + `${{ F: "avanzar", B: "retroceder", L: "girar a la izquierda", R: "girar a la derecha" }[s.dir] || "mover " + s.dir} ${(s.ms / 1000).toLocaleString("es")} s` + (s.nota ? ` · ${s.nota}` : "");
    case "esperar": return p + `esperar ${(s.ms / 1000).toLocaleString("es")} s` + (s.nota ? ` · ${s.nota}` : "");
    case "color": return p + `color ${s.color}`;
    case "decir": return p + `decir «${s.texto}»`;
    case "parar": return p + "parar";
    case "pinza": return p + (s.estado === "abrir" ? "abrir pinza" : s.estado === "cerrar" ? "cerrar pinza" : `pinza a ${s.grados}°`) +
      (s.nota && !/^abrir pinza$/.test(s.nota) ? ` · ${s.nota}` : "");
    default: return p + JSON.stringify(s);
  }
}
function showPlan(m) {
  state.pendingPlan = m.plan || [];
  $("#ai-expl").textContent = "🧠 " + (m.explicacion || "Plan propuesto");
  $("#ai-steps").innerHTML = "";
  for (const s of state.pendingPlan) { const li = document.createElement("li"); li.textContent = describeStep(s); $("#ai-steps").appendChild(li); }
  $("#ai-result").classList.remove("hidden");
  $("#btn-exec").disabled = !state.pendingPlan.length;
  log(`🧠 Plan propuesto con ${state.pendingPlan.length} pasos. Esperando aprobación del operador.`);
}
function askAI() {
  // también lo escrito a mano: «cocub 2», «robot 2» o «Kokub dos» se leen como «CoCube 2»
  const text = fixVoice($("#ai-text").value.trim());
  if (!text) return;
  $("#ai-text").value = text;
  if (state.ai) {
    const objetos = state.objects.map((o) => `- ${o.nombre} (objeto ${o.id}): x=${Math.round(o.x)}, y=${Math.round(o.y)}` +
      (o.carried ? `, lo lleva el CoCube ${o.carried} en la pinza` : "")).join("\n");
    const pinzas = state.robots.map((r) => `CoCube ${r.id}: ${state.drawGrip[r.id] ? "con pinza" : "pinza no marcada"}`).join(", ");
    send({ t: "ai", text, objetos, pinzas }); if (!state.demo) log("📨 Orden enviada a la planificación de la misión"); return; }
  const p = LocalPlanner.plan(text);
  if (p) showPlan(p); else log("🤔 No entiendo la orden. Prueba: «CoCube 1 ve al cráter»");
}
$("#btn-ai").onclick = askAI;
$("#ai-text").addEventListener("keydown", (e) => { if (e.key === "Enter") askAI(); });
$("#btn-exec").onclick = () => {
  if (!state.pendingPlan) return;
  send({ t: "plan", plan: state.pendingPlan });
  $("#ai-result").classList.add("hidden"); state.pendingPlan = null;
};
$("#btn-discard").onclick = () => { $("#ai-result").classList.add("hidden"); state.pendingPlan = null; };
function renderChips() {
  $("#chips").innerHTML = "";
  for (const [g, title] of Object.entries(EXAMPLE_GROUPS)) {
    const row = document.createElement("div"); row.className = "chip-group";
    row.innerHTML = `<span class="chip-title"></span>`; row.querySelector("span").textContent = title;
    for (const [gg, ex] of examples()) {
      if (gg !== g) continue;
      const b = document.createElement("button"); b.textContent = ex;
      b.onclick = () => { $("#ai-text").value = ex; askAI(); };
      row.appendChild(b);
    }
    $("#chips").appendChild(row);
  }
}
renderChips();

// ------------------------------------------------------------ voz
// El reconocedor no conoce la palabra «CoCube» y escribe GoKuv, Ko kuB, co cube, kokub, cocú…
// fixVoice lo corrige, y también los números dichos con palabras («CoCube dos» → «CoCube 2»).
const NUM_WORDS = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8 };
function fixVoice(text) {
  let s = text.replace(/(^|[^\p{L}])[ckgq]h?[oóuú]\s*[-.]?\s*[ckgq]h?(?:i|y)?[uú](?:\s*[bvwp])?[eéoi]?s?(?=[^\p{L}]|$)/giu, "$1CoCube");
  s = s.replace(/\b(?:robot|rover)s?\b/gi, "CoCube");
  // «CoCube uno y dos», «CoCube número 2»
  s = s.replace(/CoCube((?:\s*(?:,|y|e|n[uú]mero)?\s*(?:\d|un[oa]?|dos|tres|cuatro|cinco|seis|siete|ocho)\b)+)/gi,
    (m, nums) => "CoCube" + nums.replace(/n[uú]mero\s*/gi, "").replace(/\b(un[oa]?|dos|tres|cuatro|cinco|seis|siete|ocho)\b/gi, (w) => NUM_WORDS[w.toLowerCase()]));
  return s.replace(/\s{2,}/g, " ").trim();
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
$("#btn-mic").onclick = () => {
  if (!SR) return log("🎤 Este navegador no admite reconocimiento de voz (usa Chrome o Edge)");
  if (rec) { rec.stop(); return; }
  rec = new SR(); rec.lang = "es-ES"; rec.interimResults = true; rec.maxAlternatives = 5;
  $("#btn-mic").classList.add("rec");
  rec.onresult = (e) => {
    const r = e.results[e.results.length - 1];
    // de las alternativas que da el navegador, la que mejor encaja con una orden de misión
    const alts = Array.from(r, (a) => fixVoice(a.transcript));
    const best = alts.find((a) => /CoCube \d/.test(a)) || alts.find((a) => /CoCube/.test(a)) || alts[0];
    $("#ai-text").value = best;
    if (r.isFinal) {
      const t = best.toLowerCase();
      if (/\b(para|stop|alto|detente)\b/.test(t) && t.split(" ").length <= 3) stopAll(); else askAI();
    }
  };
  rec.onerror = (e) => log("🎤 Error de voz: " + e.error + (e.error === "not-allowed" ? " (la página necesita HTTPS o permiso; ver README)" : ""));
  rec.onend = () => { $("#btn-mic").classList.remove("rec"); rec = null; };
  rec.start();
};

// ------------------------------------------------------------ intérprete local de misiones
// Planifica como lo haría un operador en una misión real:
//  · el CoCube no se sale nunca del tapete (fuera de los micropuntos no sabe dónde está);
//  · no cruza zonas de peligro ni el interior de los grandes cráteres, ni pasa por encima de
//    los objetos que no va a coger: los rodea por fuera;
//  · a un cráter se llega a su borde, no al centro;
//  · para coger algo abre la pinza, se alinea en un punto previo y entra recto;
//  · para dejarlo, coloca el objeto en el destino, abre, espera y retrocede para soltarlo;
//  · la pinza lleva un solo objeto: con varios hace viajes, y con varios robots se los reparte;
//  · si varios robots van al mismo sitio, se reparten posiciones alrededor y no se cruzan.
const ROBOT_R = 14;      // medio CoCube más un margen (unidades del tapete)
const EDGE = 14;         // distancia mínima del centro del robot al borde del tapete
const ALIGN = 22;        // tramo recto final antes de coger o dejar algo
const SLOT = 30;         // radio del corro cuando varios robots van al mismo sitio
const DROP_SPREAD = [[0, 0], [13, 0], [-13, 0], [0, 13], [0, -13], [13, 13], [-13, -13], [13, -13], [-13, 13]];

const LocalPlanner = {
  norm: (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""),
  findPoi(w, t = "") {
    const alias = { base: "base", casa: "base", shackleton: "crater", cabeus: "cabeus", crater: "crater",
      hielo: "hielo", agua: "hielo", muestra: "hielo", antena: "antena", rocas: "rocas", piedras: "rocas",
      reciclaje: "reciclaje", deposito: "reciclaje" };
    // «cráter» a secas no cuenta si la orden ya nombra el cráter (Shackleton o Cabeus)
    if (/^crater/.test(w) && /shackleton|cabeus/.test(t)) return null;
    for (const [a, id] of Object.entries(alias)) {
      if (!w.includes(a)) continue;
      const p = state.pois.puntos.find((q) => q.id === id) ||
        (a === "deposito" ? state.pois.puntos.find((q) => q.id === "hielo") : null);   // tapete 300 x 200
      if (p) return p;
    }
    return null;
  },

  // ---------------------------------------------------------- geometría del tapete
  scale() { const m = state.pois.mapa; return Math.min((m.xmax - m.xmin) / 300, (m.ymax - m.ymin) / 200); },
  clamp(p) {
    const m = state.pois.mapa;
    return { x: Math.round(Math.min(m.xmax - EDGE, Math.max(m.xmin + EDGE, p.x))),
             y: Math.round(Math.min(m.ymax - EDGE, Math.max(m.ymin + EDGE, p.y))) };
  },
  // Radio de seguridad: "radio" del punto en pois.json, o 30 unidades en un tapete de 300 x 200
  // (escalado con el tamaño del tapete). Incluye el margen del propio robot.
  dangerRadius(p) { return p.radio ?? 30 * this.scale(); },
  craterRadius(p) { return p.radio ?? 20 * this.scale(); },
  // Zonas que hay que rodear (las de «skip» no: son el destino o lo que se va a coger)
  zones(skip = new Set()) {
    const z = [];
    for (const p of state.pois.puntos) {
      if (skip.has(p.id)) continue;
      if (p.tipo === "peligro") z.push({ id: p.id, x: p.x, y: p.y, r: this.dangerRadius(p), nombre: p.nombre, zona: true });
      else if (p.tipo === "crater" && p.radio) z.push({ id: p.id, x: p.x, y: p.y, r: p.radio + 6, nombre: p.nombre, zona: true });
    }
    for (const q of this.placed || []) if (!skip.has(q.id)) z.push(q);   // lo que este mismo plan ya ha dejado
    for (const o of state.objects)
      if (!o.carried && !skip.has("obj" + o.id) && !this.picked?.has("obj" + o.id))
        z.push({ id: "obj" + o.id, x: o.x, y: o.y, r: OBJ_SIZE / 2 + ROBOT_R + 2, nombre: o.nombre });
    return z;
  },
  // Puntos intermedios (sin incluir el destino) para ir de a a b sin entrar en ninguna zona.
  detour(a, b, zones, depth = 0) {
    if (depth > 3) return [];
    let best = null;
    for (const z of zones) {
      if (Math.hypot(b.x - z.x, b.y - z.y) < z.r || Math.hypot(a.x - z.x, a.y - z.y) < z.r) continue;   // destino u origen dentro
      const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((z.x - a.x) * dx + (z.y - a.y) * dy) / len2));
      const d = Math.hypot(a.x + t * dx - z.x, a.y + t * dy - z.y);
      if (d < z.r && (!best || t < best.t)) best = { z, t, d, cx: a.x + t * dx, cy: a.y + t * dy, len: Math.sqrt(len2), dx, dy };
    }
    if (!best) return [];
    const { z } = best;                                        // la primera zona que se cruza
    // Camino más corto alrededor del círculo: tangente desde a, arco por el borde y tangente hasta b.
    // Se prueban los dos lados y se elige el más corto que no se salga del tapete.
    const m = state.pois.mapa;
    const fuera = (q) => q.x < m.xmin + EDGE || q.x > m.xmax - EDGE || q.y < m.ymin + EDGE || q.y > m.ymax - EDGE;
    const R = z.r + 2, STEP = 0.45, Rw = R / Math.cos(STEP / 2) + 1;
    const ang = (p) => Math.atan2(p.y - z.y, p.x - z.x);
    const tan = (p) => Math.acos(Math.min(1, R / Math.max(R, Math.hypot(p.x - z.x, p.y - z.y))));
    const lado = (s) => {
      let t0 = ang(a) + s * tan(a), t1 = ang(b) - s * tan(b);
      let span = s * (t1 - t0); while (span < 0) span += 2 * Math.PI; while (span > 2 * Math.PI) span -= 2 * Math.PI;
      const n = Math.max(1, Math.ceil(span / STEP)), pts = [];
      for (let i = 0; i <= n; i++) { const t = t0 + s * span * i / n; pts.push({ x: z.x + Math.cos(t) * Rw, y: z.y + Math.sin(t) * Rw }); }
      return { span, pts, out: pts.filter(fuera).length };
    };
    const [p1, p2] = [lado(1), lado(-1)];
    const elegido = p1.out !== p2.out ? (p1.out < p2.out ? p1 : p2) : (p1.span <= p2.span ? p1 : p2);
    const arc = elegido.pts.map((q) => ({ ...this.clamp(q), nota: "rodear " + z.nombre }))
      .filter((q, i, v) => i === 0 || Math.hypot(q.x - v[i - 1].x, q.y - v[i - 1].y) > 3);
    return [...this.detour(a, arc[0], zones, depth + 1), ...arc, ...this.detour(arc[arc.length - 1], b, zones, depth + 1)];
  },

  // ---------------------------------------------------------- pasos de cada robot
  ctx(id) {
    const r = state.robots.find((q) => q.id === id);
    return { id, cur: { x: r.x, y: r.y }, yaw: r.yaw, bat: r.bat, held: state.objects.find((o) => o.carried === id) || null };
  },
  push(R, s) { this.out.push({ robot: R.id, ...s }); },
  // Ir a un punto rodeando lo que haga falta. Los puntos de paso no paran el robot.
  go(R, target, { nota, pasar, skip } = {}) {
    let b = this.clamp(target);
    if (Math.hypot(b.x - target.x, b.y - target.y) > 2 && !target.ajustado)
      this.avisos.add(`📐 (${Math.round(target.x)}, ${Math.round(target.y)}) se sale o está pegado al borde: se usa (${b.x}, ${b.y}) para que el CoCube no se salga del tapete`);
    // un punto dentro de un cráter o de una zona de peligro se cambia por el borde más cercano
    for (const z of this.zones(skip)) {
      const d = Math.hypot(b.x - z.x, b.y - z.y);
      if (!z.zona || d >= z.r) continue;
      const ux = d > 0.5 ? (b.x - z.x) / d : (R.cur.x - z.x) / (Math.hypot(R.cur.x - z.x, R.cur.y - z.y) || 1);
      const uy = d > 0.5 ? (b.y - z.y) / d : (R.cur.y - z.y) / (Math.hypot(R.cur.x - z.x, R.cur.y - z.y) || 1);
      const nb = this.clamp({ x: z.x + ux * (z.r + 6), y: z.y + uy * (z.r + 6) });
      if (!target.ajustado) this.avisos.add(`🌑 (${b.x}, ${b.y}) cae dentro de ${z.nombre}: el CoCube ${R.id} se queda en el borde, en (${nb.x}, ${nb.y})`);
      b = nb; nota = nota || "borde de " + z.nombre;
    }
    const ws = this.detour(R.cur, b, this.zones(skip));
    for (const w of ws) {
      this.push(R, { accion: "ir_a", x: w.x, y: w.y, pasar: true, desvio: true, nota: w.nota });
      R.cur = w; this.desvios++;
    }
    if (Math.hypot(b.x - R.cur.x, b.y - R.cur.y) < 5) return b;   // ya está ahí
    this.push(R, { accion: "ir_a", x: b.x, y: b.y, ...(pasar ? { pasar: true } : {}), ...(nota ? { nota } : {}) });
    R.yaw = Math.atan2(b.y - R.cur.y, b.x - R.cur.x) * 180 / Math.PI;
    R.cur = b;
    return b;
  },
  // Llegar con el centro de la pinza sobre T, entrando en línea recta los últimos ALIGN unidades.
  approach(R, T, nota, skip) {
    const ws = this.detour(R.cur, T, this.zones(skip));
    const from = ws.length ? ws[ws.length - 1] : R.cur;
    let d = Math.hypot(T.x - from.x, T.y - from.y);
    let ux = d > 1 ? (T.x - from.x) / d : Math.cos(R.yaw * Math.PI / 180);
    let uy = d > 1 ? (T.y - from.y) / d : Math.sin(R.yaw * Math.PI / 180);
    let pre = this.clamp({ x: T.x - ux * (GRIP_REACH + ALIGN), y: T.y - uy * (GRIP_REACH + ALIGN) });
    d = Math.hypot(T.x - pre.x, T.y - pre.y);
    if (d < GRIP_REACH + 6) {                       // pegado a una esquina: entrar desde el centro del tapete
      const m = state.pois.mapa, cx = (m.xmin + m.xmax) / 2, cy = (m.ymin + m.ymax) / 2, L = Math.hypot(T.x - cx, T.y - cy) || 1;
      pre = this.clamp({ x: T.x - (T.x - cx) / L * (GRIP_REACH + ALIGN), y: T.y - (T.y - cy) / L * (GRIP_REACH + ALIGN) });
      d = Math.hypot(T.x - pre.x, T.y - pre.y) || 1;
    }
    ux = (T.x - pre.x) / d; uy = (T.y - pre.y) / d;
    // el CoCube para a unas 8 unidades del punto pedido (programa MicroBlocks): se apunta 4 más allá
    // para que el objeto quede dentro de la pinza sin empujarlo con el cuerpo
    const g = { x: Math.round(T.x - ux * (GRIP_REACH - 4)), y: Math.round(T.y - uy * (GRIP_REACH - 4)) };
    this.go(R, { ...pre, ajustado: true }, { nota: "alinearse para " + nota, skip });
    this.push(R, { accion: "ir_a", x: g.x, y: g.y, nota });
    R.cur = g; R.yaw = Math.atan2(uy, ux) * 180 / Math.PI;
  },
  say(R, t) { this.push(R, { accion: "decir", texto: t.slice(0, 20) }); },
  pickup(R, src) {
    if (R.held) {
      this.avisos.add(`⚠️ El CoCube ${R.id} ya lleva «${R.held.nombre}» y la pinza solo lleva un objeto: primero lo deja donde está`);
      this.release(R);
    }
    this.push(R, { accion: "pinza", estado: "abrir", nota: "preparar la pinza" });
    this.approach(R, src, "coger " + src.nombre + (src.lugar ? " en " + src.lugar : ""), new Set([src.id]));
    this.push(R, { accion: "pinza", estado: "cerrar", nota: "coger " + src.nombre });
    this.push(R, { accion: "esperar", ms: 400 });
    this.say(R, "Tengo " + src.nombre);
    R.held = src;
    this.picked?.add(src.id);
  },
  release(R) {                       // abrir, esperar y retroceder para que la pinza suelte el objeto
    this.push(R, { accion: "pinza", estado: "abrir", nota: R.held ? "soltar " + R.held.nombre : "abrir pinza" });
    this.push(R, { accion: "esperar", ms: 400 });
    this.push(R, { accion: "mover", dir: "B", vel: 40, ms: 700, nota: "retroceder y dejar el objeto libre" });
    const a = R.yaw * Math.PI / 180;
    R.cur = this.clamp({ x: R.cur.x - Math.cos(a) * 25, y: R.cur.y - Math.sin(a) * 25 });
    R.held = null;
  },
  drop(R, dst) {
    const k = (this.drops[dst.id] = (this.drops[dst.id] ?? -1) + 1);     // varios objetos al mismo sitio: no apilarlos
    const [ox, oy] = DROP_SPREAD[k % DROP_SPREAD.length];
    let T = { x: dst.x + ox, y: dst.y + oy };
    if (dst.tipo === "crater") T = this.spot(dst, R, 0, 1);              // al borde, no dentro del cráter
    const nombre = R.held?.nombre || "el objeto";
    this.approach(R, T, `dejar ${nombre} en ${dst.nombre}`, new Set([dst.id]));
    this.release(R);
    this.placed.push({ id: "dej" + this.placed.length, x: T.x, y: T.y, r: OBJ_SIZE / 2 + ROBOT_R + 2, nombre });
    this.say(R, "Entregado");
  },
  analyze(R) {
    this.push(R, { accion: "color", color: "amarillo" });
    this.say(R, "Analizando...");
    this.push(R, { accion: "esperar", ms: 2500, nota: "tomar datos" });
    this.say(R, "Datos enviados");
    this.push(R, { accion: "color", color: "azul" });
  },
  // Dónde parar en un destino: el robot i de n. Cráteres y zonas de peligro, en el borde;
  // la antena, al lado; los demás, en el punto (o en corro si van varios).
  spot(p, R, i, n, angle0) {
    let rr = 0;
    if (p.tipo === "crater") rr = this.craterRadius(p) + ROBOT_R + 4;
    else if (p.tipo === "peligro") rr = this.dangerRadius(p) + 4;
    else if (p.tipo === "antena") rr = n > 1 ? SLOT : 22;
    else if (n > 1) rr = SLOT;
    if (!rr) return this.clamp(p);
    const a0 = angle0 ?? Math.atan2(R.cur.y - p.y, R.cur.x - p.x);
    const step = n > 1 ? Math.min(1.1, (ROBOT_R * 2.3) / rr) : 0;
    const a = a0 + (i - (n - 1) / 2) * step;
    return { ...this.clamp({ x: p.x + Math.cos(a) * rr, y: p.y + Math.sin(a) * rr }), ajustado: true };
  },
  patrol(R, p, i, n) {
    let rr = Math.max(25, 21 * this.scale());                   // 35 en el tapete 500 x 400
    if (p.tipo === "crater") rr = this.craterRadius(p) + ROBOT_R + 6;
    else if (p.tipo === "peligro") rr = this.dangerRadius(p) + 8;
    else if (p.tipo === "objeto") rr = 30;
    const N = 8, a0 = Math.atan2(R.cur.y - p.y, R.cur.x - p.x) + (i * 2 * Math.PI) / n;
    const skip = new Set(p.tipo === "crater" || p.tipo === "peligro" ? [] : [p.id]);
    for (let k = 0; k <= N; k++) {
      const a = a0 + (k * 2 * Math.PI) / N;
      this.go(R, { ...this.clamp({ x: p.x + Math.cos(a) * rr, y: p.y + Math.sin(a) * rr }), ajustado: true },
        { pasar: k > 0 && k < N, nota: k === 0 ? "empezar la patrulla" : k === N ? "patrulla completada" : undefined, skip });
    }
  },

  // ---------------------------------------------------------- lectura de la orden
  parse(text) {
    const t = this.norm(text).replace(/\bcubo(s?)\b/g, "objeto$1");
    if (/\b(muestra|objeto)s?\s+(roj|magenta|cian)/.test(t) && !state.objects.length)
      this.avisos.add("ℹ️ No hay objetos ni muestras en el tapete: pulsa «Generar» en Objetos para recoger");
    const online = state.robots.filter((r) => r.online).map((r) => r.id);
    // «CoCube 2», «robot 2», «robots 1 y 3»; los números de objetos o coordenadas no cuentan
    let ids = [];
    for (const m of t.matchAll(/(?:cocubes?|robots?|rover(?:es)?)\s*((?:\d+\s*(?:,|y|e)?\s*)+)/g))
      ids.push(...(m[1].match(/\d+/g) || []).map(Number));
    if (!ids.length && !/objeto|muestra\s*\d|\(|\bx\s*\d|coordenada/.test(t)) ids = (t.match(/\b\d\b/g) || []).map(Number);
    const pedidos = [...new Set(ids)];
    for (const n of pedidos) if (!online.includes(n)) this.avisos.add(`⚠️ El CoCube ${n} no está conectado: no entra en el plan`);
    ids = pedidos.filter((n) => online.includes(n));
    if (/todos|flota|todas/.test(t)) ids = online;
    if (!ids.length && !pedidos.length && state.selected !== null && online.includes(state.selected)) ids = [state.selected];
    // destinos en orden de aparición: coordenadas, objetos colocados y lugares del mapa
    const found = [], spans = [];
    const m0 = state.pois.mapa;
    const coordRe = /\(\s*(\d{1,4})\s*[,;]\s*(\d{1,4})\s*\)|\bx\s*[=:]?\s*(\d{1,4})\s*,?\s*(?:e\s+|y\s+)?y\s*[=:]?\s*(\d{1,4})|\b(?:coordenadas?|posicion|punto)\s*(\d{1,4})\s*(?:,|;|y)\s*(\d{1,4})/g;
    let k = 0;
    for (const m of t.matchAll(coordRe)) {           // «(250, 200)», «x 250 y 200», «coordenadas 250, 200»
      const x = +(m[1] ?? m[3] ?? m[5]), y = +(m[2] ?? m[4] ?? m[6]);
      spans.push([m.index, m.index + m[0].length]);
      if (x < m0.xmin || x > m0.xmax || y < m0.ymin || y > m0.ymax) {
        this.avisos.add(`⚠️ La coordenada (${x}, ${y}) está fuera del tapete (${m0.xmin}–${m0.xmax} × ${m0.ymin}–${m0.ymax}) y no se usa`);
        continue;
      }
      found.push([m.index, { id: "xy" + k++, nombre: `(${x}, ${y})`, x, y, tipo: "punto" }]);
    }
    // «todas las muestras», «los objetos»: todos los de ese tipo que no lleva nadie
    for (const [tipo, re] of [["muestra", /\b(?:todas las|las tres|las 3|las) muestras\b/], ["objeto", /\b(?:todos los|los tres|los 3|los) (?:objetos|cubos)\b/]]) {
      const m = t.match(re);
      if (!m) continue;
      spans.push([m.index, m.index + m[0].length]);
      state.objects.filter((o) => (o.tipo || "objeto") === tipo && !o.carried)
        .forEach((o, i) => found.push([m.index + i * 0.001, { id: "obj" + o.id, nombre: o.nombre, x: Math.round(o.x), y: Math.round(o.y), tipo: "objeto" }]));
      if (!state.objects.some((o) => (o.tipo || "objeto") === tipo)) this.avisos.add(`ℹ️ No hay ${tipo}s en el tapete: pulsa «Generar» en Objetos para recoger`);
    }
    for (const o of state.objects) {                 // «la muestra roja», «el objeto cian», «objeto 2»
      const name = this.norm(o.nombre).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const stem = { rojo: "roj[oa]s?", magenta: "magentas?", cian: "cian" }[o.color];
      const tipoRe = (o.tipo || "objeto") === "muestra" ? "muestra" : "(?:objeto|cubo)";
      const m = t.match(new RegExp(name + "(?!\\d)")) || (stem && t.match(new RegExp(tipoRe + "\\s+(?:de color\\s+)?" + stem + "\\b"))) ||
        t.match(new RegExp("objeto\\s*" + o.id + "(?!\\d)"));
      if (m && spans.some(([a, b]) => m.index >= a && m.index < b)) continue;       // ya cuenta por «todas las…»
      if (!m) continue;
      spans.push([m.index, m.index + m[0].length]);
      if (o.carried) { found.push([m.index, { id: "obj" + o.id, nombre: o.nombre, carriedBy: o.carried, tipo: "objeto" }]); continue; }
      found.push([m.index, { id: "obj" + o.id, nombre: o.nombre, x: Math.round(o.x), y: Math.round(o.y), tipo: "objeto" }]);
    }
    let pos = 0;
    for (const w of t.split(/[\s,.;()]+/)) {
      if (!w) continue;
      const at = t.indexOf(w, pos); pos = at + w.length;
      if (spans.some(([a, b]) => at >= a && at < b)) continue;              // ya es parte de un objeto o coordenada
      if (/^muestras?$/.test(w) && /^\s+en\s+(\(|x\s*\d|coordenadas|posicion|punto)/.test(t.slice(pos))) continue;
      const p = this.findPoi(w, t); if (p) found.push([at, p]);
    }
    found.sort((a, b) => a[0] - b[0]);
    const dests = [];
    for (const [, p] of found) if (dests[dests.length - 1]?.id !== p.id) dests.push(p);
    return { t, ids, dests };
  },

  plan(text) {
    this.out = []; this.avisos = new Set(); this.desvios = 0; this.drops = {};
    this.picked = new Set(); this.placed = []; this.enBase = false;
    const { t, ids, dests } = this.parse(text);
    const done = (explicacion) => {
      for (const a of this.avisos) log(a);
      return this.out.length ? { explicacion, plan: this.out } : null;
    };
    if (!ids.length) return done("");
    const Rs = ids.map((id) => this.ctx(id));
    for (const R of Rs) if (R.bat >= 0 && R.bat < 20) this.avisos.add(`🔋 El CoCube ${R.id} tiene poca batería (${Math.round(R.bat)} %)`);
    const quien = ids.map((i) => "CoCube " + i).join(", ");

    // órdenes directas, sin destino
    if (!dests.length) {
      const secs = t.match(/(\d+(?:[.,]\d+)?)\s*(?:s\b|seg|segundos?)/);
      const ms = secs ? Math.min(15000, Math.round(parseFloat(secs[1].replace(",", ".")) * 1000)) : null;
      const color = t.match(/\b(rojo|verde|azul|amarillo|blanco)\b/);
      for (const R of Rs) {
        if (/pinza/.test(t) && /abre|abrir|suelta/.test(t)) this.push(R, { accion: "pinza", estado: "abrir" });
        else if (/pinza/.test(t) && /cierra|cerrar|agarra/.test(t)) this.push(R, { accion: "pinza", estado: "cerrar" });
        else if (/\b(suelta|deja)\b/.test(t) && R.held) { this.release(R); this.say(R, "Entregado"); }
        else if (/retrocede|marcha atras|hacia atras|\batras\b/.test(t)) this.push(R, { accion: "mover", dir: "B", vel: 40, ms: ms ?? 1000 });
        else if (/avanza|adelante|recto/.test(t)) this.push(R, { accion: "mover", dir: "F", vel: 40, ms: ms ?? 1000 });
        else if (/gira|rota|vuelta/.test(t) && /izquierda/.test(t)) this.push(R, { accion: "mover", dir: "L", vel: 30, ms: ms ?? 600 });
        else if (/gira|rota|vuelta/.test(t) && /derecha/.test(t)) this.push(R, { accion: "mover", dir: "R", vel: 30, ms: ms ?? 600 });
        else if (/\b(para|parad|detente|alto|stop)\b/.test(t)) this.push(R, { accion: "parar" });
        else if (color) this.push(R, { accion: "color", color: color[1] });
        else if (/explora|analiza|investiga|estudia|mide|inspecciona/.test(t)) this.analyze(R);
      }
      return done(`Orden directa para ${quien}`);
    }

    const base = state.pois.puntos.find((p) => p.tipo === "base" || p.id === "base");
    const vuelve = /vuelv|regres|retorn|a casa/.test(t) && base;
    const explora = /explora|analiza|investiga|estudia|mide|inspecciona|toma datos|fotograf/.test(t);
    const patrulla = /patrulla|alrededor|rodea|vigila/.test(t);
    const grab = /recog|\bcoge|coger|agarra|transporta|\blleva|traslada|entrega|\bdeja|suelta|\bpinza/.test(t);

    for (const R of Rs) this.push(R, { accion: "color", color: "azul" });

    if (grab) {
      // el último destino es dónde dejarlo; los anteriores, lo que hay que recoger
      let sources = dests.slice(), drop = null;
      const objetoPrimero = dests[0].tipo === "objeto" || dests[0].tipo === "punto" || dests[0].tipo === "muestra";
      if (dests.length >= 2) drop = sources.pop();
      else if (!objetoPrimero || (Rs.some((R) => R.held) && /\b(lleva|deja|entrega|suelta)/.test(t))) { drop = sources.pop(); }
      if (!drop && vuelve) drop = base;
      if (drop === base) this.enBase = true;
      // un objeto que ya lleva un robot: lo entrega ese robot
      const yaLlevados = sources.filter((s) => s.carriedBy);
      sources = sources.filter((s) => !s.carriedBy);
      for (const s of yaLlevados) if (!ids.includes(s.carriedBy)) this.avisos.add(`ℹ️ «${s.nombre}» lo lleva el CoCube ${s.carriedBy}`);
      // nombre de lo que se lleva cuando no es un objeto colocado («lleva los residuos de la base…»)
      const carga = /residuo/.test(t) ? "residuos" : /hielo|agua/.test(t) ? "hielo" : /muestra/.test(t) ? "la muestra" : "la carga";
      sources = sources.map((s) => (s.tipo === "objeto" ? s : { ...s, nombre: carga, lugar: s.nombre }));
      // reparto: a cada muestra va el robot con menos trabajo y, a igualdad, el más cercano
      const tareas = new Map(Rs.map((R) => [R.id, []]));
      const fin = new Map(Rs.map((R) => [R.id, R.cur]));
      for (const s of sources) {
        const R = [...Rs].sort((a, b) => tareas.get(a.id).length - tareas.get(b.id).length ||
          Math.hypot(fin.get(a.id).x - s.x, fin.get(a.id).y - s.y) - Math.hypot(fin.get(b.id).x - s.x, fin.get(b.id).y - s.y))[0];
        tareas.get(R.id).push(s); fin.set(R.id, drop || s);
      }
      for (const R of Rs) {
        const mias = tareas.get(R.id);
        if (R.held && drop && (yaLlevados.some((s) => s.carriedBy === R.id) || !sources.length)) this.drop(R, drop);
        if (!mias.length && !sources.length && !R.held) continue;
        if (!mias.length && sources.length) {
          this.avisos.add(`ℹ️ No hay más muestras que repartir: el CoCube ${R.id} se queda donde está`);
          continue;
        }
        for (const [j, s] of mias.entries()) {
          if (j > 0 && !drop) { this.avisos.add(`⚠️ El CoCube ${R.id} solo puede llevar un objeto y no hay dónde dejarlo: recoge solo «${mias[0].nombre}»`); break; }
          this.pickup(R, s);
          if (explora) this.analyze(R);
          if (drop) this.drop(R, drop);
        }
      }
      if (!drop && sources.length) this.avisos.add("ℹ️ El plan no dice dónde dejar el objeto: el CoCube se queda con él en la pinza");
    } else {
      // recorrido: visita los destinos en orden; con «patrulla», da la vuelta al último
      dests.forEach((p, j) => {
        const last = j === dests.length - 1;
        if (patrulla && last) { Rs.forEach((R, i) => this.patrol(R, p, i, Rs.length)); return; }
        // varios robots: corro alrededor del destino, cada uno en el hueco de su lado para no cruzarse
        const cx = Rs.reduce((a, R) => a + R.cur.x, 0) / Rs.length, cy = Rs.reduce((a, R) => a + R.cur.y, 0) / Rs.length;
        const a0 = Math.atan2(cy - p.y, cx - p.x);
        const rel = (R) => ((Math.atan2(R.cur.y - p.y, R.cur.x - p.x) - a0 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
        const orden = Rs.length > 1 ? [...Rs].sort((a, b) => rel(a) - rel(b)) : Rs;
        orden.forEach((R, i) => {
          const s = this.spot(p, R, i, Rs.length, Rs.length > 1 ? a0 : undefined);
          this.go(R, s, { nota: p.nombre, skip: new Set([p.id]) });
          if (explora && p.tipo !== "base") this.analyze(R);
        });
      });
    }
    if (vuelve && !this.enBase) {
      const n = Rs.filter((R) => R.held || Math.hypot(R.cur.x - base.x, R.cur.y - base.y) > 20).length;
      Rs.forEach((R, i) => {
        if (Math.hypot(R.cur.x - base.x, R.cur.y - base.y) <= 20 && !R.held) return;
        if (R.held) this.drop(R, base);
        else this.go(R, this.spot(base, R, i, n), { nota: "volver a " + base.nombre, skip: new Set([base.id]) });
      });
    }
    for (const R of Rs) this.push(R, { accion: "color", color: "verde" });
    if (this.out.length <= 2 * Rs.length) { this.out = []; return done(""); }
    return done(`Plan del intérprete local para ${quien}` +
      (this.desvios ? ` · ${this.desvios} desvío${this.desvios > 1 ? "s" : ""} para rodear cráteres, zonas de peligro u objetos` : ""));
  },

  // Repasa un plan que llega de la IA en la nube: quita robots desconectados, mete los puntos
  // dentro del tapete y añade los desvíos que falten. No cambia el orden de los pasos.
  sanitize(plan) {
    this.out = []; this.avisos = new Set(); this.desvios = 0; this.picked = new Set(); this.placed = [];
    const online = new Set(state.robots.filter((r) => r.online).map((r) => r.id));
    const Rs = {};
    for (const s of plan || []) {
      if (!online.has(s.robot)) { this.avisos.add(`⚠️ La IA usa el CoCube ${s.robot}, que no está conectado: se quitan sus pasos`); continue; }
      const R = (Rs[s.robot] ??= this.ctx(s.robot));
      if (s.accion === "ir_a") {
        const before = this.out.length;
        this.go(R, { x: +s.x, y: +s.y }, { nota: s.nota, pasar: s.pasar });
        if (this.out.length === before) continue;                           // ya estaba ahí
      } else this.push(R, s);
    }
    for (const a of this.avisos) log(a);
    return { plan: this.out, desvios: this.desvios };
  },
};

// ------------------------------------------------------------ simulador (modo DEMO)
const Sim = {
  robots: [], emit: null,
  start(emit) {
    this.emit = emit;
    // dos CoCube: en el tapete 500 x 400 no caben más trabajando a la vez sin estorbarse
    this.robots = [1, 2].map((id, i) => ({ id, x: 64 + i * 52, y: 367, yaw: -90, bat: 95 - i * 12,   // salen de la Base Artemis
      online: true, status: "en espera", queue: [], step: null, vx: 0, vr: 0, target: null, pinza: "?" }));
    emit({ t: "hello", ai: true, cam: false });
    setInterval(() => this.tick(0.05), 50);
    setInterval(() => emit({ t: "state", data: { robots: this.robots.map((r) => ({ ...r, pasos: r.queue.length, queue: undefined, step: undefined })) } }), 250);
  },
  get(id) { return this.robots.find((r) => r.id === id); },
  reset() {                                  // vuelve a dejar los CoCube en la base, parados y sin pinza
    this.robots.forEach((r, i) => Object.assign(r, homeSpot(i), { yaw: -90, status: "en espera", queue: [], step: null,
      vx: 0, vr: 0, target: null, pinza: "?" }));
  },
  raw(r, c) {
    const [k, a, b] = c.split(",");
    if (k === "P") { r.pinza = a; return; }   // la pinza no detiene el movimiento
    const v = +a || 50;
    r.target = null; r.vx = 0; r.vr = 0;
    if (k === "F") r.vx = v; else if (k === "B") r.vx = -v;
    else if (k === "L") r.vr = -v * 2; else if (k === "R") r.vr = v * 2;
    else if (k === "G") r.target = { x: +a, y: +b };
    else if (k === "D") this.emit({ t: "log", msg: `🤖 CoCube ${r.id} dice: ${c.slice(2)}` });
  },
  handle(m) {
    if (m.t === "cmd") { const r = this.get(m.id); if (r) { if (!m.c.startsWith("P,")) { r.queue = []; r.step = null; } this.raw(r, m.c); } }
    else if (m.t === "stop_all") { for (const r of this.robots) { r.queue = []; r.step = null; this.raw(r, "S"); r.status = "parado"; } this.emit({ t: "log", msg: "🛑 PARADA GENERAL" }); }
    else if (m.t === "plan") {
      for (const id of new Set(m.plan.map((s) => s.robot))) { const r = this.get(id); if (r) { r.queue = []; r.step = null; } }
      for (const s of m.plan) this.get(s.robot)?.queue.push(s); this.emit({ t: "log", msg: `🚀 Misión cargada: ${m.plan.length} pasos` }); }
    else if (m.t === "ai") {
      this.emit({ t: "log", msg: `🧠 Pensando el plan para: "${m.text}"` });
      setTimeout(() => { const p = LocalPlanner.plan(m.text);
        this.emit(p ? { t: "ai_plan", local: true, ...p } : { t: "ai_error", msg: "orden no reconocida por el intérprete local" }); }, 700);
    }
  },
  tick(dt) {
    for (const r of this.robots) {
      // ejecución de misión
      if (!r.step && r.queue.length) {
        r.step = r.queue[0]; r.t = 0; const s = r.step;
        if (s.accion === "ir_a") { this.raw(r, `G,${s.x},${s.y}`); r.status = `rumbo a (${s.x},${s.y})`; }
        else if (s.accion === "mover") { this.raw(r, `${s.dir},${s.vel || 50}`); r.status = "moviendo " + s.dir; }
        else if (s.accion === "decir") this.raw(r, "D," + s.texto);
        else if (s.accion === "parar") this.raw(r, "S");
        else if (s.accion === "pinza") this.raw(r, "P," + (s.estado === "abrir" ? "A" : s.estado === "cerrar" ? "C" : s.grados));
        else if (s.accion === "esperar") r.status = "esperando";
      }
      if (r.step) {
        r.t += dt * 1000; const s = r.step; let done = false;
        if (s.accion === "ir_a") {         // como la placa: de paso a 18 unidades; si no, cuando el robot ha parado
          const d = Math.hypot(r.x - s.x, r.y - s.y);
          done = (s.pasar ? d < 18 : d < 9 && !r.target) || r.t > 25000;
        }
        else if (s.accion === "mover") { if (r.t >= s.ms) { this.raw(r, "S"); done = true; } }
        else if (s.accion === "esperar") done = r.t >= s.ms;
        else if (s.accion === "pinza") done = r.t > 700;
        else done = r.t > 150;
        if (done) { r.queue.shift(); r.step = null; if (!r.queue.length) { r.status = "misión completada"; this.raw(r, "S");
          this.emit({ t: "log", msg: `✅ CoCube ${r.id} ha completado su misión` }); } }
      }
      // física sencilla
      if (r.target) {
        const ang = (Math.atan2(r.target.y - r.y, r.target.x - r.x) * 180) / Math.PI;
        let d = ((ang - r.yaw + 540) % 360) - 180;
        r.yaw += Math.max(-180 * dt, Math.min(180 * dt, d));
        const dist = Math.hypot(r.target.y - r.y, r.target.x - r.x);
        r.vx = Math.abs(d) < 30 ? Math.min(60, dist * 2) : 0;
        if (dist < 8) { r.target = null; r.vx = 0; }   // como el programa MicroBlocks: para a menos de 8
      }
      r.yaw = (r.yaw + r.vr * dt + 360) % 360;
      r.x += Math.cos((r.yaw * Math.PI) / 180) * r.vx * dt;
      r.y += Math.sin((r.yaw * Math.PI) / 180) * r.vx * dt;
      const m = state.pois.mapa;
      r.x = Math.max(m.xmin, Math.min(m.xmax, r.x)); r.y = Math.max(m.ymin, Math.min(m.ymax, r.y));
      r.bat = Math.max(5, r.bat - 0.002);
    }
  },
};

// ------------------------------------------------------------ inicio
fetch("pois.json").then((r) => r.json()).then((p) => { state.pois = p; })
  .catch(() => {}).finally(() => {
    fitCanvas(); renderChips(); loadRelief();
    $("#map-name").textContent = state.pois.mapa.nombre || "Superficie lunar";
    const used = new Set(state.pois.puntos.map((p) => p.tipo));
    $("#legend").innerHTML = Object.entries(POI_STYLE).filter(([k]) => used.has(k)).map(([k, v]) => `<span style="color:${v.color}">${v.icon} ${k}</span>`).join("");
    draw(); connect();
  });
