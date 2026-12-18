/* Configuración compartida. Scripts clásicos: también funcionan al abrir index.html. */
window.Nucleo = {};
(() => {
  const N = window.Nucleo;
  N.VERSION = 5;
  N.WORLD = { w: 900, h: 660, cx: 450, cy: 330, spawnRadius: 294 };
  // Paleta industrial compartida entre Canvas y CSS (los valores CSS viven en styles.css).
  N.PALETTE = {
    bg: "#080D16",
    surface: "#121C2B",
    raised: "#1C2A3B",
    energy: "#46C7FF",
    accent: "#FFAD52",
    danger: "#FF526B",
    tech: "#A493FF",
    text: "#EEF3FA",
    muted: "#A6B5C8",
  };
  N.MODES = {
    relaxed: {
      name: "Relax",
      hp: 0.8,
      speed: 0.82,
      damage: 0.65,
      desc: "Más tiempo para reaccionar y menos daño. Aprende, experimenta y resiste.",
    },
    normal: {
      name: "Normal",
      hp: 1,
      speed: 1,
      damage: 1,
      desc: "El equilibrio entre reflejos y estrategia. Un buen lugar para empezar.",
    },
    hard: {
      name: "Intenso",
      hp: 1.2,
      speed: 1.16,
      damage: 1.25,
      desc: "Amenazas más resistentes y rápidas. Cada decisión cuenta.",
    },
  };
  // `role` describe la silueta mecánica que dibuja el renderizador; no afecta al combate.
  N.ENEMIES = {
    scout: {
      name: "Explorador",
      role: "Dron ligero",
      color: "#6FD6FF",
      hp: 1,
      speed: 1,
      radius: 11,
      damage: 1,
      reward: 1,
      cost: 1,
      desc: "Avance directo hacia el núcleo.",
    },
    fast: {
      name: "Veloz",
      role: "Interceptor",
      color: "#FF7E9D",
      hp: 0.7,
      speed: 1.42,
      radius: 9,
      damage: 0.75,
      reward: 1.1,
      cost: 1.4,
      desc: "Prepara aceleraciones breves.",
    },
    tank: {
      name: "Tanque",
      role: "Unidad blindada",
      color: "#FFC46B",
      hp: 3.2,
      speed: 0.6,
      radius: 18,
      damage: 1.8,
      reward: 2.3,
      cost: 3,
      desc: "Protege aliados cercanos contra disparos.",
    },
    shooter: {
      name: "Tirador",
      role: "Artillería móvil",
      color: "#B9A6FF",
      hp: 1.15,
      speed: 0.85,
      radius: 13,
      damage: 0.7,
      reward: 1.5,
      cost: 2,
      desc: "Ataca a distancia con proyectiles interceptables.",
    },
    splitter: {
      name: "Divisor",
      role: "Cápsula explosiva",
      color: "#9FE37A",
      hp: 1.6,
      speed: 0.78,
      radius: 15,
      damage: 1.1,
      reward: 1.6,
      cost: 2.4,
      desc: "Se divide en dos fragmentos al caer.",
    },
    support: {
      name: "Soporte",
      role: "Reparador",
      color: "#7FB8FF",
      hp: 1.2,
      speed: 0.72,
      radius: 13,
      damage: 0.6,
      reward: 1.6,
      cost: 2.4,
      desc: "Repara lentamente a enemigos próximos.",
    },
    fragment: {
      name: "Fragmento",
      role: "Esquirla",
      color: "#C4F2A4",
      hp: 0.28,
      speed: 1.35,
      radius: 6,
      damage: 0.32,
      reward: 0.25,
      cost: 0,
      desc: "Unidad pequeña del divisor.",
    },
    boss: {
      name: "Centinela",
      role: "Fortaleza",
      color: "#FF9A6B",
      hp: 30,
      speed: 0.7,
      radius: 27,
      damage: 2,
      reward: 10,
      cost: 0,
      desc: "Tres fases. Anuncia sus descargas antes de disparar.",
    },
  };
  N.UPGRADES = [
    {
      id: "damage",
      name: "Potencia",
      icon: "damage",
      text: "Disparos más contundentes",
      base: 34,
      growth: 1.31,
    },
    {
      id: "rate",
      name: "Cadencia",
      icon: "rate",
      text: "Menos tiempo entre disparos",
      base: 42,
      growth: 1.36,
    },
    {
      id: "armor",
      name: "Blindaje",
      icon: "armor",
      text: "Más vida máxima y actual",
      base: 38,
      growth: 1.25,
    },
    {
      id: "pulse",
      name: "Amplificador",
      icon: "pulse",
      text: "Pulso más potente y frecuente",
      base: 46,
      growth: 1.32,
    },
    {
      id: "repair",
      name: "Reparación",
      icon: "repair",
      text: "Restaura el 45% de tu vida máxima",
      base: 24,
      growth: 1,
    },
  ];
  N.RELICS = {
    pierce: {
      name: "Perforación",
      icon: "pierce",
      desc: "Cada disparo puede atravesar un objetivo adicional por nivel.",
    },
    chain: {
      name: "Arco eléctrico",
      icon: "chain",
      desc: "Salta a un enemigo próximo por nivel, con daño reducido.",
    },
    freeze: {
      name: "Pulso criogénico",
      icon: "freeze",
      desc: "El pulso ralentiza un 55% durante 3 segundos; +1 s por nivel.",
    },
    satellite: {
      name: "Satélite",
      icon: "satellite",
      desc: "Apoyo automático cada 1,4 s. Más niveles aumentan su potencia.",
    },
    shield: {
      name: "Escudo de emergencia",
      icon: "shield",
      desc: "Absorbe un golpe completo. Recarga en combate: 30 s, menos 4 s por nivel adicional.",
    },
  };
  // Iconos vectoriales propios (24 × 24). Se dibujan con currentColor para heredar el color del texto.
  N.ICONS = {
    damage:
      "M13 2 4 14h6l-1 8 9-12h-6l1-8Z",
    rate: "M3 6h8M3 12h12M3 18h8M15 6l6 6-6 6",
    armor: "M12 2 4 6v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6l-8-4Zm0 5v10",
    pulse: "M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 12h.01",
    repair: "M12 4v16M4 12h16M7 7l10 10M17 7 7 17",
    pierce: "M4 20 20 4M14 4h6v6M4 12l4 4M12 4l4 4",
    chain: "M7 3 4 13h6l-2 8 9-12h-6l2-6Z",
    freeze:
      "M12 2v20M4.9 6.5 19.1 17.5M19.1 6.5 4.9 17.5M12 2l-2.5 3M12 2l2.5 3M12 22l-2.5-3M12 22l2.5-3",
    satellite:
      "M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.9 2.9M15.5 15.5l2.9 2.9M18.4 5.6l-2.9 2.9M8.5 15.5l-2.9 2.9",
    shield: "M12 2 4 6v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6l-8-4Z",
    core: "M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 2v3M12 19v3M2 12h3M19 12h3",
    wave: "M2 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0M2 18c2-4 4-4 6 0s4 4 6 0 4-4 6 0",
    threat: "M12 3 2 21h20L12 3Zm0 7v5M12 17h.01",
    credits:
      "M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4",
    score: "M6 3h12v5a6 6 0 0 1-12 0V3ZM6 5H3v2a4 4 0 0 0 3 4M18 5h3v2a4 4 0 0 1-3 4M12 14v4M8 21h8",
    pauseIcon: "M8 5v14M16 5v14",
    play: "M7 4v16l13-8L7 4Z",
    settings:
      "M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z",
    help: "M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01",
    fullscreen: "M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5",
    close: "M6 6l12 12M18 6 6 18",
    target:
      "M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 2v4M12 18v4M2 12h4M18 12h4",
    hand: "M8 13V5a1.5 1.5 0 0 1 3 0v6V4a1.5 1.5 0 0 1 3 0v7V6a1.5 1.5 0 0 1 3 0v10a5 5 0 0 1-5 5h-1.5a5 5 0 0 1-4.1-2.1L4 14.5a1.5 1.5 0 0 1 2.4-1.8L8 15",
    history: "M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l3 2",
    rotate: "M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5",
    save: "M5 3h11l3 3v15H5V3Zm3 0v6h7V3M8 21v-7h8v7",
    check: "M4 12l5 5L20 7",
    warning: "M12 3 2 21h20L12 3Zm0 7v5M12 17h.01",
  };
  N.svg = (name, size = 18) =>
    `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${N.ICONS[name] || ""}"/></svg>`;
  N.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  N.fmt = (x) => Number(x).toLocaleString("es", { maximumFractionDigits: 0 });
  N.damage = (level) => 14 * Math.pow(1.27, level);
  N.interval = (level) => Math.max(0.075, 0.43 / Math.pow(1.16, level));
  N.pulseDamage = (s) =>
    40 * Math.pow(1.24, s.levels.pulse) * Math.pow(1.08, s.levels.damage);
  N.pulseCooldown = (level) => Math.max(8, 18 - level * 0.75);
  N.PULSE_RADIUS = 210;
  N.price = (id, s) => {
    const u = N.UPGRADES.find((x) => x.id === id);
    return id === "repair"
      ? Math.ceil(24 + s.wave * 2)
      : Math.ceil(u.base * Math.pow(u.growth, s.levels[id]));
  };
  N.forecast = (wave) =>
    wave % 5 === 0
      ? {
          name: "Centinela en aproximación",
          text: "Jefe de tres fases y escolta. Reserva el pulso para sus descargas.",
        }
      : wave < 3
        ? {
            name: "Reconocimiento",
            text: "Exploradores en el perímetro. Refuerza potencia y cadencia.",
          }
        : [
            {
              name: "Enjambre",
              text: "Predominan unidades ligeras y veloces. Vigila todos los sectores.",
            },
            {
              name: "Convoy blindado",
              text: "Los tanques protegen aliados cercanos. Prioriza amenazas.",
            },
            {
              name: "Asedio",
              text: "Los tiradores presionan a distancia. El pulso destruye proyectiles.",
            },
            {
              name: "Frente mixto",
              text: "Amenazas combinadas. Elige bien dónde concentrar el fuego.",
            },
          ][wave % 4];
})();
