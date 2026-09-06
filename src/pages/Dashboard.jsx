import { useEffect, useState } from "react";
import { api } from "../api";
import Tarjeta from "../componentes/Tarjeta";
import Mensaje from "../componentes/Mensaje";
import Cabeza from "../componentes/Cabeza";

export default function Dashboard() {
  const [negocio, setNegocio] = useState(null);
  const [flota, setFlota] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.resumenHoy().then(setNegocio).catch((e) => setError(e.message));
    api.resumenConductores().then(setFlota).catch((e) => setError(e.message));
  }, []);

  const cop = (v) => "$" + Number(v || 0).toLocaleString("es-CO");
  const dato = (v) => (v == null ? "-" : v);

  return (
    <div>
      <Cabeza titulo="Resumen" conteo={negocio?.fecha || "hoy"} />
      <Mensaje tono="error">{error}</Mensaje>

      <div className="tarjetas">
        <Tarjeta titulo="Ganancias de hoy" tono="plata"
          valor={negocio ? cop(negocio.gananciasTotales) : "-"} />
        <Tarjeta titulo="Carreras finalizadas"
          valor={dato(negocio?.carrerasFinalizadas)} />
        <Tarjeta titulo="Kilometros de hoy"
          valor={negocio ? Number(negocio.kilometrosTotales).toFixed(1) + " km" : "-"} />
        <Tarjeta titulo="Conductores registrados"
          valor={dato(flota?.totalRegistrados)}
          nota={flota ? `${flota.activos ?? 0} con acceso activo` : null} />
        <Tarjeta titulo="En linea ahora" valor={dato(flota?.enLinea)} />
      </div>

      <p className="parrafo">
        Los totales del dia se calculan sobre las carreras que los conductores
        ya sincronizaron desde la app.
      </p>
    </div>
  );
}
