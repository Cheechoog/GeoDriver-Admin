// Encabezado de seccion: titulo, conteo y acciones a la derecha.
// Las 7 paginas lo dibujaban distinto, algunas con <h2> suelto y
// otras con un flex en linea.
//
//   <Cabeza titulo="Conductores" conteo={9}
//           acciones={<Boton onClick={cargar}>Actualizar</Boton>} />
export default function Cabeza({ titulo, conteo, acciones }) {
  return (
    <div className="cabeza">
      <h2>{titulo}</h2>
      {conteo != null && <span className="conteo">{conteo}</span>}
      {acciones && <div className="der">{acciones}</div>}
    </div>
  );
}
