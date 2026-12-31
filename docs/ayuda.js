// Simulador web del robot CoCube · Copyright (C) 2026 Manuel Hidalgo · Club Robótica Granada
// SPDX-License-Identifier: CC-BY-NC-ND-4.0
// =====================================================================
//  Ayuda: ventana por temas (botón «Ayuda», F1 o ?) y visita guiada por los paneles.
//  Funciona sin conexión. «Usar» copia la orden de ejemplo en la planificación, sin ejecutarla.
// =====================================================================
"use strict";

const orden = (t) => `<p class="ay-orden"><span>${t}</span><button data-orden="${t}">Usar</button></p>`;
const AYUDA = [
  ["🚀 Empezar", `<h3>Tu primera misión</h3>
    <ol><li>Toca la tarjeta <b>CoCube 1</b> en «Flota CoCube».</li><li>Haz clic en un punto vacío del mapa: el robot va solo.</li>
    <li>Usa esta orden y pulsa <b>Planificar</b>:</li></ol>${orden("El CoCube 1 explora el cráter Shackleton y vuelve a la base")}
    <ol start="4"><li>Lee el plan y pulsa <b>✔ Aprobar y ejecutar</b>.</li></ol>
    <p><b>■ PARADA</b> (o la barra espaciadora) detiene todos los robots. <b>⌂ INICIO</b> limpia el tapete y los devuelve a la base.</p>
    <p><button data-visita class="go">👀 Ver qué hace cada panel</button></p>`],
  ["🕹️ Mover los robots", `<h3>Cuatro maneras</h3>
    <table><tr><th>Clic en el mapa</th><td>El robot seleccionado va a ese punto.</td></tr><tr><th>Arrastrar en el mapa</th><td>Dibujas el trayecto.</td></tr>
    <tr><th>Orden escrita o dictada</th><td>El programa prepara un plan y tú lo apruebas.</td></tr><tr><th>Control manual</th><td>Flechas de la pantalla o del teclado, o W A S D, mientras las mantienes pulsadas.</td></tr></table>
    <h3>Coordenadas</h3><p>El tapete mide 500 × 400. La x crece hacia la derecha y la y, <b>hacia abajo</b>.</p>${orden("El CoCube 1 va a (220, 220)")}
    <p>Los botones ×1, ×2 y ×4 aceleran la simulación.</p>`],
  ["🌑 Cráteres y choques", `<h3>Cráteres</h3><p>Las órdenes, los clics y los trayectos <b>rodean todos los cráteres</b>, grandes y pequeños. Si el destino está dentro de uno, el robot se queda en el borde.</p>
    <p>Solo se entra con <b>control manual</b>. La siguiente orden lo saca por el borde más cercano.</p>
    <h3>Edificios</h3><p>En la <b>Base Artemis</b> y en el <b>depósito de reciclaje</b> los robots pueden entrar. La <b>antena</b> es maciza: la rodean y no se puede atravesar ni a mano.</p>
    <h3>Choques</h3><p>Los robots no chocan. Cuando se cruzan, uno cede el paso, rodea al otro o le pide que se aparte (↔️ en el registro). También frenan si los conduces a mano.</p>
    <p>Los robots reales no tienen este control de cruces: vígilalos y ten la PARADA a mano.</p>`],
  ["🦾 Pinza y objetos", `<h3>Colocar objetos</h3><ul><li><b>Generar</b> los reparte al azar.</li><li><b>Añadir</b> usa las coordenadas que escribas.</li><li><b>Colocar en el mapa</b> espera a que hagas clic.</li></ul>
    <p>¿No los ves? Comprueba que están marcadas las casillas <b>Objetos</b>, <b>Muestras</b> y <b>Residuos</b> debajo del mapa.</p>
    <h3>Recoger</h3><p>Monta la pinza en «Módulos montados». Lleva un objeto cada vez.</p>${orden("El CoCube 1 recoge la muestra roja y la lleva a la base")}${orden("Los CoCube 1 y 2 recogen todas las muestras y las llevan a la base")}
    <p>A mano: acércate despacio, <kbd>E</kbd> cierra y <kbd>Q</kbd> abre.</p>`],
  ["📷 Cámara", `<h3>Qué cámara se ve</h3><p>La del CoCube que la lleve montada. Si la llevan los dos, la del seleccionado: toca su tarjeta para cambiar. Si no la lleva ninguno, la ventana queda <b>esperando montaje</b>.</p>
    <h3>Enseñar un objeto</h3><ol><li>Monta la cámara en «Módulos montados».</li><li>En <b>Poner delante</b>, elige un objeto y pulsa <b>Poner</b>.</li><li>Escribe su nombre y pulsa <b>🎓 Aprender</b>. Si lo mantienes pulsado, guarda más ejemplos.</li><li>Repite con otros. <b>📊 Examinar</b> te dice cuánto acierta.</li></ol>
    <p><b>⚡ Aprender todo</b> enseña de golpe las nueve cosas del simulador.</p>
    <h3>Si dice «desconocido»</h3><p>Enseña más ejemplos con esa luz o baja el umbral de confianza. En modo <b>Color</b> solo distingue rojo, verde y azul.</p>
    <h3>Un robot solo</h3><p>Necesita cámara y pinza.</p>${orden("El CoCube 1 clasifica con la cámara: los residuos al reciclaje y las muestras a la base, sin ayuda")}`],
  ["❓ Lo desconocido", `<h3>Cuando ve algo que no conoce</h3><ol><li>El CoCube con cámara se queda a una distancia segura: ni encima ni demasiado lejos.</li><li>Toma 12 ejemplos y <b>te pregunta qué es</b>.</li>
    <li>Escribe su nombre, elige qué hacer y pulsa <b>🎓 Aprender</b>. Si lo dejas vacío, lo llama «Desconocido 1». Con <b>Ignorar</b>, sigue su camino.</li><li>Pasa las coordenadas al CoCube con pinza, que lo recoge.</li></ol>${orden("El CoCube 1 busca con la cámara objetos desconocidos y el CoCube 2 los lleva a la base")}
    <p><button data-escena="desconocido" class="go">🎬 Preparar un ejemplo</button> <span class="muted">Sustituye lo que haya en el tapete y en la memoria de la cámara.</span></p>
    <h3>Visto por la cámara</h3><p>Es la lista de lo que ha visto, con sus coordenadas. <b>¿Qué es?</b> manda al robot a estudiarlo. <b>📡 Recoger</b> propone un plan para otro CoCube con pinza.</p>
    <h3>A mano</h3><p>Un CoCube con cámara y sin pinza se para a 72 unidades de lo que ve, también de otro CoCube. Se desactiva en <b>Guardar distancia</b>.</p>`],
  ["🤝 Trabajo en pareja", `<h3>Uno busca y otro recoge</h3><ol><li>Monta la <b>cámara</b> en el CoCube 1 y la <b>pinza</b> en el CoCube 2.</li><li>Enseña los objetos a la cámara.</li><li>Da la orden:</li></ol>${orden("El CoCube 1 busca con la cámara los residuos y el CoCube 2 los lleva al depósito de reciclaje")}
    <p>Cuando el CoCube 1 reconoce algo, se queda a 72 unidades o más para dejar sitio y envía las coordenadas (📡). El CoCube 2 va, lo coge y lo entrega. Mientras tanto, el primero sigue buscando.</p>
    <p>Si hay otro CoCube con pinza, la pareja se forma sola. Para evitarlo, añade <b>«sin ayuda»</b> a la orden.</p>
    <p><button data-escena="pareja" class="go">🎬 Preparar un ejemplo</button> <span class="muted">Sustituye lo que haya en el tapete y en la memoria de la cámara.</span></p>`],
  ["🧠 Órdenes que entiende", `<p>Di <b>quién</b>, <b>qué</b> y <b>dónde</b>.</p><table>
    <tr><th>Quién</th><td>el CoCube 1, los CoCube 1 y 2, todos los CoCube. Si no lo dices, va el seleccionado.</td></tr>
    <tr><th>Qué</th><td>va a, explora, patrulla, recoge, lleva, deja, busca o clasifica con la cámara, vuelve a la base, abre o cierra la pinza</td></tr>
    <tr><th>Dónde</th><td>base, antena, reciclaje, Cabeus, Shackleton, (x, y) o el nombre de un objeto</td></tr></table>
    ${orden("Todos los CoCube a la antena")}${orden("CoCube 2, patrulla alrededor del cráter Cabeus")}
    <p>Con 🎤 puedes dictarlas (Chrome o Edge, con conexión).</p>`],
  ["📝 Registro y datos", `<ul><li><b>Guardar</b> descarga los mensajes en un archivo de texto.</li><li><b>Datos CSV</b> descarga la posición de cada robot cada medio segundo, para una hoja de cálculo.</li><li><b>Guardar modelo</b> y <b>Cargar modelo</b> pasan lo aprendido por la cámara de un ordenador a otro.</li></ul>`],
  ["⌨️ Teclado", `<table><tr><th><kbd>W</kbd> <kbd>S</kbd> o <kbd>↑</kbd> <kbd>↓</kbd></th><td>Avanzar y retroceder</td></tr><tr><th><kbd>A</kbd> <kbd>D</kbd> o <kbd>←</kbd> <kbd>→</kbd></th><td>Girar</td></tr>
    <tr><th><kbd>Q</kbd> <kbd>E</kbd></th><td>Abrir y cerrar la pinza</td></tr><tr><th><kbd>Espacio</kbd></th><td>Parada general</td></tr><tr><th><kbd>F1</kbd> o <kbd>?</kbd></th><td>Abrir esta ayuda</td></tr><tr><th><kbd>Esc</kbd></th><td>Cerrarla</td></tr></table>
    <p>Mientras escribes en una casilla o está abierta la ayuda, las teclas no mueven los robots.</p>`],
  ["🛠️ Problemas", `<table><tr><th>El teclado no mueve el robot</th><td>Haz clic fuera de la casilla de texto.</td></tr>
    <tr><th>No aparecen los objetos</th><td>Marca sus casillas debajo del mapa.</td></tr>
    <tr><th>«No hay forma de coger…»</th><td>Está dentro de un cráter o rodeado. Muévelo o cógelo a mano.</td></tr>
    <tr><th>«No lleva cámara» o «no lleva pinza»</th><td>Móntala en «Módulos montados».</td></tr>
    <tr><th>«La cámara no ha aprendido eso»</th><td>Usa en la orden el mismo nombre con el que lo enseñaste.</td></tr>
    <tr><th>Quiero empezar de cero</th><td><b>⌂ INICIO</b>. Para la cámara, <b>Borrar memoria</b>.</td></tr></table>`],
];

