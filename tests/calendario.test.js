const test = require("node:test");
const assert = require("node:assert/strict");
const Calendario = require("../calendario.js");

function duracion(inicio, fin) {
  return Calendario.calcular(inicio, new Date(fin + "T18:00:00Z")).duracion;
}

test("el modo especial empieza y termina a medianoche de Ciudad de México", () => {
  for (const [fecha, activo] of [
    ["2026-06-28T05:59:59.999Z", false],
    ["2026-06-28T06:00:00.000Z", true],
    ["2026-06-29T05:59:59.999Z", true],
    ["2026-06-29T06:00:00.000Z", false],
    ["2026-07-28T18:00:00.000Z", true],
    ["2021-07-28T05:00:00.000Z", true] // horario de verano histórico
  ]) {
    assert.equal(Calendario.calcular("", new Date(fecha)).aniversario, activo, fecha);
  }
});

test("cero días, años completos, meses y días sobrantes", () => {
  assert.deepEqual(duracion("2020-12-15", "2020-12-15"),
    { anios: 0, meses: 0, dias: 0, totalDias: 0 });
  assert.deepEqual(duracion("2020-12-15", "2022-02-14"),
    { anios: 1, meses: 1, dias: 30, totalDias: 426 });
  assert.deepEqual(duracion("2020-12-15", "2022-02-15"),
    { anios: 1, meses: 2, dias: 0, totalDias: 427 });
});

test("los meses cortos se ajustan sin perder el día original en meses posteriores", () => {
  assert.deepEqual(duracion("2020-02-29", "2021-02-28"),
    { anios: 1, meses: 0, dias: 0, totalDias: 365 });
  assert.deepEqual(duracion("2024-01-31", "2024-03-01"),
    { anios: 0, meses: 1, dias: 1, totalDias: 30 });
  assert.deepEqual(duracion("2024-01-31", "2024-03-31"),
    { anios: 0, meses: 2, dias: 0, totalDias: 60 });
});

test("una fecha vacía, inválida o futura oculta el contador", () => {
  for (const inicio of [undefined, null, "", "no", "2026-2-01", "2025-02-29", "2026-06-29"]) {
    assert.equal(duracion(inicio, "2026-06-28"), null);
  }
});

test("el cambio de día se actualiza sin recargar y se recupera al volver a la pestaña", t => {
  t.mock.timers.enable({
    apis: ["Date", "setTimeout"], now: Date.parse("2026-06-28T05:59:59.900Z")
  });
  globalThis.document = new EventTarget();
  globalThis.window = new EventTarget();
  t.after(() => {
    delete globalThis.document;
    delete globalThis.window;
  });
  const estados = [];
  const cancelar = Calendario.observar("2026-06-27", estado => estados.push(estado));
  assert.equal(estados.length, 1);
  assert.equal(estados[0].aniversario, false);
  t.mock.timers.tick(100);
  assert.equal(estados[1].aniversario, true);
  assert.equal(estados[1].duracion.totalDias, 1);

  document.hidden = true;
  document.dispatchEvent(new Event("visibilitychange"));
  t.mock.timers.tick(86400000);
  assert.equal(estados.length, 2);
  document.hidden = false;
  document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(estados[2].aniversario, false);
  assert.equal(estados[2].duracion.totalDias, 2);
  cancelar();
  document.dispatchEvent(new Event("visibilitychange"));
  t.mock.timers.tick(86400000);
  assert.equal(estados.length, 3);
});
