/* Coordinación de pantallas, entradas, persistencia y bucle fijo de 120 Hz. */
(() => {
  "use strict";
  const N = window.Nucleo,
    $ = (id) => document.getElementById(id),
    prefs = N.storage.preferences();
  // Iconos vectoriales propios: se inyectan una vez en todos los marcadores data-icon.
  document
    .querySelectorAll("[data-icon]")
    .forEach((el) => (el.innerHTML = N.svg(el.dataset.icon, el.dataset.size || 18)));
  const renderer = new N.Renderer($("game"), prefs),
    audio = new N.AudioEngine(prefs);
  let previous = performance.now(),
    remainder = 0,
    hudTime = 0,
    toastTimer = 0,
    bannerTimer = 0,
    canvasPointer = null,
    stickPointer = null,
    inputOwner = null,
    confirmCallback = null,
    tutorialCallback = null,
    lastShop = "",
    lastPhase = "",
    result = null,
    rotateDismissed = false,
    buyLock = 0;
  const origins = new WeakMap();
  function toast(message) {
    $("toast").textContent = message;
    $("toast").hidden = false;
    toastTimer = 3.5;
  }
  const engine = new N.Engine(event);
  engine.reset(prefs.mode, prefs.auto, prefs.priority);
  const platform = new N.Platform($("shell"), prefs, {
    notify: toast,
    onResize: () => {
      releaseInput();
      renderer.resize();
      updateTouch();
    },
    onFocusLost: () => {
      releaseInput();
      engine.pause();
    },
    onFullscreen: (active) => {
      $("fullscreen").setAttribute("aria-pressed", String(active));
      $("fullscreen").title = active
        ? "Salir de pantalla completa"
        : "Pantalla completa · F";
      $("fullscreen").querySelector(".label").textContent = active
        ? "Salir"
        : "Pantalla completa";
      $("pauseFullscreen").querySelector(".label").textContent = active
        ? "Salir de pantalla completa"
        : "Pantalla completa";
    },
  });
  function event(type, data) {
    renderer.event(type, data, engine.s);
    const sounds = {
      shot: "shot",
      damage: "damage",
      pulse: "pulse",
      shield: "shield",
      purchase: "purchase",
      relic: "relic",
      waveEnd: "waveEnd",
      over: "over",
      pulseReady: "ready",
      enemyShot: "enemyShot",
      crash: "crash",
    };
    if (sounds[type]) audio.effect(sounds[type]);
    if (type === "hit")
      audio.effect(data.shielded ? "hitShield" : data.armored ? "hitArmor" : "hit");
    if (type === "destroy")
      audio.effect(
        data.type === "boss" || data.type === "tank" || data.type === "splitter"
          ? "destroyBig"
          : "destroy",
      );
    if (type === "phase") {
      renderPhase();
      updateHUD();
    }
    if (type === "wave") {
      $("bannerLabel").textContent = data.boss
        ? "GRAN AMENAZA DETECTADA"
        : "PROTOCOLO DE DEFENSA";
      $("bannerTitle").textContent =
        `OLEADA ${String(data.wave).padStart(2, "0")}`;
      $("waveBanner").classList.toggle("boss", data.boss);
      $("waveBanner").hidden = false;
      bannerTimer = 1.6;
      audio.effect(data.boss ? "boss" : "wave");
      audio.setMood(data.boss ? "boss" : "combat");
    }
    if (type === "bossPhase") {
      toast(`Centinela · fase ${data}. Sus ataques se intensifican.`);
      audio.effect("alert");
    }
    if (type === "pulse")
      toast(
        `Pulso: ${data.hits} ${data.hits === 1 ? "enemigo alcanzado" : "enemigos alcanzados"} · ${data.blocked} ${data.blocked === 1 ? "proyectil interceptado" : "proyectiles interceptados"}`,
      );
    if (type === "pulseReady") toast("Pulso listo.");
    if (type === "shield") toast("Escudo de emergencia: golpe absorbido.");
    if (type === "purchase" || type === "relic") {
      saveCheckpoint();
      renderShop();
      if (type === "purchase") {
        const card = document.querySelector(`[data-upgrade="${data}"]`);
        card.classList.remove("bought");
        void card.offsetWidth;
        card.classList.add("bought");
        $("shopMessage").textContent =
          `${N.UPGRADES.find((u) => u.id === data).name} instalada.`;
      } else
        $("shopMessage").textContent =
          `Módulo ${N.RELICS[data].name} instalado.`;
    }
    if (type === "waveEnd") {
      saveCheckpoint();
      $("shopMessage").textContent =
        "Compra mejoras. La siguiente oleada empieza cuando tú decidas.";
    }
    if (type === "over") {
      result = N.storage.finish(engine.s);
      renderResults();
      renderPhase();
      if (!result.saved)
        toast("No se pudo guardar el resultado en este navegador.");
    }
  }
  function saveCheckpoint() {
    const ok = N.storage.saveCheckpoint(engine.s);
    $("saveStatus").classList.toggle("ok", ok);
    $("saveStatus").innerHTML = ok
      ? `${N.svg("check", 14)} Progreso guardado en este taller.`
      : "No se pudo guardar. Mantén esta pestaña abierta para conservar la partida.";
  }
  function releaseInput() {
    engine.input.down = false;
    inputOwner = null;
    for (const [element, id] of [
      [$("game"), canvasPointer],
      [$("joystick"), stickPointer],
    ]) {
      if (id !== null && element.hasPointerCapture?.(id))
        element.releasePointerCapture(id);
    }
    canvasPointer = null;
    stickPointer = null;
    $("stick").style.transform = "translate(0,0)";
  }
  function persist() {
    if (!N.storage.write("preferences", prefs))
      $("platformStatus").textContent =
        "No se pudieron guardar los ajustes. Se mantienen durante esta sesión.";
  }
  const TOGGLES = [
    "sound",
    "shake",
    "flashes",
    "particles",
    "reticle",
    "leftHanded",
    "touchStick",
    "wakeLock",
  ];
  const RANGES = [
    ["masterVolume", "master", "masterValue"],
    ["musicVolume", "music", "musicValue"],
    ["sfxVolume", "sfx", "sfxValue"],
    ["ambientVolume", "ambient", "ambientValue"],
  ];
  function applyPreferences() {
    document.body.classList.toggle("reduced-motion", renderer.reduced);
    document.body.classList.toggle("full-motion", prefs.motion === "full");
    document.body.classList.toggle("left-handed", prefs.leftHanded);
    for (const id of TOGGLES) $(id).checked = prefs[id];
    for (const [id, key, out] of RANGES) {
      $(id).value = prefs[key];
      $(out).textContent = prefs[key] + " %";
    }
    $("quality").value = prefs.quality;
    $("motion").value = prefs.motion;
    audio.apply();
    platform.syncWake();
    renderer.resize();
    updateTouch();
  }
  function updateTouch() {
    const touch = matchMedia("(pointer: coarse)").matches;
    const stick =
      touch &&
      prefs.touchStick &&
      !engine.s.auto &&
      engine.s.phase === "combat";
    $("joystick").hidden = !stick;
    document.body.classList.toggle("touch-manual", stick);
    renderer.layout();
    $("rotateHint").hidden =
      rotateDismissed ||
      !touch ||
      innerWidth > innerHeight ||
      engine.s.phase !== "menu";
  }
  function setAim(auto) {
    if (!["combat", "shop", "paused"].includes(engine.s.phase)) return;
    releaseInput();
    engine.s.auto = prefs.auto = auto;
    persist();
    updateTouch();
    updateHUD();
    audio.effect("ui");
  }
  function showDialog(id) {
    const d = $(id);
    if (d.open) return;
    engine.pause();
    releaseInput();
    origins.set(d, document.activeElement);
    d.showModal();
    (d.querySelector("[autofocus]") || d.querySelector("button"))?.focus({
      preventScroll: true,
    });
  }
  function ask(title, text, action) {
    $("confirmTitle").textContent = title;
    $("confirmText").textContent = text;
    confirmCallback = action;
    showDialog("confirmDialog");
  }
  function closeDialogs() {
    document.querySelectorAll("dialog[open]").forEach((d) => d.close());
  }
  function tutorial(then = null) {
    tutorialCallback = then;
    showDialog("tutorialDialog");
  }
  function begin() {
    closeDialogs();
    N.storage.remove("checkpoint");
    result = null;
    releaseInput();
    renderer.clear();
    lastShop = "";
    engine.reset(prefs.mode, prefs.auto, prefs.priority);
    engine.start();
    audio.unlock().then((ok) => {
      if (!ok && prefs.sound)
        toast("Si no escuchas audio, vuelve a activarlo en Ajustes.");
    });
    $("game").focus({ preventScroll: true });
  }
  function startFlow() {
    if (!prefs.tutorialSeen) tutorial(begin);
    else begin();
  }
  function menu() {
    closeDialogs();
    releaseInput();
    renderer.clear();
    engine.reset(prefs.mode, prefs.auto, prefs.priority);
    lastPhase = "";
    renderPhase();
  }
  function renderMenu() {
    document
      .querySelectorAll("[data-mode]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.mode === prefs.mode)),
      );
    $("modeDescription").textContent = N.MODES[prefs.mode].desc;
    $("best").textContent = N.fmt(N.storage.records()[prefs.mode]);
    const cp = N.storage.checkpoint();
    $("continue").hidden = !cp;
    $("checkpointInfo").textContent = cp
      ? `Oleada ${cp.state.wave} · ${N.MODES[cp.state.mode].name}`
      : "Ninguna";
  }
  function renderPhase() {
    const phase = engine.s.phase;
    if (lastPhase === phase) return;
    lastPhase = phase;
    releaseInput();
    $("toast").hidden = true;
    toastTimer = 0;
    document.body.dataset.screen = phase;
    for (const [id, p] of Object.entries({
      menu: "menu",
      pauseScreen: "paused",
      shopScreen: "shop",
      results: "over",
    }))
      $(id).hidden = p !== phase;
    $("hud").hidden = phase !== "combat";
    $("combatControls").hidden = phase !== "combat";
    $("bossHud").hidden = true;
    if (phase !== "combat") {
      $("waveBanner").hidden = true;
      bannerTimer = 0;
    }
    platform.combat(phase === "combat");
    audio.setMood(
      phase === "combat"
        ? engine.enemies.some((e) => e.type === "boss") ||
          engine.s.wave % 5 === 0
          ? "boss"
          : "combat"
        : phase === "paused"
          ? "paused"
          : phase === "shop"
            ? "shop"
            : "menu",
    );
    if (phase === "shop") {
      lastShop = "";
      renderShop();
      $("shopScreen").scrollTop = 0;
      requestAnimationFrame(() => {
        const choice = $("relicOptions").querySelector("button");
        (engine.s.pendingRelic ? choice : $("next"))?.focus({
          preventScroll: true,
        });
      });
    }
    if (phase === "menu") renderMenu();
    if (phase === "paused") $("resume").focus({ preventScroll: true });
    if (phase === "over") $("retry").focus({ preventScroll: true });
    if (phase === "combat") {
      $("game").focus({ preventScroll: true });
      previous = performance.now();
      remainder = 0;
    }
    renderer.resize();
    updateTouch();
  }
  const f1 = (n) => n.toLocaleString("es", { maximumFractionDigits: 1 });
  function upgradeValue(id) {
    const s = engine.s,
      l = s.levels[id];
    return {
      damage: [f1(N.damage(l)), f1(N.damage(l + 1)), "daño"],
      rate: [f1(1 / N.interval(l)), f1(1 / N.interval(l + 1)), "disparos/s"],
      armor: [N.fmt(s.maxHp), N.fmt(s.maxHp + 45), "vida máx."],
      pulse: [
        f1(N.pulseDamage(s)),
        f1(N.pulseDamage({ ...s, levels: { ...s.levels, pulse: l + 1 } })),
        "daño de pulso",
      ],
      repair: [
        Math.ceil(s.hp),
        Math.ceil(Math.min(s.maxHp, s.hp + s.maxHp * 0.45)),
        "vida",
      ],
    }[id];
  }
  function createShop() {
    for (const u of N.UPGRADES) {
      const card = document.createElement("article");
      card.className = "upgrade";
      card.dataset.upgrade = u.id;
      card.innerHTML = `<header><span class="upgrade-icon">${N.svg(u.icon, 22)}</span><h3>${u.name}</h3><span class="level" id="level-${u.id}"></span></header><p class="upgrade-detail">${u.text}</p><p class="upgrade-value" id="value-${u.id}"></p><button id="buy-${u.id}" aria-describedby="value-${u.id} reason-${u.id}"><span>Instalar</span><span class="price" id="price-${u.id}"></span></button><p class="upgrade-reason" id="reason-${u.id}"></p>`;
      card.querySelector("button").addEventListener("click", () => {
        // Bloqueo breve: una pulsación doble no compra dos niveles.
        const now = performance.now();
        if (now - buyLock < 350) return;
        buyLock = now;
        const r = engine.purchase(u.id);
        if (!r.ok) {
          $("shopMessage").textContent = r.reason;
          audio.effect("denied");
        }
      });
      $("shop").append(card);
    }
  }
  function renderShop() {
    const s = engine.s,
      snapshot = JSON.stringify([
        s.wave,
        s.coins,
        s.hp,
        s.maxHp,
        s.levels,
        s.relics,
        s.pendingRelic,
      ]);
    if (snapshot === lastShop) return;
    lastShop = snapshot;
    $("shopCoins").textContent = N.fmt(s.coins) + " ¢";
    $("shopSummary").textContent =
      `Oleada ${s.wave} superada. ${s.waveKills} ${s.waveKills === 1 ? "máquina eliminada" : "máquinas eliminadas"} · +${N.fmt(s.waveBonus)} ¢ de bonificación.`;
    const forecast = N.forecast(s.wave + 1);
    $("forecastTitle").textContent = forecast.name;
    $("forecastText").textContent = forecast.text;
    $("next").textContent = `Iniciar oleada ${s.wave + 1}`;
    $("next").disabled = s.pendingRelic;
    for (const u of N.UPGRADES) {
      const reason = engine.block(u.id),
        button = $("buy-" + u.id),
        card = document.querySelector(`[data-upgrade="${u.id}"]`),
        price = N.price(u.id, s),
        poor = reason.startsWith("Faltan"),
        maxed = !!reason && !poor,
        [cur, next, unit] = upgradeValue(u.id);
      $("level-" + u.id).textContent =
        (u.id === "repair" ? "USOS " : "NV ") + s.levels[u.id];
      $("value-" + u.id).innerHTML = maxed && u.id !== "repair"
        ? `<span>${cur}</span><span class="unit">${unit}</span>`
        : `<span>${cur}</span><span class="arrow">→</span><span class="next">${next}</span><span class="unit">${unit}</span>`;
      $("reason-" + u.id).innerHTML = reason
        ? `${N.svg(poor ? "credits" : "check", 13)} ${reason}`
        : u.id === "pulse"
          ? `${N.svg("check", 13)} Recarga: ${N.pulseCooldown(s.levels.pulse).toFixed(1)} → ${N.pulseCooldown(s.levels.pulse + 1).toFixed(1)} s`
          : `${N.svg("check", 13)} Disponible para instalar`;
      $("price-" + u.id).textContent = `${N.fmt(price)} ¢`;
      button.setAttribute(
        "aria-label",
        `Instalar ${u.name}, ${N.fmt(price)} créditos`,
      );
      button.setAttribute("aria-disabled", String(!!reason));
      card.classList.toggle("is-ok", !reason);
      card.classList.toggle("is-poor", poor);
      card.classList.toggle("is-max", maxed);
    }
    $("relicChoice").hidden = !s.pendingRelic;
    $("relicOptions").replaceChildren();
    if (s.pendingRelic)
      for (const key of s.relicOptions) {
        const r = N.RELICS[key],
          button = document.createElement("button");
        button.innerHTML = `<strong>${N.svg(r.icon, 16)} ${r.name} · NV ${s.relics[key] + 1}</strong><small>${r.desc}</small>`;
        button.addEventListener("click", () => {
          if (engine.chooseRelic(key)) $("next").focus({ preventScroll: true });
        });
        $("relicOptions").append(button);
      }
  }
  function buildText() {
    return (
      Object.entries(engine.s.relics)
        .filter(([, v]) => v)
        .map(([k, v]) => `${N.RELICS[k].name} ${v}`)
        .join(" · ") || "Sin módulos especiales"
    );
  }
  function renderResults() {
    const s = engine.s;
    $("resultLabel").textContent = result?.isBest
      ? "NUEVO RÉCORD LOCAL"
      : "SEÑAL PERDIDA";
    $("resultsTitle").textContent = result?.isBest
      ? "Reactor perdido, récord batido"
      : "Reactor perdido";
    document.querySelector(".results-header").classList.toggle("record", !!result?.isBest);
    const worst = Object.entries(s.damageTaken).sort((a, b) => b[1] - a[1])[0];
    $("resultTip").textContent = worst
      ? `Mayor daño recibido: ${N.ENEMIES[worst[0]].name}. ${worst[0] === "shooter" || worst[0] === "boss" ? "Usa el pulso para interceptar proyectiles." : "Prueba otra prioridad de objetivos y refuerza tu defensa."}`
      : "Prueba una combinación distinta de mejoras.";
    const seconds = Math.floor(s.elapsed);
    // Solo estadísticas que el motor registra realmente.
    const stats = [
      ["PUNTOS", N.fmt(s.score), !!result?.isBest],
      ["OLEADA ALCANZADA", s.wave, false],
      ["ELIMINADOS", N.fmt(s.kills), false],
      [
        "TIEMPO ACTIVO",
        `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
        false,
      ],
      ["DISPAROS", N.fmt(s.shots), false],
      ["DAÑO INFLIGIDO", N.fmt(s.damageDealt), false],
      ["CENTINELAS", s.bossKills, false],
      ["DIFICULTAD", N.MODES[s.mode].name, false],
      ["RÉCORD", N.fmt(result?.best || s.score), false],
    ];
    $("resultStats").replaceChildren();
    for (const [name, value, highlight] of stats) {
      const box = document.createElement("div");
      if (highlight) box.className = "highlight";
      const label = document.createElement("span");
      label.textContent = name;
      const strong = document.createElement("strong");
      strong.textContent = value;
      box.append(label, strong);
      $("resultStats").append(box);
    }
    $("resultBuild").textContent =
      `Potencia ${s.levels.damage} · Cadencia ${s.levels.rate} · Blindaje ${s.levels.armor} · Amplificador ${s.levels.pulse} · ${buildText()}`;
  }
  function updateHUD() {
    const s = engine.s;
    $("wave").textContent = String(s.wave).padStart(2, "0");
    $("remaining").textContent = engine.remaining();
    $("coins").textContent = N.fmt(s.coins);
    $("score").textContent = N.fmt(s.score);
    $("scoreTrack").textContent = `${N.fmt(s.score)} pt`;
    $("hp").textContent = `${Math.ceil(s.hp)} / ${N.fmt(s.maxHp)}`;
    $("health").max = s.maxHp;
    $("health").value = s.hp;
    document.body.classList.toggle("low-health", s.hp / s.maxHp < 0.3);
    $("healthLabel").textContent =
      s.hp / s.maxHp < 0.3 ? "INTEGRIDAD CRÍTICA" : "INTEGRIDAD";
    $("waveStatus").textContent =
      N.MODES[s.mode].name +
      " · " +
      (engine.projectiles.length && !engine.remaining()
        ? "Proyectiles activos"
        : s.auto
          ? `Mira automática · ${
              { danger: "peligroso", near: "cercano", weak: "débil" }[s.priority]
            }`
          : "Mira manual");
    $("auto").setAttribute("aria-pressed", String(s.auto));
    $("manual").setAttribute("aria-pressed", String(!s.auto));
    $("priority").disabled = !s.auto;
    $("priority").value = s.priority;
    $("pulse").disabled = s.phase !== "combat" || s.pulseTimer > 0;
    $("pulseText").textContent =
      s.pulseTimer > 0
        ? `RECARGA · ${Math.ceil(s.pulseTimer)} s`
        : "LISTO · ESPACIO";
    $("pulseFill").style.transform =
      `scaleX(${1 - s.pulseTimer / N.pulseCooldown(s.levels.pulse)})`;
    $("combatHint").textContent = s.auto
      ? "Toca un enemigo para priorizarlo"
      : prefs.touchStick && matchMedia("(pointer:coarse)").matches
        ? "Mueve el joystick para apuntar y disparar"
        : "Mantén pulsado sobre el campo para disparar";
    $("relics").innerHTML = Object.entries(s.relics)
      .filter(([, v]) => v)
      .map(([k, v]) => `<span title="${N.RELICS[k].name}">${N.svg(N.RELICS[k].icon, 12)}${v}</span>`)
      .join("");
    $("shieldStatus").hidden = !s.relics.shield;
    if (s.relics.shield) {
      const charging = s.shieldTimer > 0;
      $("shieldStatus").classList.toggle("charging", charging);
      $("shieldText").textContent = charging
        ? `RECARGA · ${Math.ceil(s.shieldTimer)} s`
        : "LISTO · ABSORBE 1 GOLPE";
    }
    const boss = engine.enemies.find((e) => e.type === "boss" && e.hp > 0);
    $("bossHud").hidden = !boss || s.phase !== "combat";
    if (boss) {
      $("bossHealth").max = boss.maxHp;
      $("bossHealth").value = boss.hp;
      $("bossPhase").textContent = `FASE ${boss.phase} / 3`;
      $("bossHud")
        .querySelectorAll(".boss-phases i")
        .forEach((i, idx) => {
          i.classList.toggle("active", idx < boss.phase);
          i.classList.toggle("current", idx === boss.phase - 1);
        });
    }
  }
  function togglePause() {
    if (document.querySelector("dialog[open]")) return;
    if (engine.s.phase === "paused") {
      engine.resume();
      audio.unlock();
    } else engine.pause();
  }
  function handleGamepad() {
    const pad = platform.gamepad();
    if (!pad) {
      if (inputOwner === "gamepad") releaseInput();
      return;
    }
    if (document.querySelector("dialog[open]") || document.hidden) return;
    if (pad.pause) togglePause();
    if (engine.s.phase !== "combat") return;
    if (pad.aim) setAim(!engine.s.auto);
    if (pad.pulse) engine.pulse();
    const magnitude = Math.hypot(pad.x, pad.y);
    if (magnitude > 0.25) {
      if (engine.s.auto) setAim(false);
      engine.input.x = N.WORLD.cx + (pad.x / magnitude) * 250;
      engine.input.y = N.WORLD.cy + (pad.y / magnitude) * 250;
      inputOwner = "gamepad";
    }
    if (pad.fire && !engine.s.auto) {
      inputOwner = "gamepad";
      engine.input.down = true;
    } else if (inputOwner === "gamepad") engine.input.down = false;
  }
  // Entradas: un puntero apunta; un segundo dedo puede activar el pulso.
  const canvas = $("game");
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || engine.s.phase !== "combat" || canvasPointer !== null)
      return;
    audio.unlock();
    const p = renderer.world(e.clientX, e.clientY);
    if (engine.s.auto) {
      const target = engine.markAt(p.x, p.y, Math.min(55, 15 / renderer.scale));
      if (target) {
        toast(`Objetivo marcado: ${N.ENEMIES[target.type].name}`);
        audio.effect("ui");
      }
      return;
    }
    if (e.pointerType === "touch" && prefs.touchStick) return;
    canvasPointer = e.pointerId;
    inputOwner = "canvas";
    canvas.setPointerCapture(e.pointerId);
    Object.assign(engine.input, p, { down: true });
  });
  canvas.addEventListener("pointermove", (e) => {
    if (
      e.pointerId === canvasPointer ||
      (canvasPointer === null &&
        e.pointerType === "mouse" &&
        inputOwner !== "gamepad")
    )
      Object.assign(engine.input, renderer.world(e.clientX, e.clientY));
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(type, (e) => {
      if (e.pointerId === canvasPointer) {
        canvasPointer = null;
        if (inputOwner === "canvas") {
          engine.input.down = false;
          inputOwner = null;
        }
      }
    });
  function moveStick(e) {
    const r = $("joystick").getBoundingClientRect(),
      dx = e.clientX - r.left - r.width / 2,
      dy = e.clientY - r.top - r.height / 2,
      d = Math.hypot(dx, dy),
      limit = r.width * 0.3,
      k = d > limit ? limit / d : 1;
    $("stick").style.transform = `translate(${dx * k}px,${dy * k}px)`;
    if (d > 8) {
      engine.input.x = N.WORLD.cx + (dx / d) * 250;
      engine.input.y = N.WORLD.cy + (dy / d) * 250;
      engine.input.down = true;
    } else engine.input.down = false;
  }
  $("joystick").addEventListener("pointerdown", (e) => {
    if (engine.s.phase !== "combat" || engine.s.auto || stickPointer !== null)
      return;
    e.preventDefault();
    audio.unlock();
    stickPointer = e.pointerId;
    inputOwner = "stick";
    $("joystick").setPointerCapture(e.pointerId);
    moveStick(e);
  });
  $("joystick").addEventListener("pointermove", (e) => {
    if (e.pointerId === stickPointer) moveStick(e);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    $("joystick").addEventListener(type, (e) => {
      if (e.pointerId === stickPointer) {
        stickPointer = null;
        engine.input.down = false;
        inputOwner = null;
        $("stick").style.transform = "translate(0,0)";
      }
    });
  $("pulse").addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") {
      e.preventDefault();
      audio.unlock();
      engine.pulse();
    }
  });
  $("pulse").addEventListener("click", () => {
    if (!engine.pulse() && engine.s.phase === "combat") audio.effect("denied");
  });
  $("start").addEventListener("click", () => {
    audio.unlock();
    if (N.storage.checkpoint())
      ask(
        "¿Iniciar otra defensa?",
        "La nueva partida reemplazará el taller guardado. Tus récords se conservan.",
        startFlow,
      );
    else startFlow();
  });
  $("continue").addEventListener("click", () => {
    const cp = N.storage.checkpoint();
    if (!cp) {
      renderMenu();
      toast("No hay un taller válido para continuar.");
      return;
    }
    prefs.mode = cp.state.mode;
    persist();
    result = null;
    renderer.clear();
    engine.restore(cp);
    engine.s.auto = prefs.auto;
    engine.s.priority = prefs.priority;
    $("saveStatus").classList.add("ok");
    $("saveStatus").innerHTML = `${N.svg("check", 14)} Taller recuperado. Continúa cuando estés listo.`;
    audio.unlock();
  });
  $("next").addEventListener("click", () => {
    engine.nextWave();
    audio.unlock();
  });
  $("retry").addEventListener("click", begin);
  $("resultMenu").addEventListener("click", menu);
  $("pause").addEventListener("click", togglePause);
  $("resume").addEventListener("click", togglePause);
  $("auto").addEventListener("click", () => setAim(true));
  $("manual").addEventListener("click", () => setAim(false));
  $("priority").addEventListener("change", () => {
    engine.s.priority = prefs.priority = $("priority").value;
    persist();
    $("game").focus({ preventScroll: true });
  });
  $("fullscreen").addEventListener("click", () => platform.fullscreen());
  $("settings").addEventListener("click", () => showDialog("settingsDialog"));
  $("pauseSettings").addEventListener("click", () =>
    showDialog("settingsDialog"),
  );
  $("pauseHelp").addEventListener("click", () => showDialog("helpDialog"));
  $("pauseFullscreen").addEventListener("click", () => platform.fullscreen());
  $("help").addEventListener("click", () => showDialog("helpDialog"));
  $("menuHelp").addEventListener("click", () => showDialog("helpDialog"));
  $("showTutorial").addEventListener("click", () => {
    $("helpDialog").close();
    tutorial();
  });
  $("tutorialDone").addEventListener("click", () => {
    prefs.tutorialSeen = true;
    persist();
    const then = tutorialCallback;
    tutorialCallback = null;
    $("tutorialDialog").close();
    then?.();
  });
  $("tutorialDialog").addEventListener("close", () => {
    prefs.tutorialSeen = true;
    persist();
    const then = tutorialCallback;
    tutorialCallback = null;
    then?.();
  });
  $("brand").addEventListener("click", (e) => {
    e.preventDefault();
    if (["combat", "shop"].includes(engine.s.phase)) engine.pause();
    else if (engine.s.phase === "over") menu();
  });
  $("restart").addEventListener("click", () =>
    ask(
      "¿Reiniciar la defensa?",
      "Perderás esta partida y su taller guardado. Tus récords se conservan.",
      begin,
    ),
  );
  $("toMenu").addEventListener("click", () =>
    ask(
      "¿Volver al inicio?",
      "Podrás continuar desde el último taller guardado. El combate actual no se guarda.",
      menu,
    ),
  );
  $("confirmAction").addEventListener("click", () => {
    const action = confirmCallback;
    confirmCallback = null;
    $("confirmDialog").close();
    action?.();
  });
  document
    .querySelectorAll("[data-close]")
    .forEach((button) =>
      button.addEventListener("click", () => button.closest("dialog").close()),
    );
  document.querySelectorAll("dialog").forEach((dialog) =>
    dialog.addEventListener("close", () => {
      const origin = origins.get(dialog);
      if (origin?.isConnected && origin.getClientRects().length)
        origin.focus({ preventScroll: true });
      else if (engine.s.phase === "paused")
        $("resume").focus({ preventScroll: true });
    }),
  );
  document.querySelectorAll("[data-mode]").forEach((button) =>
    button.addEventListener("click", () => {
      prefs.mode = button.dataset.mode;
      engine.s.mode = prefs.mode;
      persist();
      renderMenu();
      audio.effect("ui");
    }),
  );
  for (const id of TOGGLES)
    $(id).addEventListener("change", () => {
      prefs[id] = $(id).checked;
      releaseInput();
      applyPreferences();
      persist();
      if (id === "sound" && prefs.sound)
        audio.unlock().then((ok) => {
          if (!ok)
            $("platformStatus").textContent =
              "No se pudo activar audio en este navegador.";
          else audio.effect("purchase");
        });
    });
  for (const [id, key, out] of RANGES) {
    $(id).addEventListener("input", () => {
      prefs[key] = Number($(id).value);
      $(out).textContent = prefs[key] + " %";
      audio.apply();
    });
    $(id).addEventListener("change", () => {
      persist();
      if (key === "sfx" || key === "master") audio.effect("purchase");
    });
  }
  for (const key of ["quality", "motion"])
    $(key).addEventListener("change", () => {
      prefs[key] = $(key).value;
      renderer.autoDrop = 0;
      applyPreferences();
      persist();
    });
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener(
    "change",
    applyPreferences,
  );
  $("dismissRotate").addEventListener("click", () => {
    rotateDismissed = true;
    updateTouch();
  });
  $("install").addEventListener("click", () => platform.install());
  $("updateApp").addEventListener("click", () =>
    ask(
      "¿Actualizar el juego?",
      "Se recargará la página. Tu último taller guardado se conserva.",
      () => platform.update(),
    ),
  );
  $("historyButton").addEventListener("click", () => {
    $("historyList").replaceChildren();
    const h = N.storage.history();
    if (!h.length)
      $("historyList").textContent =
        "Todavía no hay partidas terminadas en este navegador.";
    for (const row of h) {
      const div = document.createElement("div");
      div.className = "history-row";
      const info = document.createElement("span"),
        small = document.createElement("small"),
        score = document.createElement("strong");
      info.textContent = `Oleada ${row.wave} · ${N.MODES[row.mode].name}`;
      const mins = Math.floor((row.time || 0) / 60),
        secs = String(Math.floor((row.time || 0) % 60)).padStart(2, "0");
      small.textContent = `${new Date(row.date).toLocaleDateString("es")} · ${N.fmt(row.kills || 0)} eliminados · ${mins}:${secs}`;
      score.textContent = N.fmt(row.score) + " PT";
      info.append(small);
      div.append(info, score);
      $("historyList").append(div);
    }
    showDialog("historyDialog");
  });
  // Guía de máquinas con la misma silueta que se dibuja en combate.
  for (const [key, e] of Object.entries(N.ENEMIES)) {
    if (key === "fragment") continue;
    const row = document.createElement("div");
    row.style.setProperty("--enemy-color", e.color);
    const mini = document.createElement("canvas");
    mini.width = mini.height = 88;
    const ctx = mini.getContext("2d");
    if (ctx) {
      const main = renderer.ctx;
      renderer.ctx = ctx;
      ctx.translate(44, 44);
      ctx.rotate(-Math.PI / 2);
      const size = key === "boss" ? 24 : key === "fast" ? 20 : 26;
      renderer[key](
        { age: 0, hp: 1, maxHp: 1, phase: 1, warning: 0, attack: 3, charging: 0 },
        size,
        e.color,
        0,
        false,
      );
      renderer.ctx = main;
    }
    const text = document.createElement("div");
    text.innerHTML = `<strong>${e.name}</strong><small>${e.role}</small><p>${e.desc}</p>`;
    row.append(mini, text);
    $("enemyGuide").append(row);
  }
  window.addEventListener("keydown", (e) => {
    if (
      e.repeat ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      document.querySelector("dialog[open]") ||
      /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) ||
      e.target.isContentEditable
    )
      return;
    if (e.code === "KeyF") {
      e.preventDefault();
      platform.fullscreen();
    }
    if (e.code === "KeyP" || e.code === "Escape") {
      e.preventDefault();
      togglePause();
    }
    if (e.code === "KeyA") {
      e.preventDefault();
      setAim(!engine.s.auto);
    }
    // Espacio sobre un botón enfocado activa ese botón, nunca el pulso.
    if (e.code === "Space" && !e.target.closest("button,a,summary")) {
      e.preventDefault();
      engine.pulse();
    }
  });
  document.addEventListener(
    "pointerdown",
    () => {
      if (prefs.sound) audio.unlock();
    },
    { capture: true },
  );
  function frame(time) {
    const raw = Math.max(0, (time - previous) / 1000);
    previous = time;
    const dt = Math.min(raw, 0.15);
    handleGamepad();
    if (engine.s.phase === "combat") {
      remainder += dt;
      while (remainder >= 1 / 120 && engine.s.phase === "combat") {
        engine.update(1 / 120);
        remainder -= 1 / 120;
      }
    } else remainder = 0;
    const visualDt = engine.s.phase === "paused" ? 0 : dt;
    renderer.draw(engine, visualDt, raw);
    if (bannerTimer > 0) {
      bannerTimer -= visualDt;
      if (bannerTimer <= 0) $("waveBanner").hidden = true;
    }
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) $("toast").hidden = true;
    }
    hudTime += dt;
    if (hudTime >= 0.1) {
      updateHUD();
      hudTime = 0;
    }
    requestAnimationFrame(frame);
  }
  createShop();
  applyPreferences();
  renderPhase();
  platform.resize();
  platform.registerOffline();
  requestAnimationFrame(frame);
  // Acceso de diagnóstico para las pruebas incluidas; no hay comandos remotos ni telemetría.
  N.app = { engine, renderer, audio, platform, prefs };
})();
