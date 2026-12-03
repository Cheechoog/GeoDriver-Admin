import { useEffect, useState } from "react";
import api from "../api";
import Tabla from "../componentes/Tabla";
import Chip from "../componentes/Chip";
import Mensaje from "../componentes/Mensaje";
import Cabeza from "../componentes/Cabeza";
import Boton from "../componentes/Boton";
import Vacio from "../componentes/Vacio";
import { exportarCSV, soloFecha } from "../exportar";

/**
 * Contactos — los pasajeros que han pedido servicio.
 *
 * No hay tabla de clientes: la lista sale de agrupar las
 * solicitudes por telefono. Cada pedido ya guarda nombre, canal,
 * destino y fecha, asi que el dato estaba completo y lo unico que
 * faltaba era mirarlo junto.
 *
 * El orden por defecto es por frecuencia y no alfabetico: lo
 * primero que uno quiere saber es quienes sostienen el negocio.
 */

const ORDENES = [
  { v: "frecuencia", t: "Los que mas piden" },
  { v: "recientes", t: "Mas recientes" },
  { v: "perdidos", t: "Mas servicios perdidos" },
  { v: "nombre", t: "Por nombre" },
];

export default function Contactos() {
  const [datos, setDatos] = useState(null);
  const [buscar, setBuscar] = useState("");
  const [orden, setOrden] = useState("frecuencia");
  const [pagina, setPagina] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [exportando, setExportando] = useState(false);
  const [error, setError] = useState("");

  // Se espera a que deje de escribir: con cada tecla seria una
  // consulta que recorre todas las solicitudes.
  useEffect(() => {
    const id = setTimeout(async () => {
      setCargando(true); setError("");
      try {
        setDatos(await api.contactos({ buscar, orden, pagina, tam: 50 }));
      } catch (e) { setError(e.message); }
      finally { setCargando(false); }
    }, buscar ? 350 : 0);
    return () => clearTimeout(id);
  }, [buscar, orden, pagina]);

  // Al cambiar la busqueda o el orden se vuelve a la primera pagina:
  // quedarse en la pagina 7 de un resultado de 2 filas muestra vacio.
  function cambiarBusqueda(v) { setBuscar(v); setPagina(0); }
  function cambiarOrden(v) { setOrden(v); setPagina(0); }

  // Columnas del archivo. Son propias y no las de la tabla porque
  // aquellas devuelven JSX (un chip, un enlace telefonico) y eso no
  // se puede escribir en una celda.
  const COLUMNAS_CSV = [
    { t: "Nombre", v: (c) => c.nombre || "" },
    { t: "Telefono", v: (c) => c.telefono },
    { t: "Canal", v: (c) => c.canal || "" },
    { t: "Pedidos", v: (c) => c.total },
    { t: "Atendidos", v: (c) => c.atendidos },
    { t: "Perdidos", v: (c) => c.perdidos },
    { t: "Cancelados", v: (c) => c.cancelados },
    { t: "Ultimo destino", v: (c) => c.ultimoDestino || "" },
    { t: "Ultimo pedido", v: (c) => soloFecha(c.ultimoPedido) },
    { t: "Cliente desde", v: (c) => soloFecha(c.primerPedido) },
  ];

  // Se exporta TODO lo que cumple el filtro, no solo la pagina que
  // se ve: un archivo con 50 de 7000 contactos no sirve para nada.
  // El tope de 40 vueltas evita un bucle infinito si el backend
  // devolviera siempre lo mismo.
  async function exportar() {
    setExportando(true); setError("");
    try {
      const todos = [];
      for (let pag = 0; pag < 40; pag++) {
        const d = await api.contactos({ buscar, orden, pagina: pag, tam: 200 });
        const lote = d.contactos || [];
        todos.push(...lote);
        if (lote.length === 0 || todos.length >= (d.total || 0)) break;
      }
      exportarCSV("contactos", COLUMNAS_CSV, todos);
    } catch (e) { setError(e.message); }
    finally { setExportando(false); }
  }

  const fecha = (f) =>
    f ? new Date(f).toLocaleDateString("es-CO", { day: "2-digit", month: "short" }) : "-";

  const columnas = [
    {
      t: "Contacto",
      r: (c) => (<>
        <b>{c.nombre || "Sin nombre"}</b>
        <span className="sec">
          <a className="tel" href={`tel:${c.telefono}`}>{c.telefono}</a>
        </span>
      </>),
    },
    { t: "Canal", r: (c) => <Chip tono="neutro" punto={false}>{c.canal || "-"}</Chip> },
    { t: "Pedidos", r: (c) => <b>{c.total}</b> },
    { t: "Atendidos", r: (c) => <b className="plata">{c.atendidos}</b> },
    {
      t: "Perdidos",
      // Se marca en rojo solo cuando hay: un cero en rojo en cada
      // fila convierte la columna en ruido y deja de avisar nada.
      r: (c) => (c.perdidos > 0 ? <b className="malo">{c.perdidos}</b> : <span className="sec">0</span>),
    },
    { t: "Ultimo destino", r: (c) => c.ultimoDestino || <span className="sec">-</span> },
    { t: "Ultimo pedido", r: (c) => fecha(c.ultimoPedido) },
    { t: "Cliente desde", r: (c) => fecha(c.primerPedido) },
  ];

  if (cargando && !datos) return <div className="aviso">Cargando contactos...</div>;

  const lista = datos?.contactos ?? [];

  return (
    <div>
      <Cabeza
        titulo="Contactos"
        conteo={datos?.total}
        acciones={
          <Boton onClick={exportar} disabled={exportando || !datos?.total}>
            {exportando ? "Preparando..." : "Exportar a Excel"}
          </Boton>
        }
      />
      <p className="parrafo">
        Los pasajeros que han pedido servicio por el bot. No hay registro
        aparte: esto sale de agrupar las solicitudes, asi que siempre dice
        lo mismo que la operacion.
      </p>

      <Mensaje tono="error">{error}</Mensaje>

      {datos && (
        <div className="tiras">
          <div className="tira">
            <span>Contactos</span>
            <b>{datos.total?.toLocaleString("es-CO")}</b>
          </div>
          <div className="tira">
            <span>Pedidos en total</span>
            <b>{datos.pedidosTotales?.toLocaleString("es-CO")}</b>
          </div>
          <div className="tira">
            <span>Volvieron a pedir</span>
            <b className="plata">{datos.recurrentes?.toLocaleString("es-CO")}</b>
          </div>
          <div className="tira">
            <span>Servicios perdidos</span>
            <b className={datos.perdidosTotales > 0 ? "malo" : ""}>
              {datos.perdidosTotales?.toLocaleString("es-CO")}
            </b>
          </div>
        </div>
      )}

      <div className="barra-acciones">
        <input
          className="buscador"
          value={buscar}
          onChange={(e) => cambiarBusqueda(e.target.value)}
          placeholder="Buscar por nombre o telefono..."
          aria-label="Buscar contacto"
        />
        <select value={orden} onChange={(e) => cambiarOrden(e.target.value)} aria-label="Orden">
          {ORDENES.map((o) => <option key={o.v} value={o.v}>{o.t}</option>)}
        </select>
        {cargando && <span className="cuenta">Buscando...</span>}
      </div>

      {lista.length === 0 && !error ? (
        <Vacio
          titulo={buscar ? "Sin resultados" : "Todavia no hay contactos"}
          texto={buscar
            ? "Probá con otro nombre o con el telefono completo."
            : "Aparecen aca apenas un cliente pida su primer servicio por el bot."}
        />
      ) : (
        <>
          <Tabla columnas={columnas} filas={lista} clave={(c) => c.telefono} />

          {datos?.paginas > 1 && (
            <div className="paginador">
              <Boton mini disabled={pagina === 0} onClick={() => setPagina((p) => p - 1)}>
                Anterior
              </Boton>
              <span className="cuenta">Pagina {pagina + 1} de {datos.paginas}</span>
              <Boton mini disabled={pagina + 1 >= datos.paginas} onClick={() => setPagina((p) => p + 1)}>
                Siguiente
              </Boton>
            </div>
          )}
        </>
      )}
    </div>
  );
}
