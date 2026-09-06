// Caja de un grafico: titulo, marco y estado vacio en un solo lugar.
// Metricas repetia el mismo div con borde y padding tres veces.
//
//   <Grafico titulo="Tendencia de ingresos" hayDatos={tendencia.length > 0}>
//     <ResponsiveContainer>...</ResponsiveContainer>
//   </Grafico>
export default function Grafico({ titulo, nota, hayDatos = true, vacio, children }) {
  return (
    <section className="grafico-bloque">
      <h3>{titulo}</h3>
      {nota && <p className="parrafo">{nota}</p>}
      {hayDatos
        ? <div className="grafico">{children}</div>
        : <div className="aviso">{vacio || "Sin datos en el periodo."}</div>}
    </section>
  );
}
