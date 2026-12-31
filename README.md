# 🌙 Centro de Control Lunar para robots CoCube

**Club Robótica Granada** · Panel web para dirigir robots CoCube en misiones sobre un tapete que representa el polo sur de la Luna.

**[▶ Abrir el simulador](https://leobotmanuel.github.io/SimuladorRobotCoCube/)** · **[📘 Tutorial para ESO y Bachillerato](https://leobotmanuel.github.io/SimuladorRobotCoCube/tutorial/)**

![Panel del Centro de Control Lunar, con el mapa, la flota, la planificación y la cámara](img/panel.png)

## La idea: un panel de control real

El objetivo del proyecto es que esta web sea el **panel de control de los robots CoCube de verdad**. El simulador es el primer paso: permite
diseñar las misiones, probarlas y aprender sin necesidad de tener los robots delante. Después, desde la misma pantalla, se dirigen los robots
sobre el tapete.

```
 ┌──────────────┐  WebSocket  ┌────────────────────────┐   UDP (WiFi)   ┌──────────┐
 │  Navegador   │◄───────────►│  ESP32 STEAMakers S3   │◄──────────────►│ CoCube 1 │
 │  (panel de   │             │  · servidor web        │   posición y   │ CoCube 2 │
 │   control)   │             │  · gestor de flota     │    órdenes     │ CoCube … │
 └──────────────┘             │  · misiones paso a paso│                └──────────┘
                              │  · IA (API de Claude)  │──► Internet (opcional)
                              └────────────────────────┘
```

1. La placa **ESP32 STEAMakers S3** crea un punto de acceso WiFi y sirve esta web.
2. El navegador le envía las órdenes y recibe la posición de cada robot.
3. La placa las transmite a los CoCube, que se mueven por el tapete.

Si la web no encuentra la placa, arranca en **modo DEMO**, con dos CoCube simulados. El programa de la placa no está incluido en este repositorio.

🎬 [Animación del control remoto con un CoCube real](img/controlRemotoESP32Cocube.gif)

### Qué funciona en cada caso

| Función | Simulador | Robots reales |
| --- | :---: | --- |
| Control manual, clic en el mapa y trayectos dibujados | ✅ | El panel envía las órdenes a la placa |
| Misiones escritas o por voz, con aprobación del operador | ✅ | El panel envía el plan a la placa |
| Pinza servo | ✅ | El panel envía el ángulo. La pinza no tiene sensor: lo cogido se estima por la posición |
| Rutas que rodean los cráteres y la antena | ✅ | En las rutas que calcula el panel |
| Evitar choques entre robots | ✅ | 🔜 Falta llevarlo al programa de la placa |
| Cámara que reconoce objetos y misiones en pareja | ✅ | 🔜 Falta conectar el módulo Sengo2 con el panel |

## Qué se puede hacer

* **Conducir** cada CoCube con la cruceta o las teclas W A S D, tocar un punto del mapa o dibujar el trayecto.
* **Dar órdenes** escritas o habladas: *«El CoCube 1 explora el cráter Shackleton y vuelve a la base»*. El panel propone un plan y
  una persona lo aprueba antes de ejecutarlo. Sin Internet, un intérprete local entiende las órdenes sencillas.
* **Montar módulos:** pinza para recoger objetos, muestras y residuos, y cámara para reconocerlos.
* **Enseñar a la cámara:** aprende objetos nuevos con ejemplos. Cuando ve algo desconocido, se queda a distancia y pregunta qué es.
* **Trabajar en pareja:** un robot busca con la cámara y pasa las coordenadas; el otro recoge y entrega.
* **Moverse con seguridad:** los robots no chocan entre sí, rodean los cráteres y no atraviesan la antena. En la Base Artemis y en el depósito de
  reciclaje pueden entrar. A un cráter solo se entra con control manual.
* **Analizar la misión:** registro de mensajes y datos en CSV.

## Empezar

1. Abre el [simulador](https://leobotmanuel.github.io/SimuladorRobotCoCube/), o descarga el repositorio y abre `docs/index.html`. No hay que instalar nada.
2. Pulsa **❔ Ayuda** (o F1): instrucciones, órdenes de ejemplo y una visita guiada.
3. En clase, sigue el [tutorial](https://leobotmanuel.github.io/SimuladorRobotCoCube/tutorial/): diez actividades, un reto final con rúbrica, autoevaluación y guía para el profesorado.

## Próximos pasos

1. **Cámara real:** que la placa reciba lo que lee el módulo Sengo2 de cada CoCube y el panel lo muestre.
2. **Anticolisión real:** llevar a la placa las reglas de tráfico del simulador.
3. **Misiones en pareja** con dos CoCube reales.
4. **Batería:** gasto según la distancia y la carga, y vuelta a la base para recargar.

## Contenido del repositorio

| Carpeta | Contenido |
| --- | --- |
| `docs/` | El panel y simulador. Se publica con GitHub Pages: *Settings → Pages → Deploy from a branch → `main` / `docs`* |
| `docs/tutorial/` | Tutorial exportado como sitio web |
| `fuentes/tutorial-cocube.elpx` | Tutorial editable con [eXeLearning](https://exelearning.net/) 4 o posterior. Tras cambiarlo, expórtalo como sitio web en `docs/tutorial/` |
| `herramientas/` | Programa que creó la primera versión del tutorial |
| `img/` | Imágenes de este documento |

## Autoría y licencia

**Manuel Hidalgo · Club Robótica Granada.** Simulador y tutorial con licencia [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.es):
se pueden usar y compartir citando al autor, sin venderlos ni publicar versiones modificadas. Para otros usos, contacta con el autor. Detalle en [LICENCIAS.md](LICENCIAS.md).

La organización de las actividades se inspira en [Descifrando CoCube](https://pablomoraga.github.io/Descifrando-CoCube/), de Pablo Moraga; los textos y los
ejercicios son propios. Material independiente, sin relación con los fabricantes de CoCube.
