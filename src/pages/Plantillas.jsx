import { useEffect, useState } from "react";
import api from "../api";
import Boton from "../componentes/Boton";
import Mensaje from "../componentes/Mensaje";
import Cabeza from "../componentes/Cabeza";
import Chip from "../componentes/Chip";
import Confirmacion from "../componentes/Confirmacion";

/**
 * ════════════════════════════════════════════════════════════
 *  Mensajes al cliente — los textos que salen mientras espera.
 * ════════════════════════════════════════════════════════════
 *
 *  EL PROBLEMA QUE RESUELVE
 *  El cliente pedia un servicio y no recibia nada hasta que
 *  alguien lo tomaba o la solicitud expiraba a los 8 minutos. Ocho
 *  minutos de silencio en WhatsApp no se leen como "esta
 *  buscando": se leen como "no me contestaron".
 *
 *  POR QUE HAY VISTA PREVIA
 *  El texto lleva formato de WhatsApp (*negrita*, _cursiva_) y
 *  marcadores que se reemplazan al enviar. Sin ver el resultado,
 *  uno escribe {1} y no sabe si va a salir "#77435" o "{1}"
 *  literal. La vista previa muestra exactamente lo que recibe el
 *  cliente, con un servicio de ejemplo.
 * ════════════════════════════════════════════════════════════
 */

const EJEMPLO = { codigo: "77435", destino: "Proviteq" };

/** Reemplaza los marcadores igual que el backend. */
function renderizar(texto) {
  return (texto || "")
    .replace(/\{1\}/g, EJEMPLO.codigo)
    .replace(/\{2\}/g, EJEMPLO.destino);
}

/**
 * Corta una linea en trozos segun el formato de WhatsApp.
 * Solo *negrita* y _cursiva_: es lo que de verdad se usa en estos
 * mensajes, y un parser completo seria mas codigo que valor.
 */
function trozos(linea) {
  const partes = [];
  const re = /(\*[^*\n]+\*|_[^_\n]+_)/g;
  let i = 0;
  let m;
  while ((m = re.exec(linea)) !== null) {
    if (m.index > i) partes.push({ t: linea.slice(i, m.index) });
    const bruto = m[0];
    partes.push({ t: bruto.slice(1, -1), b: bruto[0] === "*", i: bruto[0] === "_" });
    i = m.index + bruto.length;
  }
  if (i < linea.length) partes.push({ t: linea.slice(i) });
  return partes;
}

function Burbuja({ texto }) {
  const lineas = renderizar(texto).split("\n");
  return (
    <div className="chat-previa">
      <div className="burbuja">
        {lineas.map((linea, n) => (
          <p key={n}>
            {linea === "" ? " " : trozos(linea).map((p, k) =>
              p.b ? <b key={k}>{p.t}</b> : p.i ? <i key={k}>{p.t}</i> : <span key={k}>{p.t}</span>
            )}
          </p>
        ))}
        <span className="hora">
          8:42 p. m.
          <svg viewBox="0 0 18 12" aria-hidden="true">
            <path d="M1 7l3.2 3.2L10.5 2M7 7l3.2 3.2L17 2" />
          </svg>
        </span>
      </div>
    </div>
  );
}

