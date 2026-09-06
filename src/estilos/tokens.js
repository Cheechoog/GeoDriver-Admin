// Recharts y Leaflet no entienden var(--acento): exigen un color
// en JavaScript. En vez de copiar los hex en un segundo archivo (que
// es justo la duplicacion que queremos evitar), se leen en vivo del
// :root de tokens.css. Sigue habiendo UNA sola fuente de color.
//
//   const c = tokens();
//   <Bar fill={c.acento} />
//
// Se lee bajo demanda, no al importar el modulo, porque al importar
// el CSS puede no haber cargado todavia.
export function token(nombre, respaldo = "") {
  if (typeof document === "undefined") return respaldo;
  const v = getComputedStyle(document.documentElement).getPropertyValue(nombre);
  return (v || "").trim() || respaldo;
}

export function tokens() {
  return {
    acento:   token("--acento", "#02E685"),
    info:     token("--info", "#3A5BFF"),
    peligro:  token("--peligro", "#E03E52"),
    alerta:   token("--alerta", "#FFB524"),
    texto:    token("--texto", "#EDF1FA"),
    medio:    token("--texto-medio", "#9AA6C6"),
    tenue:    token("--texto-tenue", "#66739A"),
    linea:    token("--linea", "#222D52"),
    superficie: token("--superficie", "#0F1630"),
    tinta:    token("--tinta", "#070C1E"),
    calor: [
      token("--calor-1", "#2B1B6B"),
      token("--calor-2", "#6B3FA0"),
      token("--calor-3", "#E0455A"),
      token("--calor-4", "#FB8C00"),
      token("--calor-5", "#FFEB3B"),
    ],
  };
}
