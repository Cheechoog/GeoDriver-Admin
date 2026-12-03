import { useEffect, useState } from "react";
import api from "../api";
import Boton from "../componentes/Boton";
import Mensaje from "../componentes/Mensaje";
import Cabeza from "../componentes/Cabeza";
import Chip from "../componentes/Chip";
import Confirmacion from "../componentes/Confirmacion";

/**
 * ════════════════════════════════════════════════════════════
 *  Mensajes al cliente — todo lo que el sistema le escribe.
 * ════════════════════════════════════════════════════════════
 *
 *  Dos familias:
 *
 *  · FIJOS: salen cuando pasa algo concreto (pidio, se perdio el
 *    servicio). Llegan del backend en una lista, no en campos
 *    sueltos, asi que si manana se agrega un tipo nuevo aparece
 *    aca solo con sembrarlo.
 *
 *  · DE ESPERA: salen a los N minutos mientras nadie toma el
 *    servicio. Se agregan y se borran.
 *
 *  POR QUE HAY VISTA PREVIA
 *  El texto lleva formato de WhatsApp y marcadores que se
 *  reemplazan al enviar. Sin verlo resuelto, uno escribe {1} y no
 *  sabe si va a salir "#77435" o "{1}" literal.
 * ════════════════════════════════════════════════════════════
 */

const EJEMPLO = { codigo: "77435", destino: "Proviteq" };

// Como se presenta cada mensaje fijo. El backend manda el tipo; si
// algun dia aparece uno que no este aca, se muestra con su tipo
// crudo en vez de desaparecer.
const FIJOS = {
  RECIBIDA: {
    t: "Cuando pide escribiendo",
    d: "Lo primero que recibe el cliente al mandar su destino por texto.",
    marcadores: ["{1} numero de servicio", "{2} destino"],
  },
  RECIBIDA_UBICACION: {
    t: "Cuando manda su ubicacion",
    d: "Cuando comparte el pin en vez de escribir el barrio. Aca no hay nombre de destino, asi que {2} sale vacio.",
    marcadores: ["{1} numero de servicio"],
  },
  EXPIRADA: {
    t: "Cuando se pierde el servicio",
    d: "Sale cuando ya nadie lo va a tomar. No se puede borrar: sin el, el cliente se queda esperando algo que no viene.",
    marcadores: ["{1} numero de servicio", "{2} destino"],
  },
};

const renderizar = (texto) =>
  (texto || "").replace(/\{1\}/g, EJEMPLO.codigo).replace(/\{2\}/g, EJEMPLO.destino);

