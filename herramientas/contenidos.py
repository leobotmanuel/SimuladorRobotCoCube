# Copyright (C) 2026 Manuel Hidalgo · Club Robótica Granada
# SPDX-License-Identifier: CC-BY-NC-ND-4.0
"""Contenidos del tutorial. Cada página: (id, padre, título, [bloques]); cada bloque: (título, icono, tipo, datos)."""
SIM = "https://leobotmanuel.github.io/SimuladorRobotCoCube/"

def boton(escena, texto="Abrir la actividad en el simulador"):
    q = f"?escena={escena}" if escena else ""
    return f'<p class="cc-btn"><a href="{SIM}{q}" target="_blank" rel="noopener">🚀 {texto}</a></p>'
def img(n, alt, pie, w=900):
    return f'<figure class="cc-fig"><img src="{{{{context_path}}}}/{n}" alt="{alt}" style="max-width:{w}px;width:100%;height:auto"><figcaption>{pie}</figcaption></figure>'
def ficha(nivel, tiempo, aprendes, necesitas="Un ordenador con Chrome o Edge. No hace falta el robot."):
    return (f'<table class="cc-ficha"><tbody><tr><th>Para quién</th><td>{nivel}</td><th>Tiempo</th><td>{tiempo}</td></tr>'
            f'<tr><th>Qué aprenderás</th><td colspan="3">{aprendes}</td></tr><tr><th>Qué necesitas</th><td colspan="3">{necesitas}</td></tr></tbody></table>')
def retos(basico, medio, experto):
    return "".join(f'<div class="cc-reto cc-{c}"><p><strong>{n}</strong></p>{t}</div>' for c, n, t in
                   [("b", "🟢 Básico", basico), ("m", "🟡 Medio", medio), ("e", "🔴 Experto", experto)])
def pista(titulo, t): return f'<details class="cc-pista"><summary>{titulo}</summary>{t}</details>'
def nota(t): return f'<div class="cc-nota">{t}</div>'
def orden(t): return f'<p class="cc-orden">«{t}»</p>'
def ir(pid, t): return f'<a href="exe-node:{pid}">{t}</a>'

T, VF, REL, ORD, FORM = "text", "trueorfalse", "relate", "scrambled-list", "form"

