import { useEffect, useState } from "react";
import { api } from "../api";
import Tabla from "../componentes/Tabla";
import Chip from "../componentes/Chip";
import Mensaje from "../componentes/Mensaje";
import Cabeza from "../componentes/Cabeza";
import Vacio from "../componentes/Vacio";
import Boton from "../componentes/Boton";

/**
 * Carreras del dia.
 *
 * Antes la columna "Conductor" mostraba un numero —el conductorId
 * crudo— y del cliente no habia ni rastro, aunque su nombre se
 * guardaba desde siempre. Para saber de quien era una carrera habia
 * que irse a otra pantalla a buscar el id a mano.
 *
 * Ahora el backend resuelve el nombre del conductor y, cuando la
 * carrera nacio en el bot, trae tambien el telefono del cliente y el
 * destino que pidio.
 */
export default function CarrerasHoy() {
  const [lista, setLista] = useState([]);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);

  async function cargar() {
    setCargando(true); setError("");
    try { setLista(await api.carrerasHoy()); }
    catch (e) { setError(e.message); }
    finally { setCargando(false); }
  }

  useEffect(() => { cargar(); }, []);

  const cop = (v) => (v == null ? "-" : "$" + Number(v).toLocaleString("es-CO"));
  const hora = (f) =>
    f ? new Date(f).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" }) : "-";

  const tonoEstado = (e) =>
    e === "FINALIZADA" ? "ok" : e === "CANCELADA" ? "mal" : "info";

  // El telefono se muestra como enlace: un despachador que ve una
  // carrera rara lo que quiere es llamar, no copiar el numero.
  const tel = (numero) =>
    numero ? <a className="tel" href={`tel:${numero}`}>{numero}</a> : null;

  const columnas = [
    { t: "Orden", r: (c) => (
        <>
          <b>{c.numeroOrden}</b>
          {c.codigoSolicitud && <span className="sec">#{c.codigoSolicitud}</span>}
        </>
      ) },
    {
      t: "Conductor",
      r: (c) => (c.conductorNombre
        ? (<>
            <b>{c.conductorNombre}</b>
            <span className="sec">
              {[c.conductorPlaca, c.conductorColor].filter(Boolean).join(" · ") || `id ${c.conductorId}`}
            </span>
          </>)
        // Si el otro microservicio no respondio, la fila sale igual
        // con el id: una tabla incompleta sirve, una que no carga no.
        : <span className="sec">id {c.conductorId ?? "-"}</span>),
    },
    {
      t: "Cliente",
      r: (c) => (c.nombreUsuario || c.clienteTelefono
        ? (<>
            <b>{c.nombreUsuario || "Sin nombre"}</b>
            {c.clienteTelefono && <span className="sec">{tel(c.clienteTelefono)}</span>}
          </>)
        : <span className="sec">-</span>),
    },
    {
      t: "Ruta",
      r: (c) => (<>
        <b>{c.direccionRecogida || "-"}</b>
        {c.destino && <span className="sec">hacia {c.destino}</span>}
      </>),
    },
    { t: "Estado", r: (c) => <Chip tono={tonoEstado(c.estado)}>{c.estado}</Chip> },
    { t: "Tarifa", r: (c) => <b className="plata">{cop(c.tarifa)}</b> },
    { t: "Km", r: (c) => (c.distanciaKm != null ? Number(c.distanciaKm).toFixed(1) : "-") },
    { t: "Min", r: (c) => c.duracionMinutos ?? "-" },
    { t: "Creada", r: (c) => hora(c.creadaEn) },
    { t: "Finalizada", r: (c) => hora(c.finalizadaEn) },
  ];

  if (cargando) return <div className="aviso">Cargando carreras...</div>;

  return (
    <div>
      <Cabeza
        titulo="Carreras de hoy"
        conteo={lista.length}
        acciones={<Boton onClick={cargar}>Actualizar</Boton>}
      />
      <Mensaje tono="error">{error}</Mensaje>

      {lista.length === 0 && !error ? (
        <Vacio
          titulo="Todavia no hay carreras hoy"
          texto="Aparecen aca apenas un conductor cierre la primera desde la app."
        />
      ) : (
        <Tabla columnas={columnas} filas={lista} clave={(c) => c.id} />
      )}
    </div>
  );
}
