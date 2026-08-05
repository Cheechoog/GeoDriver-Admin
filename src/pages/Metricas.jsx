import { useEffect, useState } from "react";
import { api } from "../api";
import {
  BarChart, Bar, AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid
} from "recharts";

export default function Metricas() {
  const [dias, setDias] = useState(30);
  const [totales, setTotales] = useState(null);
  const [tendencia, setTendencia] = useState([]);
  const [horas, setHoras] = useState([]);
  const [barrios, setBarrios] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    api.metricasTotales(dias).then(setTotales).catch((e) => setError(e.message));
    api.gananciasDiariasGlobal(dias).then(setTendencia).catch((e) => setError(e.message));
    api.metricasHorasPico(dias).then(setHoras).catch((e) => setError(e.message));
    api.metricasBarrios(dias).then(setBarrios).catch((e) => setError(e.message));
  }, [dias]);

  const cop = (v) => "$" + Number(v || 0).toLocaleString("es-CO", { maximumFractionDigits: 0 });
  const diaCorto = (f) => (f ? f.slice(5) : "");
  const horaLabel = (h) => String(h).padStart(2, "0") + "h";

  const botonPeriodo = (n, txt) => (
    <button
      onClick={() => setDias(n)}
      style={{
        padding: "7px 16px", marginRight: 8, fontSize: 13,
        background: dias === n ? "var(--morado)" : "var(--panel)",
        color: dias === n ? "white" : "var(--gris)",
        border: "1px solid var(--borde)",
      }}>
      {txt}
    </button>
  );

  return (
    <div>
      <h2>Métricas del negocio</h2>
      <div style={{ marginBottom: 20 }}>
        {botonPeriodo(7, "7 días")}
        {botonPeriodo(30, "30 días")}
        {botonPeriodo(90, "90 días")}
      </div>
      {error && <div className="error">{error}</div>}

      {/* Tarjetas de totales */}
      <div className="tarjetas">
        <div className="tarjeta"><div className="titulo">Facturado ({dias} días)</div>
          <div className="valor">{totales ? cop(totales.facturado) : "-"}</div></div>
        <div className="tarjeta"><div className="titulo">Carreras completadas</div>
          <div className="valor">{totales?.carreras ?? "-"}</div></div>
        <div className="tarjeta"><div className="titulo">Ticket promedio</div>
          <div className="valor">{totales ? cop(totales.ticketPromedio) : "-"}</div></div>
        <div className="tarjeta"><div className="titulo">Kilómetros totales</div>
          <div className="valor">{totales ? Number(totales.kmTotales).toFixed(1) + " km" : "-"}</div></div>
      </div>

      {/* Tendencia de ingresos */}
      <h3 style={{ margin: "8px 0 12px" }}>Tendencia de ingresos</h3>
      {tendencia.length === 0 ? (
        <div className="aviso">Sin datos en el período.</div>
      ) : (
        <div style={{ background: "var(--panel)", border: "1px solid var(--borde)", borderRadius: 14, padding: "18px 10px", marginBottom: 24 }}>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={tendencia}>
              <defs>
                <linearGradient id="gradMorado" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5E35B1" stopOpacity={0.7} />
                  <stop offset="100%" stopColor="#5E35B1" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2E2E2E" />
              <XAxis dataKey="fecha" tickFormatter={diaCorto} stroke="#9E9E9E" fontSize={11} />
              <YAxis stroke="#9E9E9E" fontSize={11} tickFormatter={(v) => "$" + v / 1000 + "k"} />
              <Tooltip
                contentStyle={{ background: "#1E1E1E", border: "1px solid #2E2E2E", borderRadius: 10 }}
                labelStyle={{ color: "#EAEAEA" }}
                formatter={(v) => [cop(v), "Ingresos"]} />
              <Area type="monotone" dataKey="ganancias" stroke="#7B6EF6" strokeWidth={2} fill="url(#gradMorado)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Horas pico */}
      <h3 style={{ margin: "8px 0 12px" }}>Horas pico (carreras por franja horaria)</h3>
      {horas.length === 0 ? (
        <div className="aviso">Sin datos en el período.</div>
      ) : (
        <div style={{ background: "var(--panel)", border: "1px solid var(--borde)", borderRadius: 14, padding: "18px 10px", marginBottom: 24 }}>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={horas}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2E2E2E" />
              <XAxis dataKey="hora" tickFormatter={horaLabel} stroke="#9E9E9E" fontSize={11} />
              <YAxis stroke="#9E9E9E" fontSize={11} allowDecimals={false} />
              <Tooltip
                contentStyle={{ background: "#1E1E1E", border: "1px solid #2E2E2E", borderRadius: 10 }}
                labelStyle={{ color: "#EAEAEA" }}
                labelFormatter={(h) => horaLabel(h) + " - " + horaLabel(h + 1)}
                formatter={(v) => [v, "Carreras"]} />
              <Bar dataKey="carreras" fill="#5E35B1" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Barrios top */}
      <h3 style={{ margin: "8px 0 12px" }}>Barrios con más carreras</h3>
      {barrios.length === 0 ? (
        <div className="aviso">Sin datos en el período.</div>
      ) : (
        <table>
          <thead><tr><th>#</th><th>Barrio / zona de recogida</th><th>Carreras</th></tr></thead>
          <tbody>
            {barrios.map((b, i) => (
              <tr key={i}>
                <td style={{ color: "var(--gris)" }}>{i + 1}</td>
                <td><b>{b.barrio}</b></td>
                <td>{b.carreras}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
