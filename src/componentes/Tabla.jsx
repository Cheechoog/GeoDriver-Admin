// Tabla del panel.
//
// El problema que resuelve: en celular la tabla se convierte en
// tarjetas y cada celda necesita data-label para mostrar de que
// columna es. A mano eran 28 celdas repartidas en 5 paginas, cada
// una con su atributo escrito aparte. Aca las columnas se declaran
// una sola vez y el componente le pone el data-label a cada celda.
//
//   <Tabla
//     columnas={[
//       { t: "Grupo",   r: (g) => g.nombre },
//       { t: "Empresa", r: (g) => nombreEmpresa(g.empresaId) },
//     ]}
//     filas={grupos}
//     clave={(g) => g.chatId}
//   />
//
// Cada columna es { t: titulo, r: funcion que dibuja la celda }.
// Opcional: ancho (px) para columnas angostas como el checkbox.
export default function Tabla({ columnas, filas, clave, vacio = "Sin datos." }) {
  if (!filas || filas.length === 0) {
    return <div className="aviso">{vacio}</div>;
  }

  return (
    <div className="tabla-caja">
      <table>
        <thead>
          <tr>
            {columnas.map((c, i) => (
              <th key={i} style={c.ancho ? { width: c.ancho } : undefined}>{c.t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila, f) => (
            <tr key={clave ? clave(fila) : f}>
              {columnas.map((c, i) => (
                <td key={i} data-label={c.t}>{c.r(fila)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
