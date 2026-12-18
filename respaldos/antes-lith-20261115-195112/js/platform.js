/* Capacidades opcionales: todos los errores degradan a juego normal. */
(() => {
  class Platform {
    constructor(
      shell,
      prefs,
      { notify, onResize, onFocusLost, onFullscreen } = {},
    ) {
      this.shell = shell;
      this.p = prefs;
      this.notify = notify || (() => {});
      this.onResize = onResize || (() => {});
      this.onFocusLost = onFocusLost || (() => {});
      this.onFullscreen = onFullscreen || (() => {});
      this.wantedWake = false;
      this.wake = null;
      this.wakePending = false;
      this.installPrompt = null;
      this.registration = null;
      this.gamepadPrevious = [];
      this.orientation = innerWidth > innerHeight;
      document.addEventListener("fullscreenchange", () => {
        this.onFullscreen(!!document.fullscreenElement);
        if (!document.fullscreenElement) {
          try {
            screen.orientation?.unlock?.();
          } catch {}
        }
        this.resize();
      });
      window.addEventListener("resize", () => this.resize());
      window.visualViewport?.addEventListener("resize", () => this.resize());
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          this.onFocusLost();
          this.releaseWake();
        } else this.syncWake();
      });
      window.addEventListener("blur", () => this.onFocusLost());
      window.addEventListener("beforeinstallprompt", (event) => {
        event.preventDefault();
        this.installPrompt = event;
        document.getElementById("install").hidden = false;
      });
      window.addEventListener("appinstalled", () => {
        this.installPrompt = null;
        document.getElementById("install").hidden = true;
        this.notify("Juego instalado.");
      });
    }
    resize() {
      const landscape = innerWidth > innerHeight;
      if (landscape !== this.orientation) {
        this.orientation = landscape;
        this.onFocusLost();
      }
      document.documentElement.style.setProperty("--vh", `${innerHeight}px`);
      this.onResize();
    }
    async fullscreen() {
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          this.notify(
            "Usa la opción del navegador para salir de pantalla completa.",
          );
        }
        return;
      }
      if (!this.shell.requestFullscreen) {
        this.notify(
          "Este navegador no permite pantalla completa aquí. Puedes girar el teléfono o instalar el juego si está disponible.",
        );
        return;
      }
      try {
        await this.shell.requestFullscreen();
        if (
          matchMedia("(pointer: coarse)").matches &&
          screen.orientation?.lock
        ) {
          try {
            await screen.orientation.lock("landscape");
          } catch {
            this.notify(
              "Pantalla completa activa. Gira el teléfono si deseas jugar en horizontal.",
            );
          }
        }
      } catch {
        this.notify(
          "No se pudo activar pantalla completa. El juego sigue disponible en esta vista.",
        );
      }
    }
    async syncWake() {
      if (!this.wantedWake || !this.p.wakeLock || document.hidden) {
        this.releaseWake();
        return;
      }
      if (
        this.wake ||
        this.wakePending ||
        !navigator.wakeLock ||
        !window.isSecureContext
      )
        return;
      this.wakePending = true;
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (!this.wantedWake || !this.p.wakeLock || document.hidden) {
          await lock.release();
          return;
        }
        this.wake = lock;
        lock.addEventListener("release", () => {
          if (this.wake === lock) this.wake = null;
        });
      } catch {
        /* Opcional: un fallo nunca interrumpe la partida. */
      } finally {
        this.wakePending = false;
      }
    }
    releaseWake() {
      const lock = this.wake;
      this.wake = null;
      if (lock) lock.release().catch(() => {});
    }
    combat(active) {
      this.wantedWake = active;
      this.syncWake();
    }
    async install() {
      if (!this.installPrompt) return;
      const p = this.installPrompt;
      this.installPrompt = null;
      document.getElementById("install").hidden = true;
      try {
        await p.prompt();
        await p.userChoice;
      } catch {
        this.notify(
          "Puedes instalarlo desde el menú de tu navegador, si ofrece esa opción.",
        );
      }
    }
    async registerOffline() {
      // Evita que el caché interfiera con Live Server. ?offline=1 permite probarlo localmente.
      const local = ["localhost", "127.0.0.1", "[::1]"].includes(
        location.hostname,
      );
      if (
        !("serviceWorker" in navigator) ||
        !window.isSecureContext ||
        location.protocol === "file:" ||
        (local && !new URLSearchParams(location.search).has("offline"))
      )
        return;
      try {
        this.registration = await navigator.serviceWorker.register("sw.js");
        const show = () => {
          if (this.registration.waiting)
            document.getElementById("updateApp").hidden = false;
        };
        show();
        this.registration.addEventListener("updatefound", () => {
          const worker = this.registration.installing;
          worker?.addEventListener("statechange", () => {
            if (
              worker.state === "installed" &&
              navigator.serviceWorker.controller
            )
              show();
          });
        });
        let refreshing = false;
        navigator.serviceWorker.addEventListener("controllerchange", () => {
          if (this.requestedUpdate && !refreshing) {
            refreshing = true;
            location.reload();
          }
        });
      } catch {
        this.notify(
          "No se pudo preparar el modo offline. Puedes seguir jugando.",
        );
      }
    }
    update() {
      if (this.registration?.waiting) {
        this.requestedUpdate = true;
        this.registration.waiting.postMessage({ type: "ACTIVATE_UPDATE" });
      }
    }
    gamepad() {
      let pad = null;
      try {
        pad = Array.from(navigator.getGamepads?.() || []).find(
          (p) => p?.connected && p.mapping === "standard",
        );
      } catch {}
      if (!pad) {
        this.gamepadPrevious = [];
        return null;
      }
      const buttons = pad.buttons.map((b) => b.pressed),
        pressed = (i) => buttons[i] && !this.gamepadPrevious[i];
      const result = {
        x: pad.axes[2] || 0,
        y: pad.axes[3] || 0,
        fire: buttons[7],
        pulse: pressed(0),
        aim: pressed(3),
        pause: pressed(9),
      };
      this.gamepadPrevious = buttons;
      return result;
    }
  }
  window.Nucleo.Platform = Platform;
})();
