# Arquitectura (generado por tools/analisis/arquitectura.cjs)

Análisis estático aproximado (expresiones regulares). Comprobar a mano antes de borrar nada.

## Orden de carga (index.html:21-31) y dependencias

| # | Archivo | Líneas | Define (N.*) | Depende de |
| --- | --- | --- | --- | --- |
| 1 | js/config.js | 293 | VERSION, WORLD, PALETTE, MODES, ENEMIES, UPGRADES, RELICS, ICONS, svg, clamp, fmt, damage, interval, pulseDamage, pulseCooldown, PULSE_RADIUS, price, forecast | — |
| 2 | js/campaign.js | 93 | AURA, CAMPAIGN_BALANCE, CHAPTERS, AURA_DIALOGUE | — |
| 3 | js/storage.js | 115 | storage | js/config.js |
| 4 | js/audio.js | 386 | AudioEngine | — |
| 5 | js/engine.js | 842 | Engine | js/config.js, js/campaign.js |
| 6 | js/renderer.js | 1134 | Renderer | js/config.js |
| 7 | js/platform.js | 224 | Platform | — |
| 8 | js/presentation.js | 113 | SCENES, MUSIC_PROFILES | js/config.js, js/renderer.js, js/audio.js |
| 9 | js/aura.js | 84 | AuraCompanion | js/campaign.js, js/lith.js |
| 10 | js/lith.js | 95 | LITH_DIR, LITH_PORTRAITS, LITH_EXPRESSIONS, LITH_ALARM_GAP, lithExpression, lithStoryExpression, LithPortrait, lithPreload, lithStatus | — |
| 11 | js/app.js | 1200 | app | js/storage.js, js/config.js, js/renderer.js, js/audio.js, js/lith.js, js/aura.js, js/engine.js, js/platform.js, js/campaign.js |

## Eventos emitidos por el motor y quién los consume

| Evento | Líneas en engine.js | app.js | renderer.js | aura.js+campaign.js (diálogo) | lith.js (gesto) |
| --- | --- | --- | --- | --- | --- |
| auraActive | 69 | sí |  | sí | sí |
| auraEnd | 79, 102 | sí |  | sí | sí |
| auraReady | 92 | sí |  | sí | sí |
| auraWarning | 87 | sí |  | sí | sí |
| bossPhase | 708 | sí |  |  |  |
| chain | 476 |  | sí |  |  |
| chapterEnd | 830 | sí |  | sí | sí |
| chapterStart | 136 |  |  | sí | sí |
| checkpoint | 130, 145, 152 | sí |  |  |  |
| crash | 742 | sí | sí |  |  |
| critical | 528 |  |  | sí | sí |
| damage | 527 | sí | sí |  |  |
| dangerousAttack | 693, 714 |  |  | sí | sí |
| destroy | 562 | sí | sí |  |  |
| enemyShot | 549 | sí | sí |  |  |
| firstEnemy | 649 |  |  | sí | sí |
| heal | 674 |  | sí | sí | sí |
| hit | 419 | sí | sí |  |  |
| jammerActive | 790 |  |  | sí | sí |
| linkRecovered | 826 |  |  | sí | sí |
| objectiveDanger | 776 |  |  | sí | sí |
| over | 532, 779 | sí | sí | sí | sí |
| phase | 153, 189, 259, 275, 281, 831, 837 | sí |  |  |  |
| pulse | 512 | sí | sí |  |  |
| pulseReady | 585 | sí |  |  |  |
| purchase | 296 | sí | sí |  |  |
| relic | 324 | sí | sí |  |  |
| satellite | 635 |  | sí |  |  |
| shield | 522 | sí | sí |  |  |
| shot | 457 | sí | sí |  |  |
| signalRestored | 790 |  |  | sí | sí |
| spawn | 609 |  | sí |  |  |
| wave | 260 | sí |  |  |  |
| waveEnd | 836 | sí |  |  |  |

Eventos sin consumidor detectado: ninguno.

## Condiciones por número de capítulo

| Archivo | Comparaciones `chapter <op> N` | Líneas |
| --- | --- | --- |
| js/storage.js | 1 | 96 |
| js/engine.js | 22 | 114, 139, 149, 198, 364, 365, 367, 368, 766, 786, 787, 788, 793, 794, 799, 800, 801, 826, 827 |
| js/presentation.js | 4 | 29, 36, 43, 103 |
| js/aura.js | 3 | 28, 33 |
| js/lith.js | 2 | 39 |
| js/app.js | 14 | 131, 132, 138, 419, 514, 521, 582, 585, 586, 595, 669 |

## Parches sobre prototipos en js/presentation.js

