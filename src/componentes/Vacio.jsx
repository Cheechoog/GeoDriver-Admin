// Pantalla vacia.
// Un estado vacio no es un error: es el momento de decirle a la
// persona que sigue. Por eso lleva titulo, explicacion y, cuando
// tiene sentido, un boton.
//
//   <Vacio titulo="Todavia no hay carreras hoy"
//          texto="Aparecen apenas un conductor cierre la primera."
//          accion={<Boton onClick={...}>Ver el mes</Boton>} />
export default function Vacio({ titulo, texto, accion }) {
  return (
    <div className="vacio">
      <h3>{titulo}</h3>
      {texto && <p>{texto}</p>}
      {accion}
    </div>
  );
}