const Ayuda = {
  tema: 0, paso: -1,
  VISITA: [
    [".map-panel", "Mapa", "Haz clic para enviar el robot seleccionado a un punto, o arrastra para dibujar su trayecto."],
    [".log-panel", "Registro de la misión", "Cuenta todo lo que pasa. Desde aquí se descargan los mensajes y los datos."],
    [".col:nth-child(2) .panel:nth-child(1)", "Flota CoCube", "Elige el robot, monta la pinza o la cámara y conduce a mano."],
    [".objs", "Objetos para recoger", "Coloca objetos, muestras y residuos, al azar o donde quieras."],
    [".col:nth-child(3) .panel:nth-child(1)", "Planificación", "Escribe o dicta una orden. El plan no se ejecuta hasta que lo apruebas."],
    [".col:nth-child(3) .panel:nth-child(2)", "Cámara", "Muestra lo que ve el robot. Aquí le enseñas a reconocer objetos."],
    ["header .status", "Barra superior", "Velocidad de la simulación, tutorial, ayuda, INICIO y PARADA."],
  ],
  abrir(i = this.tema) {
    this.finVisita(); this.ver(i);
    if (!$("#ayuda").open) $("#ayuda").showModal();
    if (state.robots.length && held.size) { held.clear(); manual("S"); }     // no dejar un robot en marcha
  },
  ver(i) {
    this.tema = i;
    document.querySelectorAll("#ay-temas button").forEach((b, k) => { b.classList.toggle("on", k === i); if (k === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    const c = $("#ay-texto"); c.innerHTML = AYUDA[i][1]; c.scrollTop = 0;
    for (const b of c.querySelectorAll("[data-orden]")) b.onclick = () => {
      $("#ai-text").value = b.dataset.orden; $("#ayuda").close(); $("#ai-text").scrollIntoView({ block: "center" }); $("#ai-text").focus();
      log("💡 Orden de ejemplo preparada: pulsa «Planificar»");
    };
    for (const b of c.querySelectorAll("[data-escena]")) {
      b.disabled = !state.demo; b.onclick = () => { $("#ayuda").close(); if (Sim.robots.length) { Sim.reset(); state.pendingPlan = null; } Extras.escena(b.dataset.escena); };
    }
    for (const b of c.querySelectorAll("[data-visita]")) b.onclick = () => { $("#ayuda").close(); this.visita(0); };
  },
  visita(i) {
    this.finVisita(); if (i < 0 || i >= this.VISITA.length) return;
    this.paso = i; const [sel, t, d] = this.VISITA[i], p = document.querySelector(sel), v = $("#visita");
    p.classList.add("ay-foco"); p.scrollIntoView({ block: "nearest" });
    v.classList.remove("hidden"); $("#vi-n").textContent = `${i + 1} de ${this.VISITA.length}`; $("#vi-t").textContent = t; $("#vi-d").textContent = d;
    $("#vi-antes").disabled = i === 0; $("#vi-sig").textContent = i === this.VISITA.length - 1 ? "Terminar" : "Siguiente"; $("#vi-sig").focus({ preventScroll: true });
    // la tarjeta se pone junto al panel, sin salirse de la pantalla
    const r = p.getBoundingClientRect(), w = v.offsetWidth, h = v.offsetHeight, M = 12;
    const x = r.right + w + M < innerWidth ? r.right + M : r.left - w - M > 0 ? r.left - w - M : Math.max(M, (innerWidth - w) / 2);
    const y = i === this.VISITA.length - 1 ? r.bottom + M : r.top + M;
    const lado = x === r.right + M || x === r.left - w - M;
    v.style.left = x + "px"; v.style.top = (lado || i === this.VISITA.length - 1 ? Math.max(M, Math.min(innerHeight - h - M, y)) : innerHeight - h - M) + "px";
  },
  finVisita() { this.paso = -1; document.querySelector(".ay-foco")?.classList.remove("ay-foco"); $("#visita").classList.add("hidden"); },
  init() {
    AYUDA.push(["ℹ️ Licencia", `<p>Simulador y tutorial: Manuel Hidalgo · Club Robótica Granada. Licencia <a href="https://creativecommons.org/licenses/by-nc-nd/4.0/deed.es" target="_blank" rel="noopener">CC BY-NC-ND 4.0</a>, sin garantía.</p><p>Puedes usarlos en clase y compartirlos tal cual, citando al autor. No se pueden vender ni publicar versiones modificadas sin su permiso.</p><p><a href="https://github.com/leobotmanuel/SimuladorRobotCoCube" target="_blank" rel="noopener">Repositorio en GitHub</a></p>`]);
    AYUDA.forEach(([t], i) => { const b = document.createElement("button"); b.textContent = t; b.onclick = () => this.ver(i); $("#ay-temas").appendChild(b); });
    $("#btn-ayuda").onclick = () => this.abrir();
    $("#ay-cerrar").onclick = () => $("#ayuda").close();
    $("#ayuda").addEventListener("click", (e) => { if (e.target === $("#ayuda")) $("#ayuda").close(); });      // clic fuera
    $("#vi-antes").onclick = () => this.visita(this.paso - 1); $("#vi-sig").onclick = () => this.visita(this.paso + 1); $("#vi-fin").onclick = () => this.finVisita();
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.paso >= 0) return this.finVisita();
      const escribe = /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !/^(checkbox|range)$/.test(e.target.type);
      if (e.key === "F1" || (e.key === "?" && !escribe)) { e.preventDefault(); if (!document.querySelector("dialog[open]")) this.abrir(); }
    });
  },
};
Ayuda.init();
