// ════════════════════════════════════════════════════════════
//  Exportar una tabla a un archivo que Excel abra bien.
// ════════════════════════════════════════════════════════════
//
//  SE GENERA CSV Y NO .XLSX
//  Un .xlsx de verdad necesita una libreria (SheetJS pesa cerca de
//  un mega) para un archivo que el usuario abre, mira y cierra. El
//  CSV lo arma el navegador solo y Excel lo abre con doble clic.
//
//  LOS DOS DETALLES QUE HACEN QUE EXCEL NO LO ARRUINE
//
//  1. El BOM al principio. Sin el, Excel en Windows lee el archivo
//     como latin-1 y "Peñón" sale como "PeÃ±Ã³n". Es el motivo
//     numero uno por el que un CSV "no sirve".
//
//  2. El separador punto y coma. Excel en espanol espera ";",
//     porque la coma es el separador decimal. Con comas, toda la
//     fila cae en una sola celda.
//
//  LAS COLUMNAS SON PROPIAS, NO LAS DE LA TABLA
//  Las de la tabla devuelven JSX (un chip, un enlace) y eso no se
//  puede escribir en una celda. Cada pagina declara que valor
//  plano corresponde a cada columna.

/** Convierte un valor a texto de celda, escapando lo que haga falta. */
function celda(valor) {
  if (valor == null) return "";
  let s = String(valor);
  // Un texto que empieza con = + - @ lo interpreta Excel como
  // formula. Es ademas la via clasica de inyeccion en CSV: un
  // cliente que se llame "=1+1" no deberia ejecutar nada al abrir
  // el archivo. Se le antepone un apostrofo, que Excel no muestra.
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  if (/[";\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
  return s;
}

/**
 * Descarga las filas como CSV.
 *
 * @param {string} nombre     Base del archivo, sin extension.
 * @param {Array}  columnas   [{ t: "Titulo", v: (fila) => valor }]
 * @param {Array}  filas      Los datos.
 */
export function exportarCSV(nombre, columnas, filas) {
  const lineas = [columnas.map((c) => celda(c.t)).join(";")];
  for (const f of filas) {
    lineas.push(columnas.map((c) => celda(c.v(f))).join(";"));
  }

  const hoy = new Date().toISOString().slice(0, 10);
  const contenido = "\uFEFF" + lineas.join("\r\n");
  const blob = new Blob([contenido], { type: "text/csv;charset=utf-8;" });

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${nombre}-${hoy}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Sin esto el navegador se queda con el blob en memoria hasta
  // que se recargue la pagina.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Fecha y hora para una celda, en el formato que Excel entiende aca. */
export const fechaCelda = (f) =>
  f ? new Date(f).toLocaleString("es-CO", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  }) : "";

export const soloFecha = (f) =>
  f ? new Date(f).toLocaleDateString("es-CO", {
    day: "2-digit", month: "2-digit", year: "numeric",
  }) : "";
