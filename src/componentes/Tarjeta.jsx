// Tarjeta de cifra del Dashboard y de Metricas.
//   <Tarjeta titulo="Ganancias de hoy" valor="$0" nota="..." tono="plata" />
//
// tono: "plata" pinta el valor de verde; "tenue" lo baja de peso
// para datos que no son numeros (fechas, textos largos).
export default function Tarjeta({ titulo, valor, nota, tono = "" }) {
  return (
    <div className="tarjeta">
      <div className="titulo">{titulo}</div>
      <div className={`valor ${tono}`.trim()}>{valor}</div>
      {nota && <div className="nota">{nota}</div>}
    </div>
  );
}