PAGINAS = [
("INICIO", None, "Inicio", [
 ("Una base en la Luna y dos robots", "start", T, f"""
<p class="cc-lead">Eres operador u operadora del Centro de Control Lunar. Dos robots CoCube esperan tus órdenes en la Base Artemis: hay cráteres que explorar, muestras que traer y residuos que reciclar.</p>
<p>En este tutorial aprenderás a manejarlos con el <strong>simulador web del robot CoCube</strong>. Empezarás conduciendo con las flechas y acabarás enseñando a una cámara a reconocer objetos, para que el robot decida por sí mismo qué recoger y dónde dejarlo.</p>
{img("pantalla.png", "Pantalla del simulador con el mapa lunar, el registro, la flota, los objetos, la planificación y la cámara", "El Centro de Control Lunar. Los números se explican en «La pantalla».")}
{boton("", "Abrir el simulador")}"""),
 ("Elige tu itinerario", "roadmap", T, f"""
<table class="cc-tabla"><thead><tr><th>Itinerario</th><th>Actividades</th><th>Sesiones de 55 min</th></tr></thead><tbody>
<tr><td><strong>1.º y 2.º de ESO</strong></td><td>1, 2, 3, 4, 6 y 7 (niveles básico y medio)</td><td>5</td></tr>
<tr><td><strong>3.º y 4.º de ESO</strong></td><td>2, 3, 5, 6, 7, 8 y reto final</td><td>6</td></tr>
<tr><td><strong>Bachillerato</strong></td><td>3, 5, 6, 8, 9, 10 y reto final (nivel experto)</td><td>7</td></tr>
<tr><td><strong>Solo una hora</strong></td><td>1, 4 y 6</td><td>1</td></tr></tbody></table>
<p>Todas las actividades se organizan igual: una ficha, los pasos, tres retos (🟢 básico, 🟡 medio y 🔴 experto) y unas preguntas para comprobar lo aprendido.</p>
{nota("<strong>El botón «Abrir la actividad en el simulador» prepara el tapete por ti</strong>: coloca los objetos, monta los módulos y deja escrita la primera orden.")}"""),
]),

("SIM", None, "Conoce el simulador", [
 ("Antes de despegar", "explore", T, f"""
<p>El simulador reproduce un tapete de 500 × 400 unidades con el Polo Sur de la Luna y dos robots CoCube. Funciona en el navegador, sin instalar nada y sin robot.</p>
<ul><li>{ir("PANTALLA", "La pantalla")}: para qué sirve cada panel.</li><li>{ir("MODULOS", "El CoCube y sus módulos")}: la pinza y la cámara.</li></ul>
{boton("", "Abrir el simulador")}"""),
]),
("PANTALLA", "SIM", "La pantalla", [
 ("Los siete paneles", "observe", T, f"""
{img("pantalla.png", "Pantalla del simulador con siete zonas numeradas", "Pantalla completa a 1920 × 1080.", 1100)}
<table class="cc-tabla"><thead><tr><th>N.º</th><th>Panel</th><th>Para qué sirve</th></tr></thead><tbody>
<tr><td>1</td><td><strong>Mapa</strong></td><td>Tocar envía el robot a un punto. Arrastrar dibuja un trayecto.</td></tr>
<tr><td>2</td><td><strong>Registro de la misión</strong></td><td>Cuenta todo lo que pasa. «Datos CSV» descarga la posición de los robots para una hoja de cálculo.</td></tr>
<tr><td>3</td><td><strong>Flota CoCube</strong></td><td>Elegir robot, montar la pinza o la cámara y conducir a mano.</td></tr>
<tr><td>4</td><td><strong>Objetos para recoger</strong></td><td>Colocar objetos, muestras y residuos, al azar o con coordenadas.</td></tr>
<tr><td>5</td><td><strong>Planificación (IA)</strong></td><td>Escribir o dictar una orden y aprobar el plan antes de ejecutarlo.</td></tr>
<tr><td>6</td><td><strong>Cámara</strong></td><td>Ver lo que ve el robot y enseñarle objetos.</td></tr>
<tr><td>7</td><td><strong>Barra superior</strong></td><td>Velocidad de la simulación (×1, ×2, ×4), tutorial, <strong>Ayuda</strong> (también con F1), INICIO y PARADA.</td></tr></tbody></table>
{nota("<strong>PARADA</strong> (o la barra espaciadora) detiene todos los robots. En robótica, la parada de emergencia es lo primero que se aprende.")}
<p>En un portátil los paneles se reparten en dos columnas, y en un móvil o una tableta, en una sola.</p>"""),
 ("Teclas útiles", "guide", T, """
<table class="cc-tabla"><thead><tr><th>Tecla</th><th>Acción</th></tr></thead><tbody><tr><td><kbd>W</kbd> <kbd>S</kbd></td><td>Avanzar y retroceder</td></tr><tr><td><kbd>A</kbd> <kbd>D</kbd></td><td>Girar a la izquierda y a la derecha</td></tr><tr><td><kbd>Q</kbd> <kbd>E</kbd></td><td>Abrir y cerrar la pinza</td></tr><tr><td><kbd>Espacio</kbd></td><td>Parada general</td></tr></tbody></table>"""),
 ("¿Qué panel usarías?", "piece", REL, ("<p>Une cada tarea con el panel que necesitas.</p>", [
   ("Mandar un robot a un punto con un toque", "Mapa"), ("Montar la cámara en el CoCube 2", "Flota CoCube"),
   ("Escribir una orden con palabras", "Planificación (IA)"), ("Saber a qué hora se cogió una muestra", "Registro de la misión"),
   ("Colocar una lata en (300, 200)", "Objetos para recoger")])),
]),
("MODULOS", "SIM", "El CoCube y sus módulos", [
 ("Un robot que cabe en la mano", "technology", T, """
<p>CoCube es un robot de sobremesa con dos ruedas, pantalla y zumbador. Sabe dónde está porque lee por debajo unos <strong>micropuntos</strong> impresos en el tapete: cada zona tiene un dibujo distinto, así que con mirar el suelo conoce sus coordenadas y su orientación.</p>
<p>Se le pueden acoplar módulos. El simulador incluye dos, que se montan por separado en cada robot desde <strong>Flota CoCube → Módulos montados</strong>:</p>
<table class="cc-tabla"><thead><tr><th>Módulo</th><th>Qué hace</th><th>Qué no hace</th></tr></thead><tbody>
<tr><td><strong>🦾 Pinza</strong></td><td>Un servo abre y cierra dos mordazas (0° a 70°). Lleva un objeto cada vez.</td><td>No tiene sensor: no sabe si ha cogido algo.</td></tr>
<tr><td><strong>📷 Cámara</strong></td><td>Detecta colores y reconoce objetos aprendidos.</td><td>No reconoce nada que no le hayas enseñado.</td></tr></tbody></table>
<p>Con la pinza sola, <em>tú</em> le dices dónde está cada cosa. Con la cámara, el robot la <em>busca</em>. Con las dos, busca, coge y reparte.</p>"""),
 ("Las cosas del tapete", "pieces", T, """
<table class="cc-tabla"><thead><tr><th>Tipo</th><th>Forma</th><th>Variantes</th></tr></thead><tbody>
<tr><td><strong>Objeto</strong></td><td>Cuadrado</td><td>Rojo, magenta, cian</td></tr><tr><td><strong>Muestra</strong></td><td>Redonda</td><td>Roja, magenta, cian</td></tr><tr><td><strong>Residuo</strong></td><td>Con su silueta</td><td>Lata (azul), botella (verde), cartón (marrón)</td></tr></tbody></table>"""),
 ("Comprueba", "ask", VF, ("<p>¿Verdadero o falso?</p>", [
   ("La pinza avisa cuando ha cogido un objeto.", 0, "No lleva sensor. El simulador lo estima por la posición: da por cogido lo que esté justo delante al cerrarla."),
   ("El CoCube conoce su posición gracias a los micropuntos del tapete.", 1, "Los lee con un sensor situado en la parte de abajo."),
   ("Un mismo CoCube puede llevar la pinza y la cámara a la vez.", 1, "Es lo que hace falta para clasificar objetos sin ayuda.")])),
]),

("MOVER", None, "Moverse por la Luna", [
 ("Tres maneras de dar órdenes", "geography", T, f"""
<p>Un robot se puede manejar con más o menos autonomía. En este bloque probarás tres niveles:</p>
<ul><li>{ir("A1", "Actividad 1")}: tú conduces, segundo a segundo.</li><li>{ir("A2", "Actividad 2")}: tú marcas el destino y el robot calcula cómo llegar.</li><li>{ir("A3", "Actividad 3")}: tú dices lo que quieres con palabras y el robot propone un plan.</li></ul>"""),
]),
("A1", "MOVER", "1 · Primer paseo", [
 ("Ficha", "objectives", T, ficha("1.º a 3.º de ESO", "25 min", "Conducir a mano, dibujar trayectos y usar la parada de emergencia.") + boton("paseo")),
 ("Paso a paso", "activity", T, f"""
<ol><li>Toca la tarjeta <strong>CoCube 1</strong>. El círculo verde del mapa indica qué robot manejas.</li>
<li>Avanza con <kbd>W</kbd> y gira con <kbd>A</kbd> y <kbd>D</kbd>. El robot se mueve mientras mantienes la tecla.</li>
<li>Sube la velocidad a 100 y repite. ¿Te resulta más fácil o más difícil parar donde quieres?</li>
<li>Haz clic en un punto vacío del mapa: el robot va solo.</li>
<li>Haz clic dentro del cráter Cabeus. Lee el registro: el robot se queda en el borde.</li>
<li>Conduce a mano contra la antena: es maciza y no se puede atravesar. En la Base Artemis y en el depósito de reciclaje, en cambio, sí puedes entrar.</li>
<li>Ahora entra en el cráter con <kbd>W</kbd>. A mano sí se puede: la responsabilidad es tuya.</li>
<li>Arrastra el ratón para dibujar un trayecto.</li></ol>
{img("trayecto.png", "Mapa con un trayecto dibujado a mano con línea discontinua blanca", "Mientras arrastras, el simulador marca las zonas que el robot no puede cruzar.", 640)}"""),
 ("Retos", "sport", T, retos("<p>Lleva el CoCube 1 desde la base hasta la antena conduciendo a mano, sin pisar ningún cráter grande.</p>",
   "<p>Dibuja un solo trayecto que pase cerca de la antena, el depósito de reciclaje y el cráter Shackleton, y vuelva a la base.</p>",
   "<p>Escribe tu inicial en el suelo lunar. Activa «Trayectoria», dibuja la letra y haz una captura del rastro.</p>")),
 ("Comprueba", "ask", VF, ("<p>¿Verdadero o falso?</p>", [
   ("Si toco dentro del cráter Cabeus, el robot entra en él.", 0, "El planificador lo deja en el borde, porque es una zona peligrosa. Solo se entra conduciendo a mano."),
   ("La barra espaciadora detiene a los dos robots.", 1, "Es la parada general.")])),
]),
("A2", "MOVER", "2 · Coordenadas", [
 ("Ficha", "objectives", T, ficha("1.º a 4.º de ESO", "50 min", "Situar puntos en un plano, calcular distancias y leer un ángulo de orientación.") + boton("coordenadas")),
 ("Un mapa con el eje Y hacia abajo", "math", T, """
<p>El tapete mide 500 × 400 unidades. La <strong>x</strong> crece hacia la derecha, como en clase de Matemáticas, pero la <strong>y</strong> crece <strong>hacia abajo</strong>. Es lo habitual en pantallas e imágenes: el (0, 0) está arriba a la izquierda.</p>
<table class="cc-tabla"><thead><tr><th>Lugar</th><th>Coordenadas</th></tr></thead><tbody><tr><td>Base Artemis</td><td>(90, 305)</td></tr><tr><td>Antena de comunicaciones</td><td>(100, 95)</td></tr><tr><td>Cráter Cabeus</td><td>(255, 130)</td></tr><tr><td>Depósito de reciclaje</td><td>(410, 95)</td></tr><tr><td>Cráter Shackleton</td><td>(385, 300)</td></tr></tbody></table>
<p>El ángulo de la tarjeta del robot indica hacia dónde mira: 0° es la derecha, 90° abajo, 180° la izquierda y 270° arriba.</p>"""),
 ("Paso a paso", "activity", T, f"""
<ol><li>Escribe en la planificación:{orden("El CoCube 1 va a (220, 220)")}Pulsa <strong>Planificar</strong>, lee el plan y apruébalo.</li>
<li>Encadena destinos:{orden("El CoCube 2 va a (150, 110), luego a (350, 110) y vuelve a la base")}El cráter Cabeus está en medio. ¿Cuántos puntos ha añadido el plan para rodearlo?</li>
<li>Pide un punto imposible, como (600, 200), y lee el aviso del registro.</li></ol>"""),
 ("Retos", "sport", T, retos("<p>Coloca una muestra roja en (300, 220) escribiendo sus coordenadas en «Objetos para recoger».</p><p>Comprueba en el mapa que está donde esperabas.</p>",
   r"<p>Calcula la distancia en línea recta entre la base y la antena con \(d=\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}\).</p>" + pista("Ver la solución", r"<p>\(d=\sqrt{(100-90)^2+(95-305)^2}=\sqrt{100+44100}\approx 210\) unidades.</p>"),
   "<p>Envía un robot a un punto lejano y descarga los <strong>Datos CSV</strong>. En una hoja de cálculo, representa la distancia recorrida frente al tiempo.</p><p>¿En qué tramo la velocidad es constante? ¿Qué ocurre al llegar?</p>" + pista("Pista", "<p>La velocidad es la pendiente de la gráfica. El robot frena cerca del destino, así que la curva se aplana al final.</p>"))),
 ("Comprueba", "ask", FORM, ("<p>Elige la respuesta correcta.</p>", [
   ("Un robot pasa de (100, 100) a (100, 300). ¿Hacia dónde se ha movido en el mapa?", ["Hacia arriba", "*Hacia abajo", "Hacia la derecha"]),
   ("¿Qué ángulo marca un robot que mira hacia arriba?", ["0°", "90°", "*270°"]),
   ("¿A qué distancia están (100, 100) y (130, 140)?", ["*50 unidades", "70 unidades", "40 unidades"])])),
]),
("A3", "MOVER", "3 · Habla con el robot", [
 ("Ficha", "objectives", T, ficha("ESO y Bachillerato", "50 min", "Redactar órdenes sin ambigüedad y revisar un plan antes de aprobarlo.", "Chrome o Edge, y micrófono si quieres dictar.") + boton("ordenes")),
 ("Del lenguaje al plan", "discuss", T, f"""
<p>Escribe una orden y pulsa <strong>Planificar</strong>. El intérprete busca en la frase <em>quién</em> (qué CoCube), <em>qué</em> (ir, explorar, patrullar, recoger…) y <em>dónde</em> (un lugar o unas coordenadas). Con eso construye una lista de pasos.</p>
{img("plan-pasos.png", "Plan de una misión con sus pasos numerados y los botones Aprobar y ejecutar, y Descartar", "El plan no se ejecuta hasta que una persona lo aprueba.", 560)}
{nota("<strong>Supervisión humana.</strong> El programa propone y tú decides. Este paso existe porque un sistema automático puede entender mal una orden, y el error lo paga el robot.")}"""),
 ("Paso a paso", "activity", T, f"""
<ol><li>Planifica la orden que ya está escrita y cuenta sus pasos. ¿Cuáles no habías pedido?</li>
<li>Prueba con toda la flota:{orden("Todos los CoCube a la antena")}Fíjate en que no van al mismo punto. ¿Por qué?</li>
<li>Pide una patrulla:{orden("CoCube 2, patrulla alrededor del cráter Cabeus")}</li>
<li>Pulsa 🎤 y dicta una orden. Si el navegador escribe mal «CoCube», el simulador lo corrige.</li></ol>"""),
 ("Retos", "sport", T, retos("<p>Consigue que un robot visite los dos cráteres y vuelva a la base con una sola orden.</p>",
   "<p>Escribe tres órdenes que una persona entendería y el intérprete no. Explica qué le falta a cada una.</p>",
   "<p>El intérprete funciona con palabras clave, no con un modelo de lenguaje. Diseña una tabla con dos ventajas y dos inconvenientes de cada enfoque para controlar un robot real.</p>")),
 ("Ordena el proceso", "piece", ORD, ("<p>Coloca en orden lo que ocurre desde que piensas una misión hasta que termina.</p>",
   ["Escribir o dictar la orden", "El intérprete identifica robot, acción y destino", "Se calcula una ruta que rodea los cráteres", "El plan aparece en pantalla", "Una persona lo revisa y lo aprueba", "El robot ejecuta los pasos", "El registro confirma que ha terminado"])),
]),

("PINZA", None, "La pinza", [
 ("Coger sin sentir", "perform", T, f"""
<p>La pinza del CoCube no tiene sensor de contacto. Cierra las mordazas y ya está: no sabe si entre ellas hay una muestra o aire. Por eso todo depende de <strong>colocarse bien antes de cerrar</strong>.</p>
<ul><li>{ir("A4", "Actividad 4")}: recoger y entregar, a mano y con una orden.</li><li>{ir("A5", "Actividad 5")}: dos robots que se reparten el trabajo.</li></ul>"""),
]),
("A4", "PINZA", "4 · Recoge y entrega", [
 ("Ficha", "objectives", T, ficha("ESO", "50 min", "Alinear el robot, usar la pinza y descomponer una tarea en pasos.") + boton("pinza")),
 ("Paso a paso", "activity", T, f"""
<ol><li>El CoCube 1 ya lleva la pinza. Ábrela con <kbd>Q</kbd>.</li>
<li>Conduce hasta el <strong>objeto cian</strong> con velocidad 20 o 30. El objeto debe quedar entre las mordazas.</li>
<li>Cierra con <kbd>E</kbd> y lee el registro. Si has fallado, te dice a cuántas unidades estaba.</li>
<li>Llévalo a la Base Artemis y suéltalo.</li>
<li>Ahora deja que lo haga el planificador:{orden("El CoCube 1 recoge la muestra roja y la lleva a la base")}</li></ol>
{img("pinza-plan.png", "Mapa con la ruta propuesta para recoger la muestra roja y llevarla a la base", "Antes de aprobar, el mapa muestra la ruta y dónde se usará la pinza.", 640)}"""),
 ("Ordena los pasos del robot", "piece", ORD, ("<p>¿En qué orden coge y entrega una muestra?</p>",
   ["Abrir la pinza para prepararla", "Ir a un punto alineado con la muestra", "Avanzar recto hasta tenerla entre las mordazas", "Cerrar la pinza", "Ir hasta el destino", "Abrir la pinza para soltar la muestra", "Retroceder para dejarla libre"])),
 ("Retos", "sport", T, retos("<p>Lleva el objeto cian al depósito de reciclaje conduciendo a mano.</p>",
   "<p>Compara el tiempo que tardas a mano con el del planificador en la misma tarea. Usa las horas del registro y repite tres veces.</p>",
   "<p>El plan incluye «alinearse» y «retroceder». Quita mentalmente cada uno de esos pasos y explica qué saldría mal.</p>" + pista("Ver la solución", "<p>Sin alinearse, el robot llegaría torcido y empujaría la muestra con una mordaza. Sin retroceder, al girar arrastraría la muestra que acaba de dejar.</p>"))),
]),
("A5", "PINZA", "5 · Trabajo en equipo", [
 ("Ficha", "objectives", T, ficha("3.º y 4.º de ESO, Bachillerato", "50 min", "Repartir tareas entre dos robots y medir si compensa.") + boton("equipo")),
 ("Paso a paso", "activity", T, f"""
<ol><li>Hay tres muestras y tres objetos. Planifica la orden que ya está escrita:{orden("Los CoCube 1 y 2 recogen todas las muestras y las llevan a la base")}</li>
<li>Antes de aprobarla, mira las rutas de cada color. ¿Quién va a por dos muestras?</li>
<li>Ejecútala y apunta en el registro la hora de «Misión cargada» y la del último «ha completado su misión».</li>
<li>Vuelve a abrir la actividad y repite con un solo robot:{orden("El CoCube 1 recoge todas las muestras y las lleva a la base")}</li></ol>
{img("equipo.png", "Mapa con las rutas de los dos robots hacia las tres muestras", "Cada robot tiene su color. El reparto da menos viajes a quien ya tiene más trabajo.", 640)}
<p><strong>¿Y si se cruzan?</strong> Cada robot mira un poco por delante. Si se va a acercar demasiado al otro, cede el paso, lo rodea o le pide que se aparte. Búscalo en el registro: aparece con el símbolo ↔️.</p>
{nota("Mide siempre con la simulación a ×1. A ×2 o ×4 los tiempos del registro no son comparables.")}"""),
 ("Retos", "sport", T, retos("<p>Rellena una tabla con el tiempo de uno y de dos robots.</p>",
   r"<p>Calcula la aceleración \(S = \dfrac{t_1}{t_2}\), donde \(t_1\) es el tiempo con un robot y \(t_2\) con dos. ¿Llega a 2? ¿Por qué?</p>" + pista("Pista", "<p>Con tres muestras y dos robots, uno hace dos viajes. Mientras tanto, el otro termina y espera.</p>"),
   "<p>Coloca tú seis muestras de forma que \\(S\\) se acerque lo más posible a 2. Después busca una colocación que lo empeore.</p>")),
 ("Comprueba", "ask", FORM, ("<p>Elige la respuesta correcta.</p>", [
   ("Un robot tarda 60 s y dos robots tardan 40 s. ¿Cuál es la aceleración?", ["0,67", "*1,5", "2"]),
   ("¿Cuántos objetos puede llevar la pinza a la vez?", ["*Uno", "Dos", "Tres"])])),
]),

("CAMARA", None, "La cámara que aprende", [
 ("Cómo aprende una máquina", "think", T, """
<p>Nadie le ha dicho a la cámara qué es una lata. Ni «es azul», ni «es un cilindro». Lo único que recibe son <strong>ejemplos con su nombre</strong>. A eso se le llama <strong>aprendizaje supervisado</strong>.</p>
<table class="cc-tabla"><thead><tr><th>Fase</th><th>Qué hace la cámara</th><th>Qué haces tú</th></tr></thead><tbody>
<tr><td><strong>1. Enseñar</strong></td><td>Mide cada imagen y guarda los números con su etiqueta.</td><td>Eliges los ejemplos y les pones nombre.</td></tr>
<tr><td><strong>2. Reconocer</strong></td><td>Mide la imagen nueva y busca los ejemplos más parecidos.</td><td>Decides qué confianza mínima exiges.</td></tr>
<tr><td><strong>3. Examinar</strong></td><td>Clasifica imágenes que no ha visto antes.</td><td>Compruebas en qué falla y vuelves a enseñar.</td></tr></tbody></table>"""),
 ("Por dentro del simulador", "technology", T, """
<p>La cámara simulada convierte cada objeto en seis números: tres de color (rojo, verde y azul) y tres de forma (redondez, alargamiento y brillo). Cada medida lleva un poco de error, como en un sensor real, y el color cambia con la luz.</p>
<p>Para reconocer algo busca los <strong>tres ejemplos más cercanos</strong> y elige la etiqueta que más se repite. Este método se llama <em>k vecinos más próximos</em>, con k = 3. Si ni el más cercano se parece lo suficiente, responde «desconocido».</p>"""),
 ("Lo que se ve por la cámara", "explore", T, f"""
<p>La cámara muestra el tapete como lo vería un robot de verdad: el relieve, los cráteres y tres edificios. Conduce el CoCube 1 y búscalos.</p>
{img("edificios.png", "Tres imágenes de la cámara: la cúpula de la Base Artemis, la torre de la antena y la marquesina del depósito de reciclaje", "Base Artemis y depósito de reciclaje: los robots entran. Antena: la rodean.", 900)}
<p>Si los dos robots llevan cámara, se ve la del seleccionado. Si no la lleva ninguno, la ventana queda esperando el montaje.</p>"""),
 ("Dos modos de mirar", "observe", T, f"""
{img("color.png", "Panel de la cámara en modo Color con un objeto rojo detectado", "En modo Color, la cámara devuelve la etiqueta de color y la caja que lo rodea.", 620)}
<table class="cc-tabla"><thead><tr><th></th><th>Modo Color</th><th>Modo Aprendizaje</th></tr></thead><tbody>
<tr><td><strong>Reconoce</strong></td><td>Una lista fija de colores</td><td>Lo que tú le enseñes</td></tr>
<tr><td><strong>Hay que entrenar</strong></td><td>No</td><td>Sí</td></tr>
<tr><td><strong>Distingue una lata de un objeto azul</strong></td><td>No</td><td>Sí</td></tr></tbody></table>
<p>Las posiciones se dan en porcentaje: (0, 0) es la esquina superior izquierda de la imagen, (100, 100) la inferior derecha y (50, 50) el centro.</p>"""),
 ("Vocabulario", "letters", REL, ("<p>Une cada palabra con su significado.</p>", [
   ("Etiqueta", "Nombre que le das a un ejemplo"), ("Ejemplo", "Imagen ya medida que guarda la cámara"), ("Confianza", "Cuánto se parece a lo aprendido"),
   ("Umbral", "Confianza mínima para aceptar una respuesta"), ("Modelo", "Todo lo que la cámara ha aprendido")])),
]),
("A6", "CAMARA", "6 · Enseña a la cámara", [
 ("Ficha", "objectives", T, ficha("ESO y Bachillerato", "50 min", "Entrenar la cámara con ejemplos propios y comprobar qué reconoce.") + boton("ensenar")),
 ("Paso a paso", "activity", T, f"""
<ol><li>El CoCube 1 lleva la cámara y su memoria está vacía. En <strong>Poner delante</strong>, elige «Lata» y pulsa <strong>Poner</strong>.</li>
<li>Mira la tabla: ID 0, «desconocido». La ve, pero no sabe qué es.</li>
<li>Escribe el nombre «Lata» y pulsa <strong>🎓 Aprender</strong>. Un toque guarda 5 ejemplos; si lo mantienes pulsado, guarda más.</li>
<li>Repite con «Botella» y «Cartón».</li>
<li>Vuelve a poner la lata. ¿Con qué confianza la reconoce?</li>
<li>Pon algo que no le hayas enseñado, como una muestra magenta. ¿Qué responde?</li></ol>
{img("ensenar.png", "Panel de la cámara tras aprender la lata, con ID1, 98 % de confianza y la caja verde", "Recién aprendida: ID 1, caja verde y un 98 % de confianza.", 620)}"""),
 ("Retos", "sport", T, retos("<p>Enseña cuatro cosas distintas y comprueba que las reconoce todas.</p>",
   "<p>Crea una clase llamada «Residuo» con ejemplos de lata, botella y cartón. ¿Reconoce los tres como la misma cosa?</p>",
   "<p>Haz trampa: enseña la botella con el nombre «Lata» y la lata con el nombre «Botella». ¿Nota la cámara el error?</p><p>¿Qué consecuencias tendría eso en un sistema que ayuda a tomar decisiones médicas o de contratación?</p>")),
 ("Comprueba", "ask", VF, ("<p>¿Verdadero o falso?</p>", [
   ("La cámara sabe lo que es una botella antes de enseñársela.", 0, "Empieza con la memoria vacía y responde «desconocido»."),
   ("Si pongo etiquetas equivocadas, la cámara las corrige.", 0, "Aprende lo que le das. Unos datos mal etiquetados producen un modelo que se equivoca con mucha seguridad."),
   ("Una misma clase puede tener ejemplos muy distintos entre sí.", 1, "Por eso funciona una clase «Residuo» con latas, botellas y cartones.")])),
]),
("A7", "CAMARA", "7 · Clasifica los residuos", [
 ("Ficha", "objectives", T, ficha("ESO", "55 min", "Combinar cámara y pinza, en un robot o en dos que colaboran, para buscar, reconocer, recoger y repartir.") + boton("clasificar")),
 ("Paso a paso", "activity", T, f"""
<p>En esta actividad la cámara ya sabe reconocer lata, botella y cartón.</p>
<ol><li>Planifica la orden que ya está escrita:{orden("El CoCube 1 clasifica con la cámara los residuos y los lleva al depósito de reciclaje")}</li>
<li>El plan tiene pocos pasos y ninguna coordenada. ¿Por qué? Porque el robot decidirá sobre la marcha, según lo que vea.</li>
<li>Apruébalo y sigue el cono de visión. Puedes acelerar a ×2.</li>
<li>Cuando vea la muestra roja, que no conoce, se quedará a distancia y te preguntará qué es. De momento, pulsa <strong>Ignorar</strong>.</li></ol>
{img("clasificar.png", "El CoCube 1 centra la lata dentro de su cono de visión", "El círculo verde rodea lo que la cámara reconoce en ese momento.", 640)}"""),
 ("En pareja: uno busca y otro recoge", "discuss", T, f"""
<p>Ahora el CoCube 1 lleva solo la cámara y el CoCube 2, solo la pinza. Ninguno puede completar la misión sin el otro.</p>
{boton("pareja", "Abrir la misión en pareja")}
<ol><li>Planifica y aprueba la orden que ya está escrita:{orden("El CoCube 1 busca con la cámara los residuos y el CoCube 2 los lleva al depósito de reciclaje")}</li>
<li>Cuando el CoCube 1 reconoce algo, no se acerca: se queda a distancia para dejar sitio y envía las coordenadas (📡).</li>
<li>El CoCube 2 va a esas coordenadas, lo coge y lo entrega. Mientras tanto, el CoCube 1 sigue buscando.</li>
<li>Localiza en el registro un mensaje 📡 y compara sus coordenadas con las de «Objetos para recoger».</li></ol>
{img("pareja.png", "El CoCube 1 vigila la lata a distancia y envía sus coordenadas al CoCube 2", "La línea de puntos es el mensaje y la mira señala las coordenadas enviadas.", 640)}
{nota("Si hay otro CoCube con la pinza montada, la misión con cámara se hace en pareja. Para que un robot trabaje solo, añade «sin ayuda» a la orden.")}"""),
 ("¿Y esto qué es?", "think_alt", T, f"""
<p>En la Luna aparecerán cosas que nadie le ha enseñado al robot. En esta escena la cámara solo conoce la lata.</p>
{boton("desconocido", "Abrir la misión con cosas desconocidas")}
<ol><li>Planifica y aprueba:{orden("El CoCube 1 busca con la cámara objetos desconocidos y el CoCube 2 los lleva a la base")}</li>
<li>Cuando el CoCube 1 ve algo que no conoce, se queda a una distancia segura, toma 12 ejemplos y te pregunta.</li>
<li>Escribe qué es, elige qué hacer y pulsa <strong>🎓 Aprender</strong>. El CoCube 2 recibe las coordenadas y va a por ello.</li>
<li>Cuando termine, mira la memoria de la cámara: ahora conoce más cosas que al empezar.</li></ol>
{img("desconocido.png", "Pregunta del simulador: el CoCube 1 ve algo que no conoce, con su imagen, una casilla para el nombre y la opción de que el CoCube 2 lo recoja", "El robot aporta los ejemplos y tú, la etiqueta.", 560)}
{nota("<strong>Aprendizaje con ayuda humana.</strong> El robot sabe que no sabe y pregunta. Es más seguro que adivinar, y así se etiquetan muchos datos en sistemas de IA reales.")}
<p>También reconoce al otro CoCube y le deja sitio. Si conduces a mano un robot con cámara y sin pinza, se para a 72 unidades de lo que ve.</p>"""),
 ("Qué hace el robot", "roadmap", T, """
<ol><li><strong>Gira</strong> despacio buscando algo. Si no lo conoce, <strong>pregunta</strong>.</li>
<li><strong>Centra</strong> el objeto: si aparece a la derecha de la imagen (x mayor que 50), gira a la derecha; si está a la izquierda, al revés. Cuanto más lejos del centro, más rápido corrige.</li>
<li><strong>Vota</strong>: toma 12 lecturas y se fía de la mayoría.</li>
<li><strong>Calcula</strong> dónde está el objeto, lo coge y lo entrega.</li>
<li>Si no ve nada más, va a otro <strong>punto de observación</strong> y repite.</li></ol>
<p>Corregir el rumbo midiendo el error y actuando en sentido contrario se llama <strong>realimentación negativa</strong>. Es la misma idea que mantiene la temperatura de un horno o la velocidad de un coche con control de crucero.</p>"""),
 ("Retos", "sport", T, retos("<p>Pulsa «Quitar todos» y «Generar 3 residuos» varias veces. ¿Los encuentra siempre?</p>",
   f"<p>Enseña también las muestras y da una orden con dos destinos:</p>{orden('El CoCube 1 clasifica con la cámara: los residuos al reciclaje y las muestras a la base')}",
   "<p>Mide con el registro cuánto tarda un robot solo y cuánto tarda la pareja con los mismos residuos.</p><p>Después escribe en pseudocódigo el comportamiento del robot, con un bucle para buscar y una condición para decidir.</p>" + pista("Ver una solución", "<pre>repetir para cada punto de observación:\n    ir al punto\n    mientras no haya dado una vuelta completa:\n        girar despacio\n        si reconozco un objeto buscado:\n            centrarlo en la imagen (x = 50)\n            tomar 12 lecturas\n            si la mayoría coincide:\n                calcular su posición\n                cogerlo y llevarlo a su destino\n                volver a mirar</pre>"))),
 ("Comprueba", "ask", FORM, ("<p>Elige la respuesta correcta.</p>", [
   ("La lata aparece en x = 80. ¿Qué debe hacer el robot para centrarla?", ["Girar a la izquierda", "*Girar a la derecha", "Avanzar recto"]),
   ("¿Por qué toma 12 lecturas en lugar de una?", ["Para tardar más", "*Porque una sola medida puede fallar por el ruido", "Porque la pinza lo necesita"]),
   ("¿Qué pasa con una muestra roja si nadie se la ha enseñado?", ["La recoge por si acaso", "*Se queda a distancia y pregunta qué es", "Le pone el nombre de lo más parecido"])])),
]),
("A8", "CAMARA", "8 · ¿Y si cambia la luz?", [
 ("Ficha", "objectives", T, ficha("3.º y 4.º de ESO, Bachillerato", "50 min", "Descubrir por qué falla un modelo entrenado con datos poco variados y arreglarlo.") + boton("luz")),
 ("Paso a paso", "experiment", T, f"""
<p>La cámara ha aprendido seis cosas, todas a pleno sol. Tiene delante una muestra roja.</p>
<ol><li>Con «Pleno sol», pulsa <strong>📊 Examinar</strong> y apunta la exactitud.</li>
<li>Cambia la luz a «Penumbra» y examina otra vez. Repite con «Sombra de un cráter».</li>
<li>¿Qué ha cambiado? La muestra es la misma. Los números que mide la cámara, no.</li></ol>
{img("sombra.png", "Panel de la cámara en sombra: la muestra roja aparece como desconocido con 29 % de confianza", "En la sombra, la muestra roja pasa a ser «desconocido».", 560)}"""),
 ("Arréglalo", "activity", T, """
<ol><li>Con la luz en «Sombra», escribe «Muestra roja» y mantén pulsado <strong>Aprender</strong>. Añade así ejemplos a la clase que ya existe.</li>
<li>Haz lo mismo con las otras cinco cosas, usando «Poner delante». También puedes pulsar <strong>⚡ Aprender todo</strong>.</li>
<li>Repite en penumbra y vuelve a examinar con las tres luces.</li></ol>
<table class="cc-tabla"><thead><tr><th>Entrenada con…</th><th>Pleno sol</th><th>Penumbra</th><th>Sombra</th></tr></thead><tbody><tr><td>Solo sol</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr><tr><td>Sol, penumbra y sombra</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr></tbody></table>""" + nota("<strong>Sesgo en los datos.</strong> El modelo no era malo: solo había visto un tipo de situación. Pasa lo mismo con un reconocimiento facial entrenado con caras de un único grupo de personas: funciona peor con todas las demás.")),
 ("Retos", "sport", T, retos("<p>Copia la tabla en tu cuaderno y complétala.</p>",
   "<p>En lugar de enseñar más, baja el umbral de confianza al 30 %. ¿Acierta más en penumbra? ¿Aparecen confusiones entre clases?</p>",
   "<p>¿Cuántos ejemplos por clase hacen falta en sombra para superar el 90 %? Borra la memoria y pruébalo con 5, 10 y 20 (cada toque añade 5). Representa el resultado en una gráfica.</p>")),
 ("Comprueba", "ask", VF, ("<p>¿Verdadero o falso?</p>", [
   ("Con 40 ejemplos a pleno sol, la cámara reconocerá bien en la sombra.", 0, "Más ejemplos iguales no aportan información nueva. Hace falta variedad, no solo cantidad."),
   ("Bajar el umbral siempre mejora el resultado.", 0, "Reduce los «desconocido», pero aumenta el riesgo de confundir unas cosas con otras."),
   ("Enseñar con varias luces hace el modelo más robusto.", 1, "Los ejemplos se parecen a lo que encontrará después.")])),
]),
("A9", "CAMARA", "9 · Examina tu modelo", [
 ("Ficha", "objectives", T, ficha("Bachillerato (y 4.º de ESO como ampliación)", "55 min", "Leer una matriz de confusión y calcular exactitud, precisión y exhaustividad.") + boton("matriz")),
 ("La matriz de confusión", "math", T, fr"""
<p>«Acierta casi siempre» no es una medida. El botón <strong>📊 Examinar</strong> presenta 20 imágenes nuevas de cada cosa y cuenta las respuestas: cada <strong>fila</strong> es lo que hay de verdad y cada <strong>columna</strong>, lo que dice la cámara.</p>
{img("matriz.png", "Matriz de confusión de seis clases en penumbra con 78 aciertos de 120", "Un examen en penumbra. La diagonal verde son los aciertos. El tuyo dará números distintos, porque las imágenes se generan al azar.", 900)}
<ul><li><strong>Exactitud</strong>: aciertos entre el total. \[\frac{{78}}{{120}}=65\,\%\]</li>
<li><strong>Exhaustividad</strong> (<em>recall</em>) de una clase: de todas las que había, cuántas encontró. Se calcula por filas. Muestra cian: \[\frac{{6}}{{20}}=30\,\%\]</li>
<li><strong>Precisión</strong> de una clase: de las veces que dijo ese nombre, cuántas acertó. Se calcula por columnas. Muestra cian: \[\frac{{6}}{{6}}=100\,\%\]</li></ul>
{nota("La cámara encontró pocas muestras cian, pero cuando dijo «cian» nunca se equivocó. Un solo número no lo cuenta todo.")}"""),
 ("Paso a paso", "calculate", T, """
<ol><li>Examina el modelo en penumbra con el umbral al 60 % y copia tu matriz.</li><li>Calcula la exactitud, y la precisión y la exhaustividad de dos clases.</li><li>Repite con el umbral al 30 % y al 80 %.</li><li>Describe qué le ocurre a la precisión y qué a la exhaustividad cuando subes el umbral.</li></ol>"""),
 ("Retos", "sport", T, retos("<p>¿Qué clase de la matriz del ejemplo tiene mayor exhaustividad? ¿Y cuál menor?</p>" + pista("Ver la solución", "<p>Botella y cartón, con 20 de 20. La menor es la muestra cian, con 6 de 20.</p>"),
   r"<p>Calcula el valor F1 de la muestra cian del ejemplo: \(F_1=2\cdot\dfrac{P\cdot R}{P+R}\).</p>" + pista("Ver la solución", r"<p>\(F_1=2\cdot\dfrac{1\cdot 0{,}3}{1+0{,}3}\approx 0{,}46\).</p>"),
   "<p>Un robot separa residuos peligrosos. ¿Preferirías alta precisión o alta exhaustividad en la clase «peligroso»? Justifícalo con el coste de cada tipo de error.</p>" + pista("Pista", "<p>Compara qué ocurre si se escapa un residuo peligroso con qué ocurre si se aparta uno inofensivo.</p>"))),
 ("Comprueba", "ask", FORM, ("<p>Usa la matriz del ejemplo.</p>", [
   ("¿Cuál es la exhaustividad de la clase «Lata»?", ["13/20 = 65 %", "*7/20 = 35 %", "7/7 = 100 %"]),
   ("Una columna suma 25 y su casilla de la diagonal vale 20. ¿Qué precisión tiene esa clase?", ["*80 %", "100 %", "20 %"]),
   ("Al subir el umbral de confianza, lo normal es que…", ["aumenten los aciertos", "*haya más respuestas «desconocido»", "la matriz no cambie"])])),
]),
("A10", "CAMARA", "10 · De la imagen al mapa", [
 ("Ficha", "objectives", T, ficha("Bachillerato", "55 min", "Usar semejanza y trigonometría para situar en el mapa lo que se ve en la imagen.") + boton("geometria")),
 ("El problema", "think_alt", T, f"""
<p>La cámara da porcentajes de la imagen y la pinza necesita coordenadas del tapete. ¿Cómo se pasa de unos a otras?</p>
{img("geometria.png", "Cámara con tres objetos reconocidos y la tabla con sus valores de x, y, ancho y alto", "Lo que da la cámara: centro (x, y), ancho y alto de cada caja, en porcentaje. Las lecturas oscilan un poco: usa las de cada enunciado.", 560)}
{img("geometria-mapa.png", "Mapa con el CoCube 1 mirando a la derecha y tres objetos en su cono de visión", "Dónde están de verdad. El robot está en (170, 250) y mira a 0°.", 640)}"""),
 ("Las dos fórmulas", "math", T, fr"""
<p><strong>1. Distancia.</strong> En una cámara que mira al horizonte, el suelo lejano se ve alto y el cercano, bajo. Se usa el <strong>borde inferior</strong> de la caja, que es donde el objeto toca el suelo:</p>
\[y_b = y + \frac{{alto}}{{2}} \qquad d=\frac{{1430}}{{y_b-30}}\]
<p>El 30 es la altura del horizonte en la imagen y el 1430 depende de la altura de la cámara. Los dos valen solo para la cámara de este simulador.</p>
<p><strong>2. Desvío lateral.</strong> La cámara abarca 64°, 32° a cada lado:</p>
\[l=\frac{{x-50}}{{50}}\cdot \tan 32^\circ\cdot d\]
<p><strong>Al mapa.</strong> La cámara va 12 unidades por delante del centro del robot. Si el robot mira a 0°:</p>
\[X = X_{{robot}}+12+d \qquad Y = Y_{{robot}}+l\]"""),
 ("Ejemplo resuelto: el objeto rojo", "calculate", T, r"""
<p>La cámara dice x = 50, y = 45, alto = 18.</p>
<ol><li>\(y_b = 45+9 = 54\)</li><li>\(d = 1430/(54-30) \approx 60\)</li><li>\(l = 0\), porque está centrado</li><li>\(X = 170+12+60 = 242\), \(Y = 250\)</li></ol>
<p>Compruébalo en «Objetos para recoger»: está en (242, 250).</p>"""),
 ("Retos", "sport", T, retos(r"<p>Calcula la posición de la lata con x = 78, y = 41 y alto = 13.</p>" + pista("Ver la solución", r"<p>\(y_b=47{,}5\); \(d\approx 82\); \(l\approx 0{,}56\cdot 0{,}625\cdot 82\approx 29\). Resultado: (264, 279). La posición real es (262, 278).</p>"),
   r"<p>Haz lo mismo con la botella: x = 28, y = 38, alto = 10.</p>" + pista("Ver la solución", r"<p>\(y_b=43\); \(d=110\); \(l\approx -0{,}44\cdot 0{,}625\cdot 110\approx -30\). Resultado: (292, 220), que coincide con la posición real.</p>"),
   r"<p>Escribe las fórmulas para un robot que mira a un ángulo \(\alpha\) cualquiera.</p><p>Después estudia el error: si \(y_b\) se mide con un error de 1, ¿cuánto cambia \(d\) a 60 y a 130 unidades?</p>" + pista("Ver la solución", r"<p>\(X = X_r+(12+d)\cos\alpha - l\sin\alpha\) y \(Y = Y_r+(12+d)\sin\alpha + l\cos\alpha\).</p><p>Derivando, \(|\Delta d|\approx \dfrac{d^2}{1430}\,|\Delta y_b|\): unas 2,5 unidades a 60 y casi 12 a 130. El error crece con el cuadrado de la distancia.</p>"))),
]),
("REAL", "CAMARA", "Del simulador al robot real", [
 ("El módulo de visión", "technology", T, """
<p>El CoCube admite un <strong>módulo de visión con IA Sengo1 o Sengo2</strong>, que se acopla al frente, y una pinza externa. Se programan con bloques en MicroBlocks, con la biblioteca «CoCube Sengo1» o «CoCube Sengo2».</p>
<p>En la actividad oficial <a href="https://cocube-learn.pages.dev/es/activities/cocube_advanced_03_ballsort-es/" target="_blank" rel="noopener">Clasificación de bolas</a> el robot busca bolas de color, las centra en la imagen, se acerca y las coge.</p>"""),
 ("Qué se parece y qué no", "agreement", T, """
<table class="cc-tabla"><thead><tr><th></th><th>Simulador</th><th>Robot real</th></tr></thead><tbody>
<tr><td><strong>Posición en la imagen</strong></td><td>De 0 a 100, con (50, 50) en el centro</td><td>Igual en la detección de color</td></tr>
<tr><td><strong>Colores con etiqueta</strong></td><td>Rojo, verde y azul</td><td>Negro, blanco, rojo, verde, azul y amarillo. Magenta y cian no tienen etiqueta propia</td></tr>
<tr><td><strong>Enseñar un objeto</strong></td><td>Botón «Aprender»</td><td>En Sengo2, mantener pulsado el botón de función 5 segundos y soltar</td></tr>
<tr><td><strong>Borrar</strong></td><td>✕ o «Borrar memoria»</td><td>En Sengo2, mantenerlo 10 segundos: borra lo último aprendido</td></tr>
<tr><td><strong>Cuántos objetos</strong></td><td>15</td><td>Hasta 15 en Sengo2</td></tr>
<tr><td><strong>Modo aprendizaje</strong></td><td>Da la etiqueta <em>y</em> la posición</td><td>Da solo la etiqueta. La posición se obtiene con la detección de color</td></tr>
<tr><td><strong>Ángulo del robot</strong></td><td>0° a la derecha; crece en sentido horario</td><td>0° hacia el eje Y positivo; crece en sentido antihorario</td></tr></tbody></table>""" + nota("<strong>Consejo.</strong> Con el robot real usa objetos rojos, verdes, azules o amarillos, y enseña siempre con la misma luz que habrá durante la prueba. O mejor, con varias.")),
 ("Fuentes", "book", T, """
<ul><li><a href="https://cocube-learn.pages.dev/es/activities/cocube_advanced_03_ballsort-es/" target="_blank" rel="noopener">CoCube LEARN · Clasificación de bolas</a></li>
<li><a href="https://docs.keyestudio.com/projects/KT0351/en/latest/docs/Introduction.html" target="_blank" rel="noopener">Keyestudio · Módulo Sengo2</a> (en inglés)</li>
<li><a href="https://tosee.readthedocs.io/en/latest/Sentry2/Vision/index.html" target="_blank" rel="noopener">Tosee · Algoritmos de visión de Sentry2</a> (en inglés): sensor de la misma familia, de donde se toman las etiquetas de color y el funcionamiento del modo de aprendizaje</li></ul>
<p>Los detalles pueden cambiar con la versión del módulo. Compruébalos en la documentación del tuyo.</p>"""),
]),

("RETO", None, "Reto final: Artemis limpia", [
 ("La misión", "case", T, f"""
<p class="cc-lead">Seis cosas han quedado repartidas por el tapete. Los residuos tienen que ir al depósito de reciclaje y las muestras, a la Base Artemis. El robot no sabe dónde están ni qué son.</p>
{img("reto.png", "Mapa del reto final con tres residuos y tres muestras repartidos", "El punto de partida: sin módulos montados y con la memoria de la cámara vacía.", 640)}
{boton("reto", "Abrir el reto en el simulador")}"""),
 ("Qué tienes que entregar", "objectives", T, """
<ol><li><strong>Preparación</strong>: qué módulos has montado y qué le has enseñado a la cámara, con cuántos ejemplos y con qué luz.</li>
<li><strong>Prueba del modelo</strong>: captura del examen antes de salir.</li>
<li><strong>Orden</strong>: el texto exacto que has dado al robot.</li>
<li><strong>Resultado</strong>: el archivo del registro (botón «Guardar») y una captura del mapa final.</li>
<li><strong>Análisis</strong>: qué falló, qué cambiaste y qué harías con un robot real.</li></ol>
<p><strong>Regla:</strong> no vale escribir coordenadas en la orden.</p>""" + pista("Pista 1", "<p>Sin cámara no busca y sin pinza no recoge.</p>") + pista("Pista 2", "<p>En una sola orden puedes nombrar dos grupos con dos destinos. Repasa los retos de la actividad 7.</p>")),
 ("Si te sobra tiempo", "sport", T, retos("<p>Complétalo a pleno sol.</p>", "<p>Complétalo en penumbra.</p>", "<p>Complétalo en la sombra de un cráter y explica con una matriz de confusión cómo has preparado el modelo.</p>")),
 ("Rúbrica", "competencies", T, """
<table class="cc-tabla"><thead><tr><th>Criterio</th><th>Inicial (1)</th><th>En proceso (2)</th><th>Conseguido (3)</th><th>Excelente (4)</th></tr></thead><tbody>
<tr><td><strong>Preparación</strong></td><td>Falta un módulo o hay clases sin enseñar</td><td>Enseña todo con pocos ejemplos</td><td>Enseña todo con ejemplos suficientes</td><td>Además, varía la luz y justifica por qué</td></tr>
<tr><td><strong>Misión</strong></td><td>Entrega 0 a 2 cosas</td><td>Entrega 3 o 4</td><td>Entrega 5 o 6</td><td>Entrega las 6 en penumbra o sombra</td></tr>
<tr><td><strong>Prueba del modelo</strong></td><td>No la hace</td><td>Da la exactitud</td><td>Interpreta la matriz</td><td>La usa para mejorar el modelo</td></tr>
<tr><td><strong>Análisis</strong></td><td>Describe lo que pasó</td><td>Identifica un fallo</td><td>Explica la causa y la solución</td><td>Lo relaciona con sistemas de IA reales</td></tr></tbody></table>"""),
]),
("EVAL", None, "Autoevaluación", [
 ("¿Cuánto has aprendido?", "ask", FORM, ("<p>Diez preguntas sobre todo el tutorial. Puedes repetirlo.</p>", [
   ("¿Dónde está el punto (0, 0) del tapete?", ["*Arriba a la izquierda", "Abajo a la izquierda", "En el centro"]),
   ("Una persona revisa el plan antes de ejecutarlo. ¿Para qué sirve ese paso?", ["Para que el robot vaya más rápido", "*Para detectar errores antes de que ocurran", "Para ahorrar batería"]),
   ("La pinza se cierra y no hay nada delante. ¿Qué hace el robot real?", ["Avisa con un sensor", "*No se da cuenta", "Se detiene"]),
   ("¿Qué recibe la cámara cuando la enseñas?", ["Una definición del objeto", "*Ejemplos con su etiqueta", "Un programa nuevo"]),
   ("La cámara responde «desconocido». ¿Qué significa?", ["Que está rota", "Que no hay ningún objeto", "*Que nada de lo aprendido se parece lo suficiente"]),
   ("Un modelo acierta al sol y falla en la sombra. ¿Cuál es la mejor solución?", ["*Añadir ejemplos en sombra", "Añadir más ejemplos al sol", "Bajar mucho el umbral"]),
   ("El objeto aparece en x = 20. ¿Hacia dónde gira el robot para centrarlo?", ["*A la izquierda", "A la derecha", "No gira"]),
   ("En una matriz de confusión, ¿dónde están los aciertos?", ["En la última columna", "*En la diagonal", "En la primera fila"]),
   ("Un examen da 90 aciertos de 120. ¿Cuál es la exactitud?", ["90 %", "*75 %", "30 %"]),
   ("¿Quién es responsable de las etiquetas con las que aprende un modelo?", ["El propio modelo", "*Las personas que preparan los datos", "Nadie"])])),
]),
("PROFE", None, "Para el profesorado", [
 ("Preparar la sesión", "guide", T, """
<ul><li><strong>Equipos</strong>: uno por pareja, con Chrome o Edge. El dictado por voz necesita permiso para el micrófono y conexión.</li>
<li><strong>Proyector</strong>: a 1920 × 1080 caben a la vez el mapa, el registro, la planificación y la cámara.</li>
<li><strong>Privacidad</strong>: no hay registro ni cuentas. Lo que aprende la cámara se guarda solo en ese navegador; en equipos compartidos, usad «Borrar memoria» al terminar.</li>
<li><strong>Compartir modelos</strong>: con «Guardar modelo» y «Cargar modelo» puedes repartir un modelo con trampa para que lo diagnostiquen.</li></ul>"""),
 ("Temporalización orientativa", "chrono", T, """
<table class="cc-tabla"><thead><tr><th>Sesión</th><th>1.º y 2.º ESO</th><th>3.º y 4.º ESO</th><th>Bachillerato</th></tr></thead><tbody>
<tr><td>1</td><td>La pantalla y act. 1</td><td>La pantalla y act. 2</td><td>La pantalla y act. 3</td></tr><tr><td>2</td><td>Act. 2</td><td>Act. 3</td><td>Act. 5</td></tr><tr><td>3</td><td>Act. 3 y 4</td><td>Act. 5</td><td>Act. 6</td></tr>
<tr><td>4</td><td>Act. 6</td><td>Act. 6 y 7</td><td>Act. 8</td></tr><tr><td>5</td><td>Act. 7 y autoevaluación</td><td>Act. 8</td><td>Act. 9</td></tr><tr><td>6</td><td>–</td><td>Reto final</td><td>Act. 10</td></tr><tr><td>7</td><td>–</td><td>–</td><td>Reto final</td></tr></tbody></table>"""),
 ("Relación con el currículo", "book", T, """
<p>Orientación general para programar. Los criterios de evaluación concretos dependen de cada comunidad autónoma.</p>
<table class="cc-tabla"><thead><tr><th>Materia</th><th>Contenidos que se trabajan</th></tr></thead><tbody>
<tr><td>Tecnología y Digitalización</td><td>Pensamiento computacional, robótica, sensores y actuadores</td></tr>
<tr><td>Tecnología (4.º de ESO)</td><td>Control, automatización e introducción a la IA</td></tr>
<tr><td>Digitalización</td><td>Uso crítico y ético de la tecnología, sesgos</td></tr>
<tr><td>Matemáticas</td><td>Plano cartesiano, funciones, proporcionalidad, trigonometría, estadística</td></tr>
<tr><td>Tecnología e Ingeniería (Bachillerato)</td><td>Sistemas automáticos, realimentación, inteligencia artificial</td></tr></tbody></table>"""),
 ("Claves de respuesta y debate", "think", T, """
<ul><li><strong>Act. 3, paso 2</strong>: si todos fuesen al mismo punto, se estorbarían. El planificador los reparte en corro.</li>
<li><strong>Act. 5</strong>: con tres muestras y dos robots, la aceleración queda por debajo de 2, porque el reparto no es exacto.</li>
<li><strong>Act. 6, experto</strong>: la cámara no puede notar el error. Buen momento para hablar de calidad de los datos.</li>
<li><strong>Act. 8</strong>: entrenada solo al sol, ronda el 100 % al sol, baja mucho en penumbra (en torno al 40 % con el umbral al 60 %) y casi no reconoce nada en sombra. Con ejemplos de las tres luces vuelve a rondar el 100 % en todas. Los valores varían en cada examen.</li>
<li><strong>Act. 9, experto</strong>: con residuos peligrosos suele convenir más exhaustividad, aunque se aparten algunos inofensivos.</li></ul>"""),
 ("Cráteres y choques", "alert", T, """
<ul><li>Todos los cráteres, también los grises pequeños, están prohibidos para las órdenes, los clics y los trayectos dibujados. Solo se entra conduciendo a mano.</li>
<li>Los robots del simulador mantienen siempre una distancia mínima, también en control manual.</li>
<li><strong>Con robots reales</strong>, las rutas también rodean los cráteres, pero ceder el paso solo funciona en el simulador: vigilad los cruces y tened la PARADA a mano.</li></ul>"""),
 ("Lo que el simulador simplifica", "alert", T, """
<p>Conviene decirlo en clase: cada robot conoce al instante la posición del otro, las ruedas no patinan, las sombras no confunden a la cámara, unos objetos no tapan a otros, y su «imagen» se resume en seis números. Un clasificador real trabaja con muchas más características.</p>"""),
]),
("MAS", None, "Para saber más", [
 ("Problemas frecuentes", "stop", T, """
<table class="cc-tabla"><thead><tr><th>Qué pasa</th><th>Qué hacer</th></tr></thead><tbody>
<tr><td>El teclado no mueve el robot</td><td>Haz clic fuera de la caja de texto: mientras escribes, las teclas no conducen.</td></tr>
<tr><td>«El CoCube 2 no lleva cámara»</td><td>Móntala en «Módulos montados» y repite la orden.</td></tr>
<tr><td>«La cámara no ha aprendido eso»</td><td>El nombre de la orden tiene que ser el que usaste al enseñar.</td></tr>
<tr><td>El robot pregunta demasiado</td><td>Enseña más objetos o desmarca «Preguntar por lo que no conozca».</td></tr>
<tr><td>No avanza hacia un objeto</td><td>Con cámara y sin pinza guarda 72 unidades. Desmarca «Guardar distancia» para acercarte más.</td></tr>
<tr><td>Todo sale «desconocido»</td><td>Comprueba la luz y el umbral, o enseña más ejemplos.</td></tr>
<tr><td>El micrófono no funciona</td><td>Usa Chrome o Edge y acepta el permiso.</td></tr>
<tr><td>No sé qué he tocado</td><td>Pulsa <strong>INICIO</strong> o vuelve a abrir la actividad desde el tutorial.</td></tr></tbody></table>"""),
 ("Glosario", "letters", T, """
<dl class="cc-dl"><dt>Aprendizaje supervisado</dt><dd>Aprender a partir de ejemplos que ya llevan su respuesta.</dd><dt>Clase</dt><dd>Grupo de ejemplos con la misma etiqueta.</dd><dt>Confianza</dt><dd>Medida de lo que se parece una imagen a lo aprendido, de 0 a 100 %.</dd>
<dt>Exhaustividad</dt><dd>De todos los casos reales de una clase, parte que se detecta.</dd><dt>k vecinos más próximos</dt><dd>Método que clasifica según los k ejemplos más parecidos.</dd><dt>Micropuntos</dt><dd>Dibujo casi invisible del tapete que indica la posición al robot.</dd>
<dt>Precisión</dt><dd>De las veces que se da una etiqueta, parte en que es correcta.</dd><dt>Realimentación negativa</dt><dd>Corregir midiendo el error y actuando en sentido contrario.</dd><dt>Servo</dt><dd>Motor que se coloca en un ángulo concreto.</dd><dt>Sesgo</dt><dd>Error sistemático que aparece cuando los datos no representan todos los casos.</dd></dl>"""),
 ("Enlaces", "share", T, f"""
<ul><li><a href="{SIM}" target="_blank" rel="noopener">Simulador del robot CoCube</a> y su <a href="https://github.com/leobotmanuel/SimuladorRobotCoCube" target="_blank" rel="noopener">código en GitHub</a></li>
<li><a href="https://pablomoraga.github.io/Descifrando-CoCube/" target="_blank" rel="noopener">Descifrando CoCube</a>, de Pablo Moraga: actividades, retos y tapetes con el robot real</li>
<li><a href="https://cocube-learn.pages.dev/es/index" target="_blank" rel="noopener">CoCube LEARN</a>: documentación oficial</li><li><a href="https://microblocks.fun/run/microblocks.html" target="_blank" rel="noopener">MicroBlocks</a>: programar el robot con bloques en el navegador</li></ul>"""),
 ("Créditos y licencia", "info", T, """
<p>Simulador y tutorial: Manuel Hidalgo · Club Robótica Granada.</p><p>Simulador y contenidos del tutorial con licencia <a href="https://creativecommons.org/licenses/by-nc-nd/4.0/deed.es" target="_blank" rel="noopener">Creative Commons Atribución-NoComercial-SinDerivadas 4.0</a>: puedes usarlos y compartirlos citando al autor, sin venderlos y sin publicar versiones modificadas. Para otros usos, contacta con el autor. Tutorial creado con <a href="https://exelearning.net/" target="_blank" rel="noopener">eXeLearning</a>.</p>
<p>Material independiente, sin relación con los fabricantes de CoCube ni con MicroBlocks.</p>"""),
]),
]
