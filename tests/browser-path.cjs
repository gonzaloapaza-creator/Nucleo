/* Navegador para las pruebas y herramientas con Playwright (solo desarrollo). Orden:
   1) NUCLEO_BROWSER_PATH, si está definida (debe apuntar a un ejecutable que exista);
   2) Microsoft Edge en su ruta de Windows;
   3) el Chromium propio de Playwright (se instala con: npx playwright install chromium). */
const fs = require("node:fs");
const EDGE = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
];
let reported = false;
function browserPath() {
  const custom = process.env.NUCLEO_BROWSER_PATH;
  if (custom && !fs.existsSync(custom)) throw new Error(`NUCLEO_BROWSER_PATH apunta a un archivo que no existe: ${custom}`);
  const found = custom || EDGE.find((p) => fs.existsSync(p));
  if (!reported) {
    reported = true;
    console.log(`Navegador: ${found || "Chromium de Playwright"}`);
  }
  return found; // undefined: Playwright usa su propio Chromium
}
module.exports = { browserPath };
