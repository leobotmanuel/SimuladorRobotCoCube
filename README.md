# Club Robótica Granada · Centro de Control Lunar
Control remoto del robot CoCube realizando misiones en la superficie Lunar.

La Interfaz web del "Centro de Control Lunar" controla manualmente y planifica con **IA** local órdenes habladas o escritas en misiones del robot CoCube en la superficie lunar.

[ACCESO AL CENTRO DE CONTROL LUNAR](https://leobotmanuel.github.io/SimuladorRobotCoCube/)

## Uso de la interfaz de control

* **Mapa:** selecciona un CoCube y **toca o haz clic** en el mapa para enviarlo a ese punto.
* **Dibujar el trayecto:** con un CoCube seleccionado, **arrastra el dedo** (móvil o tableta) o **el ratón**
  (ordenador) sobre el mapa. Al soltar realiza el trayecto hasta que el robot llega al final.
* **Dibujar pinzas:** debajo del mapa, **«Dibujar pinzas»** tiene una casilla por cada CoCube: se marca solo
  en los que llevan la pinza montada y se ven sus mordazas, abiertas o cerradas según el estado de la pinza.
* **Objetos para recoger:** la web empieza **sin objetos**. **«🎲 Generar 3 objetos y 3 muestras»** coloca al azar
  3 **objetos cuadrados** y 3 **muestras redondas**, en rojo, magenta y cian, en zonas libres.
* También se añade manualmente (tipo, color, nombre opcional, X e Y, o «Colocar en el mapa» y tocar el sitio).
* **«Quitar todos»** los retira. **No se guardan** al cerrar la web.
* En las órdenes se nombran por tipo y color: «la muestra roja»*, *«el objeto cian»* (o «el cubo cian»), *«todas las muestras»*, *«todos los objetos»*.
* **Dibujar objetos y muestras:** junto a «Dibujar pinzas», seleccionando las casillas **Objetos** y **Muestras** se muestran o se
  ocultan en el mapa.
* **Órdenes con coordenadas:** el intérprete entiende *«(250, 200)»*, *«x 250 y 200»* o *«coordenadas 250, 200»*,
  varias seguidas y mezcladas con lugares: *«El CoCube 2 va a (150, 120), luego a (350, 120) y vuelve a la base»*,
  *«El CoCube 2 recoge el objeto magenta y lo deja en (450, 360)»*. Si una coordenada cae fuera del tapete, lo avisa.
  Los ejemplos de **Planificación de la misión (IA)** están agrupados en Lugares, Coordenadas y Recoger muestras
  y objetos (para estos últimos, pulsa antes «Generar»).
* **Voz:** el reconocedor de voz de la web no reconoce la palabra «CoCube» y escribe «GoKuv», «Ko kuB», «co cube», «kokub», «cocú»…
  La web lo corrige a «CoCube», cambia «robot» por «CoCube», pasa los números dichos a cifras («CoCube dos» →
  «CoCube 2», «CoCube uno y dos» → «CoCube 1 y 2») y elige, de las alternativas que da el navegador, la que mejor
  encaja con una orden.
* **Registro de la misión:** el botón **Borrar** vacía la ventana de mensajes.
* **⌂ INICIO** (arriba, junto a PARADA): para todo, quita objetos y muestras, borra trayectorias y el plan pendiente,
  desmarca las pinzas dibujadas y deja los CoCube en la Base Artemis.
* **¿Ha cogido el objeto?** La pinza del CoCube **no tiene sensor**, así que la web lo **estima por posición**:
  al cerrarse la pinza, si hay un objeto a menos de 11 unidades del centro de la pinza (16 unidades por delante del
  robot), lo da por cogido, lo dibuja en la pinza y en el **registro de misión** muestra «lleva …»; si no, avisa de que se ha cerrado
  sin nada delante. Al abrirla, el objeto queda donde esté. 
* **Conducción manual:** cruceta en pantalla o teclas **W A S D**. **ESPACIO** = parada general.
* **Trayectorias:** la casilla **«Marcar trayectoria»** del panel de la flota muestra u oculta el rastro
  de cada CoCube en el mapa (el navegador recuerda la elección). **«Borrar trayectorias»** limpia el mapa.
* **Pinza servo:** botones **Abrir** / **Cerrar** (teclas **Q** / **E**) y control de **Ángulo** (0–70°)
  para el robot seleccionado. La IA y el intérprete local también usan la pinza en las misiones
  («el CoCube 2 recoge hielo y lo lleva a la base»: abre, va al hielo, cierra, va a la base, abre).
* **IA:** escribe o dicta (🎤) una orden, por ejemplo: *«El CoCube 1 explora el cráter Shackleton y vuelve a la base»*.
  La IA **propone** un plan, se muestra paso a paso y el operador lo **aprueba** antes de ejecutarlo
  (buen momento para hablar de supervisión humana de la IA).
* **Sin Internet:** el intérprete local entiende órdenes sencillas (números de robot, «todos», lugares,
  coordenadas, objetos, «explora», «patrulla», «recoge… y lo lleva a…», «vuelve», «avanza 2 segundos»,
  «gira a la derecha», «abre la pinza»…) y planifica con **lógica de misión real**:
 
  ## Desarrollo del proyecto
  El simulador web de la **Interfaz de Control** da una idea del control remoto al robot CoCube a través de un punto de acceso WIFI de la placa ESP32 STEAMakers S3.

  La siguiente animación muestra el control remoto, [pulsa el link de la animación](https://github.com/leobotmanuel/SimuladorRobotCoCube/blob/main/img/controlRemotoESP32Cocube.gif). Las órdenes dadas en el **Panel del Centro de Control Lunar** hace que el robot CoCube se mueva, como muestra el video que se ve en la pequeña ventana inferior derecha.

  La arquitectura del proyecto:


```
 ┌──────────────┐  WebSocket  ┌────────────────────────┐   UDP (WiFi)   ┌──────────┐
 │  Navegador   │◄───────────►│  ESP32 STEAMakers S3   │◄──────────────►│ CoCube 1 │
 │ (centro de   │             │  · servidor web        │  T,id,x,y,yaw  │ CoCube 2 │
 │  control)    │             │  · gestor de flota     │ F/B/L/R/S/G/P  │ CoCube … │
 │  🎤 voz      │             │  · misiones paso a paso│                └──────────┘
 └──────────────┘             │  · IA (API de Claude)  │──► Internet (opcional)
                              │  · cámara (opcional)   │
                              └────────────────────────┘
```

## 
  
  
