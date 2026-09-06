// Boton unico del panel. Antes cada pagina escribia
// className="btn-mini btn-morado" a mano: 13 veces el mismo patron.
//
//   <Boton>Actualizar</Boton>                      gris, secundario
//   <Boton tono="principal">Entrar</Boton>         verde, accion principal
//   <Boton tono="peligro" mini>Suspender</Boton>   rojo, destructivo
//   <Boton bloque>...</Boton>                      ancho completo
//
// Cualquier prop extra (onClick, disabled, type, title) pasa
// derecho al <button>.
export default function Boton({ tono = "sec", mini, bloque, className = "", children, ...resto }) {
  const clases = [
    `btn-${tono}`,
    mini ? "btn-mini" : "",
    bloque ? "btn-bloque" : "",
    className,
  ].filter(Boolean).join(" ");

  return <button className={clases} {...resto}>{children}</button>;
}
