// Etiqueta de estado.
//   <Chip tono="ok">Aprobado</Chip>
//   <Chip tono="mal" punto={false}>Suspendido</Chip>
//
// Tonos: ok (verde) · mal (rojo) · espera (ambar) · info (azul) · neutro.
export default function Chip({ tono = "neutro", punto = true, children }) {
  return (
    <span className={`chip chip-${tono}${punto ? " chip-punto" : ""}`}>
      {children}
    </span>
  );
}
