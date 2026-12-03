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
    acento:   token("--acento", "#D9B45B"),
    info:     token("--info", "#8FB0D4"),
    peligro:  token("--peligro", "#FF7A85"),
    alerta:   token("--alerta", "#E2883A"),
    texto:    token("--texto", "#ECEEF1"),
    medio:    token("--texto-medio", "#9AA1AA"),
    tenue:    token("--texto-tenue", "#7B828B"),
    linea:    token("--linea", "#262B33"),
    superficie: token("--superficie", "#1A1E24"),
    tinta:    token("--tinta", "#0E1013"),
    dinero:   token("--verde", "#3FBF86"),
    calor: [
      token("--calor-1", "#2B1B6B"),
      token("--calor-2", "#6B3FA0"),
      token("--calor-3", "#E0455A"),
      token("--calor-4", "#FB8C00"),
      token("--calor-5", "#FFEB3B"),
    ],
  };
}