| Método | Dónde | Efecto |
| --- | --- | --- |
| Renderer.prototype.decorateScenario | presentation.js:9 | añade un método nuevo |
| Renderer.prototype.stage | presentation.js:26 | reemplaza un método existente |
| Renderer.prototype.enemy | presentation.js:46 | reemplaza un método existente |
| Renderer.prototype.core | presentation.js:47 | reemplaza un método existente |
| Renderer.prototype.enemy | presentation.js:54 | reemplaza un método existente |
| Renderer.prototype.drawPreview | presentation.js:59 | añade un método nuevo |
| AudioEngine.prototype.setContext | presentation.js:74 | añade un método nuevo |
| AudioEngine.prototype.duckVoice | presentation.js:75 | añade un método nuevo |
| AudioEngine.prototype.apply | presentation.js:76 | reemplaza un método existente |
| AudioEngine.prototype.setMood | presentation.js:81 | reemplaza un método existente |
| AudioEngine.prototype.schedule | presentation.js:86 | reemplaza un método existente |

Métodos de audio.js cuyo cuerpo original deja de ejecutarse porque presentation.js los sustituye sin llamar al original: setMood, schedule.

## Propiedades asignadas que nunca se leen (candidatas a código muerto)

| Archivo | Propiedad | Escrituras |
| --- | --- | --- |
| js/engine.js | waveInitial | 2 |
| js/engine.js | visualEvents | 1 |
| js/renderer.js | motes | 1 |
| js/renderer.js | cracks | 1 |
| js/renderer.js | fieldRadius | 1 |
| js/renderer.js | playfield | 1 |
| js/renderer.js | smokeTimer | 1 |
| js/renderer.js | sparkTimer | 1 |
| js/presentation.js | pendingScore | 1 |

## Hojas de estilo

| Hoja | Líneas | Reglas | !important | @media |
| --- | --- | --- | --- | --- |
| css/styles.css | 2530 | 495 | 5 | 8 |
| css/campaign.css | 258 | 230 | 1 | 20 |
| css/visual.css | 179 | 234 | 2 | 8 |

Selectores definidos en más de una hoja: 112 de 426. Ejemplos: `button:focus-visible` (styles.css + visual.css), `a:focus-visible` (styles.css + visual.css), `input:focus-visible` (styles.css + visual.css), `select:focus-visible` (styles.css + visual.css), `[hidden]` (styles.css + visual.css), `.results-grid strong` (styles.css + campaign.css), `.shop-wallet strong` (styles.css + visual.css), `.wave-banner strong` (styles.css + visual.css), `.menu-screen` (styles.css + campaign.css + visual.css), `.launch-card` (styles.css + campaign.css + visual.css), `.hero-copy` (styles.css + campaign.css + visual.css), `.difficulty-block` (styles.css + campaign.css + visual.css), `.difficulty-block legend` (styles.css + visual.css), `.mode-description` (styles.css + campaign.css + visual.css), `.launch-stats` (styles.css + campaign.css), `#continue` (styles.css + campaign.css), `.launch-secondary` (styles.css + campaign.css + visual.css), `.launch-secondary button` (styles.css + visual.css), `.menu-aside` (styles.css + campaign.css + visual.css), `.hud` (styles.css + visual.css), `.core-health` (styles.css + campaign.css + visual.css), `.core-head` (styles.css + campaign.css + visual.css), `.core-head strong` (styles.css + campaign.css + visual.css), `.wave-track` (styles.css + campaign.css + visual.css), `.hud-center` (styles.css + campaign.css + visual.css).

Reglas de tamaño o posición del joystick repartidas entre hojas:

- css/styles.css:889 → .joystick {
- css/styles.css:929 → .left-handed .joystick {
- css/styles.css:1918 → .joystick {
- css/styles.css:2285 → .joystick {
- css/styles.css:2295 → .left-handed .joystick {
- css/campaign.css:121 → .touch-manual .joystick{bottom:88px;width:82px;height:82px;left:20px}
- css/campaign.css:123 → .left-handed.touch-manual .joystick{left:auto;right:20px}
- css/campaign.css:152 → .touch-manual .joystick{bottom:75px;left:auto;right:28px;width:70px;height:70px}
- css/campaign.css:153 → .left-handed.touch-manual .joystick{right:auto;left:28px}
- css/visual.css:94 → .touch-manual .joystick{bottom:88px;left:20px;width:78px;height:78px}
- css/visual.css:96 → .left-handed.touch-manual .joystick{left:auto;right:20px}
- css/visual.css:113 → .touch-manual .joystick{bottom:88px;left:20px;width:78px;height:78px}
- css/visual.css:114 → .left-handed.touch-manual .joystick{left:auto;right:20px}
- css/visual.css:129 → .lith-combat{width:30px;height:42px}.aura-message p{font-size:11px}.touch-manual .joystick
- css/visual.css:154 → .touch-manual .joystick{right:24px;left:auto;bottom:76px;width:72px;height:72px}
- css/visual.css:155 → .left-handed.touch-manual .joystick{left:24px;right:auto}
- css/visual.css:177 → .touch-manual .joystick{bottom:62px}
