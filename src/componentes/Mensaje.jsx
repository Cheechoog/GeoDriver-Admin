// Mensajes de error, exito y alerta.
// Antes cada pagina se dibujaba el suyo con estilos en linea y un
// verde o un amarillo distinto cada vez.
//
//   <Mensaje tono="error">{error}</Mensaje>
//   <Mensaje tono="alerta" accion={<Boton mini>Marcar</Boton>}>...</Mensaje>
//
// Si no hay contenido no dibuja nada, asi la pagina puede escribir
// <Mensaje tono="error">{error}</Mensaje> sin el && de siempre.
export default function Mensaje({ tono = "error", accion, children }) {
  if (!children) return null;
  return (
    <div className={`mensaje mensaje-${tono}`}>
      <span>{children}</span>
      {accion}
    </div>
  );
}
