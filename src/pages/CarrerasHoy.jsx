import { useEffect, useState } from "react";
import { api } from "../api";

export default function CarrerasHoy() {
  const [lista, setLista] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => { api.carrerasHoy().then(setLista).catch((e) => setError(e.message)); }, []);

  const cop = (v) => (v == null ? "-" : "$" + Number(v).toLocaleString("es-CO"));
  const hora = (f) => (f ? new Date(f).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" }) : "-");

  return (
    <div>
      <h2>Carreras de hoy ({lista.length})</h2>
      {error && <div className="error">{error}</div>}
      {lista.length === 0 && !error && <div className="aviso">Sin carreras registradas hoy todavia.</div>}
      {lista.length > 0 && (
        <table>
          <thead><tr>
            <th>Orden</th><th>Conductor ID</th><th>Recogida</th><th>Estado</th>
            <th>Tarifa</th><th>Km</th><th>Min</th><th>Creada</th><th>Finalizada</th>
          </tr></thead>
          <tbody>
            {lista.map((c) => (
              <tr key={c.id}>
                <td>{c.numeroOrden}</td>
                <td>{c.conductorId}</td>
                <td>{c.direccionRecogida}</td>
                <td><span className={"chip " + (c.estado === "FINALIZADA" ? "on" : c.estado === "CANCELADA" ? "off" : "admin")}>{c.estado}</span></td>
                <td>{cop(c.tarifa)}</td>
                <td>{c.distanciaKm ?? "-"}</td>
                <td>{c.duracionMinutos ?? "-"}</td>
                <td>{hora(c.creadaEn)}</td>
                <td>{hora(c.finalizadaEn)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