export default function Plantillas() {
  const [espera, setEspera] = useState([]);
  const [expirada, setExpirada] = useState(null);
  const [limite, setLimite] = useState(8);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [sucio, setSucio] = useState(false);
  const [confirmar, setConfirmar] = useState(null);

  async function cargar() {
    setCargando(true); setError("");
    try {
      const d = await api.plantillas();
      setEspera((d.espera || []).map((p) => ({ ...p })));
      setExpirada(d.expirada ? { ...d.expirada } : null);
      setLimite(d.minutosParaExpirar || 8);
      setSucio(false);
    } catch (err) {
      setError(err.message);
    } finally { setCargando(false); }
  }

  useEffect(() => { cargar(); }, []);

  function cambiar(idx, campo, valor) {
    setEspera((p) => p.map((f, i) => (i === idx ? { ...f, [campo]: valor } : f)));
    setSucio(true);
    setAviso("");
  }

  function agregar() {
    // Se propone el siguiente minuto libre despues del ultimo: es
    // lo que uno va a escribir de todos modos, y evita el choque
    // de minutos que el backend rechaza.
    const usados = espera.map((p) => Number(p.minuto) || 0);
    const siguiente = Math.min((usados.length ? Math.max(...usados) : 0) + 3, 120);
    setEspera((p) => [...p, {
      id: null, tipo: "ESPERA", minuto: siguiente,
      texto: "Seguimos buscando conductor para tu servicio *#{1}* hacia *{2}*.",
      activa: true, ultima: false, _nuevo: true,
    }]);
    setSucio(true);
  }

  function pedirBorrado(idx) {
    const f = espera[idx];
    if (f._nuevo) {
      setEspera((p) => p.filter((_, i) => i !== idx));
      return;
    }
    setConfirmar({
      titulo: "Borrar este aviso",
      texto: `El aviso del minuto ${f.minuto} va a desaparecer y el texto se pierde. Si solo quieres que deje de salir, desactivalo con el interruptor.`,
      textoAceptar: "Borrar",
      peligro: true,
      alAceptar: async () => {
        try {
          await api.borrarPlantilla(f.id);
          setEspera((p) => p.filter((_, i) => i !== idx));
          setAviso("Aviso borrado");
        } catch (err) { setError(err.message); }
      },
    });
  }

  async function guardar() {
    setError(""); setAviso(""); setGuardando(true);
    try {
      const lote = espera.map((p) => ({
        id: p._nuevo ? null : p.id,
        tipo: "ESPERA",
        minuto: Number(p.minuto),
        texto: p.texto,
        activa: p.activa,
        ultima: p.ultima,
      }));
      if (expirada) {
        lote.push({
          id: expirada.id, tipo: "EXPIRADA",
          texto: expirada.texto, activa: expirada.activa, ultima: false,
        });
      }
      const r = await api.guardarPlantillas(lote);
      setAviso(`${r.guardadas} mensaje(s) guardado(s). El proximo aviso ya sale con el texto nuevo.`);
      await cargar();
    } catch (err) {
      setError(err.message);
    } finally { setGuardando(false); }
  }

  if (cargando) return <div className="aviso">Cargando mensajes...</div>;

  const fueraDeTiempo = espera.filter((p) => p.activa && Number(p.minuto) >= limite);
  const cortaEn = espera.find((p) => p.activa && p.ultima);

  return (
    <div>
      <Confirmacion datos={confirmar} cerrar={() => setConfirmar(null)} />

      <Cabeza
        titulo="Mensajes al cliente"
        conteo={espera.length + (expirada ? 1 : 0)}
        acciones={
          <>
            <Boton onClick={cargar} disabled={guardando}>Descartar cambios</Boton>
            <Boton tono="principal" onClick={guardar} disabled={!sucio || guardando}>
              {guardando ? "Guardando..." : "Guardar"}
            </Boton>
          </>
        }
      />

      <p className="parrafo">
        Mientras nadie toma el servicio, el cliente recibe estos mensajes en el
        grupo donde lo pidio. Antes no recibia nada hasta que la solicitud
        expiraba a los {limite} minutos.
        {" "}Usa <code>{"{1}"}</code> para el numero del servicio y{" "}
        <code>{"{2}"}</code> para el destino. Con <code>*asterisco*</code> sale
        en negrita y con <code>_raya baja_</code> en cursiva.
      </p>

      <Mensaje tono="error">{error}</Mensaje>
      <Mensaje tono="ok">{aviso}</Mensaje>

      {fueraDeTiempo.length > 0 && (
        <Mensaje tono="alerta">
          <b>
            {fueraDeTiempo.length === 1
              ? `El aviso del minuto ${fueraDeTiempo[0].minuto} nunca va a salir.`
              : `${fueraDeTiempo.length} avisos nunca van a salir.`}
          </b>{" "}
          La solicitud expira a los {limite} minutos, asi que a esa altura ya no
          esta esperando. Bajalos de {limite} o sube el tiempo de expiracion.
        </Mensaje>
      )}

      {cortaEn && (
        <Mensaje tono="alerta">
          El aviso del minuto <b>{cortaEn.minuto}</b> esta marcado como ultimo:
          despues de ese no sale ninguno mas, aunque haya avisos configurados
          mas adelante.
        </Mensaje>
      )}

      <h3 className="sub">Mientras espera</h3>

      {espera.length === 0 && (
        <div className="aviso">
          No hay avisos de espera. El cliente va a quedar en silencio hasta que
          la solicitud expire.
        </div>
      )}

      {espera.map((p, idx) => (
        <div className="plantilla" key={p.id ?? `nuevo-${idx}`} data-apagada={p.activa ? "no" : "si"}>
          <div className="plantilla-cab">
            <label className="min">
              <span>Minuto</span>
              <input
                type="number" min="1" max="120"
                value={p.minuto ?? ""}
                onChange={(e) => cambiar(idx, "minuto", e.target.value)}
                aria-label="A los cuantos minutos sale este aviso"
              />
            </label>

            {Number(p.minuto) >= limite && p.activa && (
              <Chip tono="espera">Nunca sale</Chip>
            )}

            <div className="der">
              <label className="interruptor">
                <input type="checkbox" checked={!!p.activa}
                  onChange={(e) => cambiar(idx, "activa", e.target.checked)} />
                <span>{p.activa ? "Activo" : "Apagado"}</span>
              </label>
              <label className="interruptor"
                title="Despues de este no se manda ningun aviso mas">
                <input type="checkbox" checked={!!p.ultima}
                  onChange={(e) => cambiar(idx, "ultima", e.target.checked)} />
                <span>Usar como ultimo</span>
              </label>
              <Boton tono="peligro" mini onClick={() => pedirBorrado(idx)}>Borrar</Boton>
            </div>
          </div>

          <div className="plantilla-cuerpo">
            <textarea
              value={p.texto || ""}
              maxLength={1000}
              rows={4}
              onChange={(e) => cambiar(idx, "texto", e.target.value)}
              aria-label={`Texto del aviso del minuto ${p.minuto}`}
            />
            <Burbuja texto={p.texto} />
          </div>
        </div>
      ))}

      <div className="barra-acciones">
        <Boton onClick={agregar} disabled={espera.length >= 10}>Agregar aviso</Boton>
        <span className="cuenta">
          {espera.filter((p) => p.activa).length} activo(s) de {espera.length}
        </span>
      </div>

      <h3 className="sub">Cuando se pierde el servicio</h3>
      <p className="parrafo">
        Sale a los {limite} minutos, cuando ya nadie lo va a tomar. Este no se
        puede borrar: sin el, el cliente se queda esperando algo que ya no viene.
      </p>

      {expirada ? (
        <div className="plantilla" data-apagada={expirada.activa ? "no" : "si"}>
          <div className="plantilla-cab">
            <span className="min-fijo">Al expirar</span>
            <div className="der">
              <label className="interruptor">
                <input type="checkbox" checked={!!expirada.activa}
                  onChange={(e) => { setExpirada({ ...expirada, activa: e.target.checked }); setSucio(true); }} />
                <span>{expirada.activa ? "Activo" : "Apagado"}</span>
              </label>
            </div>
          </div>
          <div className="plantilla-cuerpo">
            <textarea
              value={expirada.texto || ""}
              maxLength={1000}
              rows={4}
              onChange={(e) => { setExpirada({ ...expirada, texto: e.target.value }); setSucio(true); }}
              aria-label="Texto del mensaje de expiracion"
            />
            <Burbuja texto={expirada.texto} />
          </div>
        </div>
      ) : (
        <div className="aviso">
          No hay mensaje de expiracion guardado. El bot va a usar su texto por
          defecto.
        </div>
      )}
    </div>
  );
}