/** Corta una linea segun el formato de WhatsApp: *negrita* y _cursiva_. */
function trozos(linea) {
  const partes = [];
  const re = /(\*[^*\n]+\*|_[^_\n]+_)/g;
  let i = 0, m;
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

function Marcadores({ lista }) {
  return (
    <div className="marcadores">
      {lista.map((m) => <code key={m}>{m}</code>)}
    </div>
  );
}

export default function Plantillas() {
  const [espera, setEspera] = useState([]);
  const [fijas, setFijas] = useState([]);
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
      // Respaldo para un backend viejo que todavia mande solo
      // `expirada` en vez de la lista.
      setFijas((d.fijas || (d.expirada ? [d.expirada] : [])).map((p) => ({ ...p })));
      setLimite(d.minutosParaExpirar || 8);
      setSucio(false);
    } catch (err) { setError(err.message); }
    finally { setCargando(false); }
  }

  useEffect(() => { cargar(); }, []);

  function cambiarEspera(idx, campo, valor) {
    setEspera((p) => p.map((f, i) => (i === idx ? { ...f, [campo]: valor } : f)));
    setSucio(true); setAviso("");
  }

  function cambiarFija(idx, campo, valor) {
    setFijas((p) => p.map((f, i) => (i === idx ? { ...f, [campo]: valor } : f)));
    setSucio(true); setAviso("");
  }

  function agregar() {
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
    if (f._nuevo) { setEspera((p) => p.filter((_, i) => i !== idx)); return; }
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
      const lote = [
        ...espera.map((p) => ({
          id: p._nuevo ? null : p.id, tipo: "ESPERA", minuto: Number(p.minuto),
          texto: p.texto, activa: p.activa, ultima: p.ultima,
        })),
        ...fijas.map((p) => ({
          id: p.id, tipo: p.tipo, texto: p.texto, activa: p.activa, ultima: false,
        })),
      ];
      const r = await api.guardarPlantillas(lote);
      setAviso(`${r.guardadas} mensaje(s) guardado(s). El proximo servicio ya sale con el texto nuevo.`);
      await cargar();
    } catch (err) { setError(err.message); }
    finally { setGuardando(false); }
  }

  if (cargando) return <div className="aviso">Cargando mensajes...</div>;

  const fueraDeTiempo = espera.filter((p) => p.activa && Number(p.minuto) >= limite);
  const cortaEn = espera.find((p) => p.activa && p.ultima);

  return (
    <div>
      <Confirmacion datos={confirmar} cerrar={() => setConfirmar(null)} />

      <Cabeza
        titulo="Mensajes al cliente"
        conteo={espera.length + fijas.length}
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
        Todo lo que el sistema le escribe al cliente en el grupo donde pidio.
        Con <code>*asterisco*</code> sale en negrita y con <code>_raya baja_</code> en
        cursiva, igual que en WhatsApp.
      </p>

      <Mensaje tono="error">{error}</Mensaje>
      <Mensaje tono="ok">{aviso}</Mensaje>

      {/* ───────── Mensajes fijos ───────── */}
      <h3 className="sub">Durante el servicio</h3>

      {fijas.length === 0 && (
        <div className="aviso">No hay mensajes fijos guardados. El bot va a usar sus textos por defecto.</div>
      )}

      {fijas.map((p, idx) => {
        const info = FIJOS[p.tipo] || { t: p.tipo, d: "", marcadores: ["{1} numero de servicio"] };
        return (
          <div className="plantilla" key={p.id ?? p.tipo} data-apagada={p.activa ? "no" : "si"}>
            <div className="plantilla-cab">
              <span className="min-fijo">{info.t}</span>
              <div className="der">
                <label className="interruptor">
                  <input type="checkbox" checked={!!p.activa}
                    onChange={(e) => cambiarFija(idx, "activa", e.target.checked)} />
                  <span>{p.activa ? "Activo" : "Apagado"}</span>
                </label>
              </div>
            </div>
            {info.d && <p className="plantilla-nota">{info.d}</p>}
            <div className="plantilla-cuerpo">
              <div>
                <Marcadores lista={info.marcadores} />
                <textarea
                  value={p.texto || ""} maxLength={1000} rows={5}
                  onChange={(e) => cambiarFija(idx, "texto", e.target.value)}
                  aria-label={`Texto de ${info.t}`}
                />
              </div>
              <Burbuja texto={p.texto} />
            </div>
          </div>
        );
      })}

      {/* ───────── Avisos de espera ───────── */}
      <h3 className="sub">Mientras espera conductor</h3>
      <p className="parrafo">
        Salen a los minutos que indiques mientras nadie toma el servicio. Antes
        el cliente no recibia nada hasta que la solicitud expiraba a los {limite} minutos.
      </p>

      {fueraDeTiempo.length > 0 && (
        <Mensaje tono="alerta">
          <b>
            {fueraDeTiempo.length === 1
              ? `El aviso del minuto ${fueraDeTiempo[0].minuto} nunca va a salir.`
              : `${fueraDeTiempo.length} avisos nunca van a salir.`}
          </b>{" "}
          La solicitud expira a los {limite} minutos, asi que a esa altura ya no esta
          esperando. Bajalos de {limite} o sube el tiempo de expiracion.
        </Mensaje>
      )}

      {cortaEn && (
        <Mensaje tono="alerta">
          El aviso del minuto <b>{cortaEn.minuto}</b> esta marcado como ultimo: despues
          de ese no sale ninguno mas, aunque haya avisos configurados mas adelante.
        </Mensaje>
      )}

      {espera.length === 0 && (
        <div className="aviso">
          No hay avisos de espera. El cliente va a quedar en silencio hasta que la
          solicitud expire.
        </div>
      )}

      {espera.map((p, idx) => (
        <div className="plantilla" key={p.id ?? `nuevo-${idx}`} data-apagada={p.activa ? "no" : "si"}>
          <div className="plantilla-cab">
            <label className="min">
              <span>Minuto</span>
              <input type="number" min="1" max="120" value={p.minuto ?? ""}
                onChange={(e) => cambiarEspera(idx, "minuto", e.target.value)}
                aria-label="A los cuantos minutos sale este aviso" />
            </label>

            {Number(p.minuto) >= limite && p.activa && <Chip tono="espera">Nunca sale</Chip>}

            <div className="der">
              <label className="interruptor">
                <input type="checkbox" checked={!!p.activa}
                  onChange={(e) => cambiarEspera(idx, "activa", e.target.checked)} />
                <span>{p.activa ? "Activo" : "Apagado"}</span>
              </label>
              <label className="interruptor" title="Despues de este no se manda ningun aviso mas">
                <input type="checkbox" checked={!!p.ultima}
                  onChange={(e) => cambiarEspera(idx, "ultima", e.target.checked)} />
                <span>Usar como ultimo</span>
              </label>
              <Boton tono="peligro" mini onClick={() => pedirBorrado(idx)}>Borrar</Boton>
            </div>
          </div>

          <div className="plantilla-cuerpo">
            <div>
              <Marcadores lista={["{1} numero de servicio", "{2} destino"]} />
              <textarea
                value={p.texto || ""} maxLength={1000} rows={4}
                onChange={(e) => cambiarEspera(idx, "texto", e.target.value)}
                aria-label={`Texto del aviso del minuto ${p.minuto}`} />
            </div>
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
    </div>
  );
}
