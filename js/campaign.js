/* Campaña Última luz: datos locales, independientes del motor. R-04 permanece en el refugio. */
(() => {
  const N = window.Nucleo;
  N.LITH = Object.freeze({ capacity: 100, duration: 8, recharge: 35, warning: 3, queueLimit: 4 });
  N.CAMPAIGN_BALANCE = Object.freeze({ startupSeconds: 27, transmissionSeconds: 46, linksSeconds: 36, evacuationSeconds: 72, reinforcementSeconds: 3.5, auxiliaryRadius: 24, weaponRange: 470, controllerGuardSeconds: 1.4 });
  N.CHAPTERS = [
    { id: 1, title: "DESPERTAR", sector: "Cámara principal · Reactor R-04", scenario: "reactor",
      objective: "Completa el arranque y resiste las tres oleadas.",
      win: "Arranque al 100 % y tres fases despejadas.", lose: "Integridad del reactor a cero.",
      intro: ["R-04 alimenta el último refugio de una ciudad industrial. Sus máquinas de mantenimiento han empezado a atacar los sistemas que debían proteger.",
        "LITH: Operador de emergencia identificado. Soy la inteligencia auxiliar. He aislado parte de mi red para mantener este enlace a salvo.",
        "Tú controlas la torreta de la cámara principal. Apunta y mantén clic para disparar; el pulso se activa con Espacio. En la tercera fase te guiaré para usar mi asistencia temporal."],
      outro: ["LITH: Arranque completo. El refugio vuelve a tener energía, pero la refrigeración está bajo ataque.",
        "R-04 permanece aquí. Transferiremos el control al nodo defensivo de la planta conectada. Seguimos protegiendo el mismo reactor."],
      stages: [
        ["scout","scout","scout","scout","scout"],
        ["scout","fast","scout","scout","fast","scout"],
        ["scout","fast","scout","shooter","scout","fast","scout"]
      ] },
    { id: 2, title: "BAJO PRESIÓN", sector: "Planta de refrigeración · Nodo C-02", scenario: "cooling",
      objective: "Protege el nodo y el equipo auxiliar de refrigeración.",
      win: "Tres fases completadas con ambos sistemas operativos.", lose: "Integridad del nodo o refrigeración a cero.",
      intro: ["El control se ha transferido al nodo C-02, unido a R-04 por las tuberías de refrigeración. El reactor principal sigue en el refugio.",
        "LITH: El equipo auxiliar está junto al nodo, al sureste. Verás su integridad en el objetivo. Los interceptores y los tiradores intentarán dañarlo.",
        "Sus ataques se anuncian antes de alcanzar el equipo. Puedes apuntar a cualquier amenaza desde esta torreta. Si perdemos el nodo o el equipo, debemos recuperar el checkpoint."],
      outro: ["LITH: Temperatura estable. La planta mantendrá R-04 dentro del margen seguro.",
        "Hay supervivientes fuera de la ciudad. El centro de comunicaciones conectado al refugio puede transmitir una ruta de evacuación. Quiero que nos escuchen."],
      stages: [
        ["scout","fast","scout","shooter","scout","fast"],
        ["tank","scout","shooter","fast","scout","fast","scout"],
        ["shooter","tank","fast","scout","shooter","fast","scout","scout"]
      ] },
    { id: 3, title: "LA SEÑAL", sector: "Centro de comunicaciones · Nodo T-03", scenario: "communications",
      objective: "Completa la transmisión; elimina los interferidores rosas.",
      win: "Transmisión al 100 % y tres fases despejadas.", lose: "Integridad del nodo a cero.",
      intro: ["El nodo T-03 recibe energía de R-04. Las antenas del centro pueden alcanzar a los grupos del exterior.",
        "LITH: Transmitiré la ruta mientras defiendes el enlace. Las unidades con antenas y un anillo rosa emiten interferencia: mientras exista una, la transmisión se detiene.",
        "Destruirlas restaura el avance. El tiempo de pausa o de taller no cuenta para la transmisión. No tenemos que correr a ciegas."],
      outro: ["EXTERIOR: Recibido, refugio R-04. Tenemos civiles en el corredor este. Mantengan la energía; iremos hacia su señal.",
        "LITH: Nos han respondido. Hay gente esperando esa energía. Las órdenes hostiles salen del control industrial; ahora sabemos dónde mirar."],
      stages: [
        ["support","scout","fast","scout","shooter","scout","fast"],
        ["support","tank","scout","shooter","fast","scout","support"],
        ["tank","support","shooter","splitter","scout","support","fast","scout"]
      ] },
    { id: 4, title: "PROTOCOLO ROTO", sector: "Fundición y control industrial · Nodo I-04", scenario: "foundry",
      objective: "Despeja y estabiliza los tres enlaces de control.",
      win: "Tres enlaces recuperados en orden y formación de custodia neutralizada.", lose: "Integridad del nodo a cero.",
      intro: ["Este nodo gobierna la fundición y los enlaces de control del mismo complejo R-04. Recuperaremos cada enlace desde sus terminales defensivos.",
        "LITH: He encontrado la orden original. El protocolo de contención interpreta a los evacuados como una fuga de material. Las máquinas no se rebelaron: obedecen un error.",
        "Cada fase recupera un enlace. Sus luces pasarán a azul y cortaremos una rama de la orden hostil. La última está protegida por un Centinela y su equipo de mantenimiento."],
      outro: ["LITH: Tres enlaces recuperados. Las ramas de contención se han desconectado; las luces azules confirman el cambio.",
        "El controlador exterior aún conserva la orden maestra. El corredor de evacuación necesita energía hasta que todos crucen. Voy contigo hasta el final."],
      stages: [
        ["tank","scout","shooter","fast","support","scout","fast"],
        ["support","tank","splitter","shooter","scout","fast","tank"],
        ["boss","support","tank","shooter","fast","scout"]
      ] },
    { id: 5, title: "ÚLTIMA LUZ", sector: "Nodo exterior E-05 · Corredor de evacuación", scenario: "exterior",
      objective: "Sostén la evacuación y neutraliza al controlador final.",
      win: "Evacuación al 100 %, controlador destruido y corredor despejado.", lose: "Integridad del nodo a cero.",
      intro: ["El nodo E-05 alimenta el corredor exterior desde R-04. Entre las ruinas empieza a amanecer; el reactor sigue encendido dentro del refugio.",
        "EXTERIOR: Primer grupo en marcha. Necesitamos las luces del corredor y las compuertas abiertas hasta que cruce el último civil.",
        "LITH: La evacuación avanza mientras defendemos este nodo. El controlador llegará en la tercera fase. Cierra el blindaje al cambiar de fase: observa las líneas rojas e intercepta sus descargas con el pulso. Evacuar y destruirlo son dos condiciones necesarias."],
      outro: ["EXTERIOR: Último grupo a salvo. Todas las compuertas han cerrado por nuestro lado. Gracias, R-04.",
        "LITH: Controlador neutralizado. El protocolo defectuoso ya no tiene acceso a las máquinas. R-04 permanece estable.",
        "Al principio contaba sistemas. Ahora sé a quiénes manteníamos a salvo. La ciudad vuelve a ver la luz. Operador... lo conseguimos."],
      stages: [
        ["tank","fast","shooter","splitter","support","scout","fast"],
        ["shooter","tank","support","fast","splitter","scout","fast","shooter"],
        ["boss","shooter","tank","support","fast","scout"]
      ] }
  ];
  N.LITH_DIALOGUE = {
    chapterStart: ["Enlace defensivo confirmado. Revisa el objetivo del sector.", 70, 5],
    firstEnemy: ["Máquina identificada.", 30, 18],
    dangerousAttack: ["Descarga inminente. El pulso puede interceptarla.", 90, 12],
    critical: ["Integridad crítica. Prioriza las amenazas cercanas.", 100, 18],
    objectiveDanger: ["La refrigeración está recibiendo daño. Protege el equipo.", 100, 12],
    jammerActive: ["Interferidor activo. Elimina las antenas rosas.", 90, 8],
    signalRestored: ["La transmisión vuelve a avanzar.", 75, 8],
    lithReady: ["Asistencia lista.", 80, 5],
    lithActive: ["Tomo el control. Vigila el perímetro.", 95, 1],
    lithWarning: ["Te devuelvo el control en tres segundos.", 100, 1],
    lithEnd: ["Control manual. Recuperando energía.", 100, 1],
    linkRecovered: ["Enlace recuperado. Una rama del protocolo ha quedado aislada.", 80, 3],
    heal: ["El soporte está reparando al grupo.", 60, 18],
    chapterEnd: ["Objetivo completado. Buen trabajo, operador.", 95, 3],
    over: ["Enlace perdido. Conservamos el último punto seguro.", 100, 3]
  };
})();

