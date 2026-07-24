import { useEffect, useState } from "react";
import { api } from "../api";

export default function Dashboard() {
  const [negocio, setNegocio] = useState(null);
  const [flota, setFlota] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.resumenHoy().then(setNegocio).catch((e) => setError(e.message));
    api.resumenConductores().then(setFlota).catch((e) => setError(e.message));
  }, []);

  const cop = (v) => "$" + Number(v || 0).toLocaleString("es-CO");

  return (
    <div>
      <h2>Dashboard - {negocio?.fecha || "hoy"}</h2>
      {error && <div className="error">{error}</div>}
      <div className="tarjetas">
        <div className="tarjeta"><div className="titulo">Carreras finalizadas hoy</div>
          <div className="valor">{negocio?.carrerasFinalizadas ?? "-"}</div></div>
        <div className="tarjeta"><div className="titulo">Ganancias de hoy</div>
          <div className="valor">{negocio ? cop(negocio.gananciasTotales) : "-"}</div></div>
        <div className="tarjeta"><div className="titulo">Kilometros de hoy</div>
          <div className="valor">{negocio ? Number(negocio.kilometrosTotales).toFixed(1) + " km" : "-"}</div></div>
        <div className="tarjeta"><div className="titulo">Conductores registrados</div>
          <div className="valor">{flota?.totalRegistrados ?? "-"}</div></div>
        <div className="tarjeta"><div className="titulo">Activos</div>
          <div className="valor">{flota?.activos ?? "-"}</div></div>
        <div className="tarjeta"><div className="titulo">En linea</div>
          <div className="valor">{flota?.enLinea ?? "-"}</div></div>
      </div>
      <p style={{ color: "var(--gris)", fontSize: 13 }}>
        Los totales del dia se calculan sobre las carreras sincronizadas por los conductores.
      </p>
    </div>
  );
}
