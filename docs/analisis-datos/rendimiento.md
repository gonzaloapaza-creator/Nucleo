# Rendimiento (generado por tools/analisis/rendimiento.cjs)

Navegador 159.0.4402.55, sin interfaz, 1366×768, DPR 1. Sin disparar: enemigos inmortales y casi inmóviles. Disparando: enemigos mortales que se reponen al morir, cadencia nivel 12, Arco 3 y Perforación 3. El headless limita requestAnimationFrame a 60 Hz: el FPS no puede superar 60 y la medida útil es el tiempo de draw. «draw» = renderer.draw; «update» = suma de engine.update del fotograma (120 Hz).

| Render | Enemigos | Disparando | Calidad | FPS | Fotograma medio (ms) | Fotograma p95 (ms) | draw medio (ms) | draw p95 (ms) | update/fotograma (ms) | Partículas | Bajas acumuladas |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SwiftShader (GPU software) | 30 | no | high | 60 | 16,66 | 16,9 | 0,73 | 1,1 | 0,05 | 0 | 0 |
| SwiftShader (GPU software) | 60 | no | high | 60 | 16,66 | 16,8 | 0,95 | 1,6 | 0,05 | 0 | 0 |
| SwiftShader (GPU software) | 110 | no | high | 60 | 16,66 | 16,8 | 1,39 | 2,3 | 0,08 | 2 | 0 |
| SwiftShader (GPU software) | 30 | sí | high | 60 | 16,66 | 16,8 | 0,84 | 1,3 | 0,14 | 45 | 59 |
| SwiftShader (GPU software) | 60 | sí | high | 60 | 16,66 | 16,8 | 1,1 | 1,8 | 0,15 | 35 | 169 |
| SwiftShader (GPU software) | 110 | sí | high | 60 | 16,66 | 16,8 | 1,5 | 2,6 | 0,22 | 115 | 325 |
| SwiftShader (GPU software) | 110 | sí | low | 60 | 16,66 | 16,8 | 1,38 | 2,2 | 0,19 | 2 | 478 |
| sin GPU (--disable-gpu) | 30 | sí | high | 60 | 16,67 | 16,7 | 0,77 | 1,3 | 0,12 | 55 | 63 |
| sin GPU (--disable-gpu) | 110 | sí | high | 60 | 16,67 | 16,8 | 1,42 | 2,7 | 0,2 | 41 | 219 |
| sin GPU (--disable-gpu) | 110 | sí | low | 60 | 16,67 | 16,8 | 1,33 | 2,4 | 0,21 | 0 | 375 |

### Perfil por método · SwiftShader (GPU software) · 110 enemigos · disparando · calidad high (inclusivo: enemy incluye hull/plate/glow)

| Método | ms/fotograma | llamadas/fotograma |
| --- | --- | --- |
| enemy | 0,96 | 110 |
| hull | 0,43 | 113 |
| shadow | 0,2 | 110 |
| plate | 0,17 | 116 |
| effects | 0,09 | 1 |
| core | 0,03 | 1 |
| ray | 0,01 | 2 |
| buildBackground | 0,01 | 1 |
| reticle | 0,01 | 1 |
| bolt | 0,01 | 1 |
| glow | 0 | 6 |
| overlay | 0 | 1 |
| stage | 0 | 1 |
| telegraph | 0 | 0 |

### Perfil por método · SwiftShader (GPU software) · 110 enemigos · disparando · calidad low (inclusivo: enemy incluye hull/plate/glow)

| Método | ms/fotograma | llamadas/fotograma |
| --- | --- | --- |
| enemy | 1,04 | 110 |
| hull | 0,47 | 115 |
| shadow | 0,24 | 110 |
| plate | 0,16 | 117 |
| effects | 0,03 | 1 |
| core | 0,03 | 1 |
| reticle | 0,01 | 1 |
| ray | 0,01 | 2 |
| buildBackground | 0,01 | 1 |
| stage | 0 | 1 |
| glow | 0 | 3 |
| bolt | 0 | 0 |
| telegraph | 0 | 0 |
| overlay | 0 | 1 |

### Perfil por método · sin GPU (--disable-gpu) · 110 enemigos · disparando · calidad high (inclusivo: enemy incluye hull/plate/glow)

| Método | ms/fotograma | llamadas/fotograma |
| --- | --- | --- |
| enemy | 0,95 | 110 |
| hull | 0,39 | 108 |
| shadow | 0,22 | 110 |
| plate | 0,15 | 111 |
| effects | 0,07 | 1 |
| core | 0,03 | 1 |
| buildBackground | 0,01 | 1 |
| ray | 0,01 | 2 |
| overlay | 0,01 | 1 |
| bolt | 0,01 | 0 |
| reticle | 0,01 | 1 |
| glow | 0 | 4 |
| stage | 0 | 1 |
| telegraph | 0 | 0 |

### Perfil por método · sin GPU (--disable-gpu) · 110 enemigos · disparando · calidad low (inclusivo: enemy incluye hull/plate/glow)

| Método | ms/fotograma | llamadas/fotograma |
| --- | --- | --- |
| enemy | 0,97 | 110 |
| hull | 0,41 | 111 |
| shadow | 0,2 | 110 |
| plate | 0,16 | 113 |
| effects | 0,04 | 1 |
| core | 0,03 | 1 |
| buildBackground | 0,01 | 1 |
| bolt | 0,01 | 2 |
| ray | 0,01 | 2 |
| stage | 0 | 1 |
| reticle | 0 | 1 |
| overlay | 0 | 1 |
| glow | 0 | 5 |
| telegraph | 0 | 0 |

