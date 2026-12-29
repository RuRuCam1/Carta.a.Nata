/* Fechas civiles de Ciudad de México, independientes del reloj local del dispositivo. */
const Calendario = (() => {
  "use strict";

  const DIA = 86400000;
  const reloj = new Intl.DateTimeFormat("es-MX", {
    timeZone: "America/Mexico_City",
    year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23"
  });

  // Representar las horas locales como componentes UTC evita aplicar la zona
  // del dispositivo o contar días de 23 o 25 horas al restar dos fechas.
  function horaMexico(instante) {
    const p = {};
    for (const parte of reloj.formatToParts(instante)) {
      if (parte.type !== "literal") p[parte.type] = Number(parte.value);
    }
    return new Date(Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second));
  }

  function sumarMeses(inicio, cantidad) {
    // Si el día original no existe en el mes de destino, usar su último día.
    const fecha = new Date(inicio);
    fecha.setUTCMonth(inicio.getUTCMonth() + cantidad + 1, 0);
    fecha.setUTCDate(Math.min(inicio.getUTCDate(), fecha.getUTCDate()));
    return fecha;
  }

  function duracionDesde(iso, hoy) {
    if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    const inicio = new Date(iso + "T00:00:00Z");
    if (isNaN(inicio.getTime()) || inicio.toISOString().slice(0, 10) !== iso || inicio > hoy) {
      return null;
    }

    let meses = (hoy.getUTCFullYear() - inicio.getUTCFullYear()) * 12
      + hoy.getUTCMonth() - inicio.getUTCMonth();
    if (sumarMeses(inicio, meses) > hoy) meses--;
    return {
      anios: Math.floor(meses / 12),
      meses: meses % 12,
      dias: (hoy - sumarMeses(inicio, meses)) / DIA,
      totalDias: (hoy - inicio) / DIA
    };
  }

  function calcular(fechaInicioISO, ahora = new Date()) {
    const hoy = horaMexico(ahora);
    hoy.setUTCHours(0, 0, 0, 0);
    return {
      aniversario: hoy.getUTCDate() === 28,
      duracion: duracionDesde(fechaInicioISO, hoy)
    };
  }

  function proximaMedianoche(ahora) {
    const manana = horaMexico(ahora).setUTCHours(24, 0, 0, 0);
    // Consultar el desfase de mañana por si el de hoy cambia antes de medianoche.
    const mediodiaUTC = manana + DIA / 2;
    const desfase = mediodiaUTC - horaMexico(mediodiaUTC).getTime();
    return manana + desfase;
  }

  function observar(fechaInicioISO, callback) {
    let alarma;
    function actualizar() {
      clearTimeout(alarma);
      const ahora = new Date();
      if (!document.hidden) {
        alarma = setTimeout(actualizar, proximaMedianoche(ahora) - ahora);
      }
      callback(calcular(fechaInicioISO, ahora));
    }
    function alCambiarVisibilidad() {
      if (document.hidden) clearTimeout(alarma);
      else actualizar();
    }
    function alRestaurar(evento) {
      if (evento.persisted) alCambiarVisibilidad();
    }
    document.addEventListener("visibilitychange", alCambiarVisibilidad);
    window.addEventListener("pageshow", alRestaurar);
    actualizar();
    return () => {
      clearTimeout(alarma);
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
      window.removeEventListener("pageshow", alRestaurar);
    };
  }

  return { calcular, observar };
})();

if (typeof module !== "undefined") module.exports = Calendario;
