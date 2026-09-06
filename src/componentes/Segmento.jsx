// Selector de periodo. MapaVivo y Metricas dibujaban cada uno su
// fila de botones con estilos en linea y el mismo ternario repetido
// cinco veces para pintar el activo.
//
//   <Segmento
//     opciones={[{ v: 7, t: "7 dias" }, { v: 30, t: "30 dias" }]}
//     valor={dias}
//     alCambiar={setDias}
//   />
export default function Segmento({ opciones, valor, alCambiar, etiqueta }) {
  return (
    <div className="seg" role="group" aria-label={etiqueta}>
      {opciones.map((o) => (
        <button
          key={o.v}
          type="button"
          className={valor === o.v ? "activo" : ""}
          aria-pressed={valor === o.v}
          onClick={() => alCambiar(o.v)}
        >
          {o.t}
        </button>
      ))}
    </div>
  );
}
