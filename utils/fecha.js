// Fechas en la zona horaria del gimnasio, no la del servidor.
// Railway corre en UTC: sin esto, después de las 7 p. m. en Lima "hoy" ya era mañana,
// los pagos del día no aparecían en el reporte y las membresías vencían un día antes.
const TZ = process.env.APP_TZ || 'America/Lima';

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
});

/** Fecha de hoy en la zona del gimnasio, formato YYYY-MM-DD. */
function hoy() {
  return formatter.format(new Date());
}

/** Suma (o resta) días a una fecha YYYY-MM-DD, sin depender de la zona del servidor. */
function sumarDias(iso, dias) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Number(dias));
  return d.toISOString().slice(0, 10);
}

/** Día de la semana de una fecha YYYY-MM-DD (0 = domingo). */
function diaSemana(iso) {
  return new Date(`${iso}T00:00:00Z`).getUTCDay();
}

module.exports = { TZ, hoy, sumarDias, diaSemana };
