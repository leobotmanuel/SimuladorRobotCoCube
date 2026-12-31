// Simulador web del robot CoCube · Copyright (C) 2026 Manuel Hidalgo · Club Robótica Granada
// SPDX-License-Identifier: CC-BY-NC-ND-4.0
// =====================================================================
//  Edificios que ve la cámara: Base Artemis, antena de comunicaciones y depósito de reciclaje.
//  Son figuras en 3D hechas con polígonos, así que cambian según desde dónde se miren.
//  · Base y reciclaje: abiertos por los cuatro lados; los robots entran.
//  · Antena: maciza; los robots la rodean (radio ANTENA_R, en app.js).
//  Para cambiar su aspecto basta con retocar «base», «reciclaje» y «antena». Unidades: las del tapete.
// =====================================================================
"use strict";

const Lugares = {
  cache: {},
  // ---- piezas: cada cara es { v: [[x, y, z], …], c: [r, g, b], luz: brilla sola, suelo: pegada al suelo }
  pieza() {
    const F = [], cara = (v, c, o = {}, centro = null) => F.push({ v, c, centro, ...o });
    const aro = (x, y, r, z, n, g = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(g + i * 2 * Math.PI / n) * r, y + Math.sin(g + i * 2 * Math.PI / n) * r, z]);
    const tubo = (x, y, r0, r1, z0, z1, n, c, o = {}) => {        // cilindro o cono; c puede ser una función del lado
      const a = aro(x, y, r0, z0, n), b = aro(x, y, r1, z1, n);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = typeof c === "function" ? c(i) : c; cara([a[i], a[j], b[j], b[i]], q.c || q, { ...o, ...(q.luz ? { luz: true } : {}) }, [x, y, (z0 + z1) / 2]); }
    };
    const disco = (x, y, r, z, n, c, o) => cara(aro(x, y, r, z, n), c, o);
    const anillo = (x, y, r0, r1, z, n, c, o) => { const a = aro(x, y, r0, z, n), b = aro(x, y, r1, z, n); for (let i = 0; i < n; i++) { const j = (i + 1) % n; cara([a[i], a[j], b[j], b[i]], c, o); } };
    const caja = (x, y, w, d, z0, z1, c, tapa = c) => {
      const p = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([i, j]) => [x + i / 2, y + j / 2]), m = [x, y, (z0 + z1) / 2];
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; cara([[...p[i], z0], [...p[j], z0], [...p[j], z1], [...p[i], z1]], c, {}, m); }
      cara(p.map((q) => [...q, z1]), tapa, {}, m); if (z0 > 0) cara(p.map((q) => [...q, z0]), c, {}, m);
    };
    const barra = (a, b, g, c) => {                               // viga fina entre dos puntos
      const d = a.map((v, i) => b[i] - v), L = Math.hypot(...d) || 1, u = Math.abs(d[2]) / L > 0.9 ? [1, 0, 0] : [0, 0, 1];
      const cruz = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
      let s = cruz(d, u); const ls = Math.hypot(...s); s = s.map((v) => v / ls * g / 2); let t = cruz(d, s); const lt = Math.hypot(...t); t = t.map((v) => v / lt * g / 2);
      const e = (p, i, j) => p.map((v, k) => v + s[k] * i + t[k] * j), Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], m = a.map((v, i) => (v + b[i]) / 2);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; cara([e(a, ...Q[i]), e(a, ...Q[j]), e(b, ...Q[j]), e(b, ...Q[i])], c, {}, m); }
    };
    return { F, cara, aro, tubo, disco, anillo, caja, barra };
  },
  base(x, y) {                           // cúpula habitable sobre cuatro patas, con la plataforma de llegada debajo
    const P = this.pieza(), S = { suelo: true }, blanco = [232, 236, 242], gris = [150, 158, 172], oro = [214, 168, 74];
    P.disco(x, y, 35, 0, 24, [92, 102, 120], S); P.anillo(x, y, 21, 23.5, 0, 24, [61, 220, 132], S); P.anillo(x, y, 32.5, 34, 0, 24, [240, 196, 80], S);
    P.cara([[x - 9, y - 2, 0], [x + 9, y - 2, 0], [x + 9, y + 2, 0], [x - 9, y + 2, 0]], [225, 230, 238], S);
    P.cara([[x - 2, y - 9, 0], [x + 2, y - 9, 0], [x + 2, y + 9, 0], [x - 2, y + 9, 0]], [225, 230, 238], S);
    for (const [px, py] of P.aro(x, y, 34, 0, 4, Math.PI / 4)) {
      P.tubo(px, py, 3, 2, 0, 2, 8, oro); P.barra([px, py, 2], [px, py, 28], 1.8, blanco);
      P.barra([px, py, 14], [x + (px - x) * 0.72, y + (py - y) * 0.72, 28], 0.9, gris);
    }
    P.disco(x, y, 37, 28, 16, [84, 92, 110]); P.anillo(x, y, 12, 15, 27.8, 16, [255, 244, 205], { luz: true });     // techo con luz
    P.tubo(x, y, 37, 37, 28, 31, 16, [226, 92, 48]); P.tubo(x, y, 37, 34, 31, 37, 16, (i) => (i % 2 ? { c: [255, 222, 140], luz: true } : blanco));
    const R = [[34, 37], [28, 43], [19, 48], [8, 51], [0.5, 51.8]];
    for (let k = 0; k < 4; k++) P.tubo(x, y, R[k][0], R[k + 1][0], R[k][1], R[k + 1][1], 16, (i) => ((i + k) % 2 ? blanco : [206, 212, 222]));
    P.barra([x, y, 51], [x, y, 64], 0.8, gris); P.cara([[x, y, 64], [x + 11, y, 64], [x + 11, y, 58], [x, y, 58]], [61, 160, 240]);
    return { F: P.F, alto: 66, nombre: "BASE ARTEMIS" };
  },
  reciclaje(x, y) {                      // marquesina abierta con placas solares y tres contenedores al lado
    const P = this.pieza(), S = { suelo: true }, verde = [46, 160, 86], q = 33;
    P.cara([[x - q, y - q, 0], [x + q, y - q, 0], [x + q, y + q, 0], [x - q, y + q, 0]], [74, 98, 84], S);
    for (let k = 0; k < 3; k++) {        // las tres flechas del reciclaje, en el suelo
      const g = -Math.PI / 2 + k * 2 * Math.PI / 3, p = (r, a) => [x + Math.cos(g + a) * r, y + Math.sin(g + a) * r, 0];
      P.cara([p(12, 0), p(18, 0), p(18, 0.65), p(18, 1.25), p(12, 1.25), p(12, 0.65)], [190, 240, 190], S);
      P.cara([p(8.5, 1.25), p(21.5, 1.25), p(15, 1.85)], [190, 240, 190], S);
    }
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = x + i * 31, b = y + j * 31; P.caja(a, b, 4.5, 4.5, 0, 1.6, [120, 128, 136]); P.barra([a, b, 2], [a, b, 28], 1.7, [228, 234, 230]); }
    P.caja(x, y, 70, 70, 28, 32, verde, [30, 58, 110]);
    for (const i of [-1, 1]) P.cara([[x + i * 14 - 2, y - 24, 27.8], [x + i * 14 + 2, y - 24, 27.8], [x + i * 14 + 2, y + 24, 27.8], [x + i * 14 - 2, y + 24, 27.8]], [240, 255, 235], { luz: true });
    for (const j of [-1, 0, 1]) P.cara([[x - 32, y + j * 22 - 9, 34], [x + 32, y + j * 22 - 9, 34], [x + 32, y + j * 22 + 9, 42], [x - 32, y + j * 22 + 9, 42]], [38, 78, 150]);
    [[74, 125, 255], [34, 165, 91], [240, 190, 60]].forEach((c, k) => {
      const a = x - 39, b = y - 25 + k * 12.5; P.caja(a, b, 9, 10, 0, 12, c, c.map((v) => v * 0.6)); P.caja(a, b, 10, 11, 12, 14, c.map((v) => v * 0.75));
    });
    return { F: P.F, alto: 44, nombre: "♻ RECICLAJE" };
  },
  antena(x, y) {                         // torre de celosía con parábola apuntando a la Tierra
    const P = this.pieza(), blanco = [234, 238, 244], naranja = [240, 120, 50], r = ANTENA_R;
    P.tubo(x, y, r, r, 0, 4, 8, (i) => (i % 2 ? [250, 196, 60] : [40, 44, 54])); P.disco(x, y, r, 4, 8, [120, 128, 142]);
    const pie = P.aro(x, y, r * 0.72, 4, 4, Math.PI / 4), top = P.aro(x, y, 1.6, 36, 4, Math.PI / 4), en = (i, t) => pie[i].map((v, k) => v + (top[i][k] - v) * t);
    for (let i = 0; i < 4; i++) {
      P.barra(pie[i], top[i], 1, blanco);
      for (let k = 0; k < 4; k++) { const j = (i + 1) % 4; P.barra(en(i, k / 4), en(j, (k + 1) / 4), 0.55, k % 2 ? naranja : blanco); P.barra(en(i, (k + 1) / 4), en(j, (k + 1) / 4), 0.55, blanco); }
    }
    const az = Math.PI * 0.3, el = 0.55, n = [Math.cos(az) * Math.cos(el), Math.sin(az) * Math.cos(el), Math.sin(el)], u = [-Math.sin(az), Math.cos(az), 0];
    const w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], C = [x, y, 41];
    const pt = (rr, g) => C.map((v, k) => v + n[k] * (rr * rr / 40) + (u[k] * Math.cos(g) + w[k] * Math.sin(g)) * rr), N = 18;
    for (const [a, b, c] of [[0.3, 7, [214, 220, 230]], [7, 14, blanco]]) for (let i = 0; i < N; i++) { const g = i * 2 * Math.PI / N, h = (i + 1) * 2 * Math.PI / N; P.cara([pt(a, g), pt(b, g), pt(b, h), pt(a, h)], c); }
    const foco = C.map((v, k) => v + n[k] * 13); for (const g of [0.5, 2.6, 4.7]) P.barra(pt(12, g), foco, 0.5, [150, 158, 172]);
    P.caja(foco[0], foco[1], 2.4, 2.4, foco[2] - 1.2, foco[2] + 1.2, naranja); P.barra([x, y, 36], [x, y, 58], 0.8, blanco);
    P.caja(x, y, 2.4, 2.4, 58, 60.4, [255, 60, 60]); for (const f of P.F.slice(-6)) f.baliza = true;
    return { F: P.F, alto: 61, nombre: "ANTENA" };
  },

  // ---- dibujo: devuelve caras ya proyectadas, para mezclarlas por distancia con los objetos y los robots
  proyecta(e, W, H, L) {
    const ca = Math.cos(e.a), sa = Math.sin(e.a), alt = CAM.K / (100 / (2 * TAN) * 4 / 3), cerca = 2.5, out = [], rotulos = [];
    const sol = [0.62, -0.5, 0.6], X = (l, d) => (0.5 + 0.5 * (l / d) / TAN) * W, Y = (z, d) => (CAM.y0 + CAM.K * (1 - z / alt) / d) / 100 * H;
    for (const p of state.pois.puntos) {
      if (!["base", "reciclaje", "antena"].includes(p.tipo)) continue;
      const dx = p.x - e.x, dy = p.y - e.y, D = dx * ca + dy * sa, lat = -dx * sa + dy * ca; if (D < -60 || Math.abs(lat) > Math.max(0, D) * TAN + 90) continue;
      const M = (this.cache[`${p.id}|${p.x}|${p.y}`] ??= this[p.tipo](p.x, p.y));
      for (const f of M.F) {
        let v = f.v.map(([x, y, z]) => { const a = x - e.x, b = y - e.y; return [-a * sa + b * ca, a * ca + b * sa, z]; });
        if (v.every((q) => q[1] < cerca)) continue;
        if (v.some((q) => q[1] < cerca)) {                        // recorta lo que queda detrás de la cámara
          const r = []; v.forEach((q, i) => { const s = v[(i + 1) % v.length], qi = q[1] >= cerca, si = s[1] >= cerca; if (qi) r.push(q); if (qi !== si) { const t = (cerca - q[1]) / (s[1] - q[1]); r.push([q[0] + (s[0] - q[0]) * t, cerca, q[2] + (s[2] - q[2]) * t]); } }); v = r;
        }
        if (!f.k) {                                               // luz de la cara, una sola vez
          const [a, b, c] = f.v, i = b.map((q, k) => q - a[k]), j = c.map((q, k) => q - a[k]); let n = [i[1] * j[2] - i[2] * j[1], i[2] * j[0] - i[0] * j[2], i[0] * j[1] - i[1] * j[0]];
          const l = Math.hypot(...n) || 1; n = n.map((q) => q / l); let s = n.reduce((q, k, m) => q + k * sol[m], 0);
          if (f.centro) { const m = f.v[0].map((_, k) => f.v.reduce((q, w) => q + w[k], 0) / f.v.length - f.centro[k]); if (n.reduce((q, k, w) => q + k * m[w], 0) < 0) s = -s; } else s = Math.abs(s);
          f.k = f.suelo ? 0.85 : 0.5 + 0.5 * Math.max(0, s);
        }
        const br = f.baliza ? (performance.now() % 1400 < 700 ? 1 : 0.35) : f.luz ? 1 : f.k * L;
        out.push({ d: v.reduce((a, q) => a + Math.hypot(q[0], q[1]), 0) / v.length, suelo: f.suelo, pts: v.map((q) => [X(q[0], q[1]), Y(q[2], q[1])]), c: `rgb(${f.c.map((q) => Math.round(q * br)).join(",")})` });
      }
      if (D > 45 && D < 330) rotulos.push({ t: M.nombre, x: X(lat, D), y: Math.max(18, Y(M.alto, D) - 4), d: D });
    }
    return { caras: out, rotulos };
  },
  cara(g, f) {
    g.beginPath(); f.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.fillStyle = f.c; g.fill(); g.strokeStyle = f.c; g.lineWidth = 0.6; g.stroke();
  },
  rotulo(g, r, W) {
    g.font = "bold 11px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; const w = g.measureText(r.t).width + 10; if (r.x < -w / 2 || r.x > W + w / 2) return;
    const x = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, r.x)); g.fillStyle = "rgba(12,32,66,.85)"; g.fillRect(x - w / 2, r.y - 8, w, 16); g.fillStyle = "#cfe6ff"; g.fillText(r.t, x, r.y + 0.5);
  },
};
