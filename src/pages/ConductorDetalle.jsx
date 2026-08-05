import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function ConductorDetalle() {
  const { id } = useParams();
  const [conductor, setConductor] = useState(null);
  const [carreras, setCarreras] = useState([]);
  const [ganancias, setGanancias] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api.conductorDetalle(id).then(setConductor).catch((e) => setError(e.message));
    api.carrerasDeConductor(id).then(setCarreras).catch((e) => setError(e.message));
    api.gananciasDiariasDeConductor(id, 30).then(setGanancias).catch((e) => setError(e.message));
  }, [id]);

  const cop = (v) => (v == null ? "-" : "$" + Number(v).toLocaleString("es-CO"));
  const fyh = (f) => (f ? new Date(f).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" }) : "-");
  const diaCorto = (f) => f ? f.slice(5) : "";

  return (
    <div>
      <Link to="/panel/conductores" style={{ color: "var(--morado)", fontSize: 13 }}>&larr; Volver a conductores</Link>
      <h2 style={{ marginTop: 10 }}>
        {conductor ? conductor.nombre : "Conductor " + id}
        {conductor && <span style={{ color: "var(--gris)", fontSize: 15, fontWeight: 400 }}> — {conductor.telefono}</span>}
      </h2>
      {error && <div className="error">{error}</div>}

      {conductor && (
        <div className="tarjetas">
          <div className="tarjeta"><div className="titulo">Vehiculo</div>
            <div className="valor" style={{ fontSize: 18 }}>{conductor.placa}<br />
              <span style={{ color: "var(--gris)", fontSize: 13, fontWeight: 400 }}>{conductor.colorVehiculo} {conductor.modeloVehiculo}</span></div></div>
          <div className="tarjeta"><div className="titulo">Nivel</div>
            <div className="valor" style={{ fontSize: 20 }}>{conductor.nivel}<br />
              <span style={{ color: "var(--gris)", fontSize: 13, fontWeight: 400 }}>{conductor.puntos} pts - progreso {conductor.progresoNivel ?? 0}%</span></div></div>
          <div className="tarjeta"><div className="titulo">Carreras completadas</div>
            <div className="valor">{conductor.carrerasCompletadas}</div></div>
          <div className="tarjeta"><div className="titulo">Kilometros totales</div>
            <div className="valor">{Number(conductor.kmTotales).toFixed(1)} km</div></div>
          <div className="tarjeta"><div className="titulo">Ganancias totales</div>
            <div className="valor">{cop(conductor.gananciasTotales)}</div></div>
          <div className="tarjeta"><div className="titulo">Estado</div>
            <div className="valor" style={{ fontSize: 18 }}>
              <span className={"chip " + (conductor.activo ? "on" : "off")}>{conductor.activo ? "ACTIVO" : "SUSPENDIDO"}</span></div></div>
        </div>
      )}

      <h3 style={{ margin: "8px 0 12px" }}>Ganancias por dia (ultimos 30 dias)</h3>
      {ganancias.length === 0 ? (
        <div className="aviso">Sin carreras finalizadas en los ultimos 30 dias.</div>
      ) : (
        <div style={{ background: "var(--panel)", border: "1px solid var(--borde)", borderRadius: 14, padding: "18px 10px" }}>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={ganancias}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2E2E2E" />
              <XAxis dataKey="fecha" tickFormatter={diaCorto} stroke="#9E9E9E" fontSize={11} />
              <YAxis stroke="#9E9E9E" fontSize={11}
                     tickFormatter={(v) => "$" + (v / 1000) + "k"} />
              <Tooltip
                contentStyle={{ background: "#1E1E1E", border: "1px solid #2E2E2E", borderRadius: 10 }}
                labelStyle={{ color: "#EAEAEA" }}
                formatter={(v, nombre) => nombre === "ganancias" ? [cop(v), "Ganancias"] : [v, nombre]} />
              <Bar dataKey="ganancias" fill="#5E35B1" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <h3 style={{ margin: "24px 0 12px" }}>Historial de carreras ({carreras.length})</h3>
      {carreras.length === 0 ? (
        <div className="aviso">Este conductor no tiene carreras registradas.</div>
      ) : (
        <table>
          <thead><tr>
            <th>Orden</th><th>Recogida</th><th>Estado</th><th>Tarifa</th>
            <th>Km</th><th>Min</th><th>Pago</th><th>Creada</th><th>Finalizada</th>
          </tr></thead>
          <tbody>
            {carreras.map((c) => (
              <tr key={c.id}>
                <td>{c.numeroOrden}</td>
                <td>{c.direccionRecogida}</td>
                <td><span className={"chip " + (c.estado === "FINALIZADA" ? "on" : c.estado === "CANCELADA" ? "off" : "admin")}>{c.estado}</span></td>
                <td>{cop(c.tarifa)}</td>
                <td>{c.distanciaKm ?? "-"}</td>
                <td>{c.duracionMinutos ?? "-"}</td>
                <td>{c.metodoPago ?? "-"}</td>
                <td>{fyh(c.creadaEn)}</td>
                <td>{fyh(c.finalizadaEn)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
