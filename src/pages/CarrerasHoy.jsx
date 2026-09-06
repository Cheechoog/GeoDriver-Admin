import { useEffect, useState } from "react";
import { api } from "../api";
import Tabla from "../componentes/Tabla";
import Chip from "../componentes/Chip";
import Mensaje from "../componentes/Mensaje";
import Cabeza from "../componentes/Cabeza";
import Vacio from "../componentes/Vacio";

export default function CarrerasHoy() {
  const [lista, setLista] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api.carrerasHoy().then(setLista).catch((e) => setError(e.message));
  }, []);

  const cop = (v) => (v == null ? "-" : "$" + Number(v).toLocaleString("es-CO"));
  const hora = (f) =>
    f ? new Date(f).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" }) : "-";

  const tonoEstado = (e) =>
    e === "FINALIZADA" ? "ok" : e === "CANCELADA" ? "mal" : "info";

  const columnas = [
    { t: "Orden",     r: (c) => c.numeroOrden },
    { t: "Conductor", r: (c) => c.conductorId },
    { t: "Recogida",  r: (c) => c.direccionRecogida },
    { t: "Estado",    r: (c) => <Chip tono={tonoEstado(c.estado)}>{c.estado}</Chip> },
    { t: "Tarifa",    r: (c) => cop(c.tarifa) },
    { t: "Km",        r: (c) => c.distanciaKm ?? "-" },
    { t: "Min",       r: (c) => c.duracionMinutos ?? "-" },
    { t: "Creada",    r: (c) => hora(c.creadaEn) },
    { t: "Finalizada",r: (c) => hora(c.finalizadaEn) },
  ];

  return (
    <div>
      <Cabeza titulo="Carreras de hoy" conteo={lista.length} />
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
