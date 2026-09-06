import Boton from "./Boton";

// Modal de confirmacion. Reemplaza a window.confirm, que sale con
// el estilo del navegador y rompe con el resto de la interfaz.
//
// Uso:
//   const [confirmar, setConfirmar] = useState(null);
//   setConfirmar({ titulo, texto, textoAceptar, peligro, alAceptar });
//   <Confirmacion datos={confirmar} cerrar={() => setConfirmar(null)} />
//
// Los estilos en linea se fueron a componentes.css (.modal).
export default function Confirmacion({ datos, cerrar }) {
  if (!datos) return null;

  function aceptar() {
    const fn = datos.alAceptar;
    cerrar();
    if (fn) fn();
  }

  return (
    <div className="modal-fondo" onClick={cerrar}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        {datos.titulo && <h3>{datos.titulo}</h3>}
        <p>{datos.texto}</p>
        <div className="modal-botones">
          <Boton onClick={cerrar}>Cancelar</Boton>
          <Boton tono={datos.peligro ? "peligro" : "principal"} onClick={aceptar}>
            {datos.textoAceptar || "Aceptar"}
          </Boton>
        </div>
      </div>
    </div>
  );
}
