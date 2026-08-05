import { useEffect, useState } from "react";
import { api } from "../api";
import { Link } from "react-router-dom";

export default function Conductores() {
  const [lista, setLista] = useState([]);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(0);

  function cargar() { api.conductores().then(setLista).catch((e) => setError(e.message)); }
  useEffect(cargar, []);

  async function accion(fn, id) {
    setOcupado(id); setError("");
    try { await fn(id); cargar(); }
    catch (e) { setError(e.message); }
    finally { setOcupado(0); }
  }

  const cop = (v) => "$" + Number(v || 0).toLocaleString("es-CO");
  const fecha = (f) => (f ? new Date(f).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" }) : "-");

  return (
    <div>
      <h2>Conductores ({lista.length})</h2>
      {error && <div className="error">{error}</div>}
      <table>
        <thead><tr>
          <th>Conductor</th><th>Vehiculo</th><th>Rol</th><th>Nivel</th>
          <th>Carreras</th><th>Ganancias</th><th>Ultima conexion</th><th>Estado</th><th>Acciones</th>
        </tr></thead>
        <tbody>
          {lista.map((c) => (
            <tr key={c.id}>
              <td><Link to={"/panel/conductores/" + c.id} style={{ color: "var(--morado)", fontWeight: 700 }}>{c.nombre}</Link><br /><span style={{ color: "var(--gris)" }}>{c.telefono}</span></td>
              <td>{c.placa || "-"}<br /><span style={{ color: "var(--gris)" }}>{c.colorVehiculo} {c.modeloVehiculo}</span></td>
              <td>{c.rol !== "CONDUCTOR"
                ? <span className="chip admin">{c.rol}</span> : "Conductor"}</td>
              <td>{c.nivel} ({c.puntos} pts)</td>
              <td>{c.carrerasCompletadas} - {Number(c.kmTotales).toFixed(1)} km</td>
              <td>{cop(c.gananciasTotales)}</td>
              <td>{fecha(c.ultimaConexion)}</td>
              <td><span className={"chip " + (c.activo ? "on" : "off")}>
                {c.activo ? "ACTIVO" : "SUSPENDIDO"}</span></td>
              <td>
                {c.rol !== "SUPER_ADMIN" && (c.activo ? (
                  <button className="btn-mini btn-rojo" disabled={ocupado === c.id}
                          onClick={() => accion(api.suspender, c.id)}>Suspender</button>
                ) : (
                  <button className="btn-mini btn-verde" disabled={ocupado === c.id}
                          onClick={() => accion(api.activar, c.id)}>Activar</button>
                ))}
                {c.rol === "CONDUCTOR" && (
                  <button className="btn-mini btn-morado" disabled={ocupado === c.id}
                          onClick={() => accion((id) => api.cambiarRol(id, "ADMIN"), c.id)}>Hacer admin</button>
                )}
                {c.rol === "ADMIN" && (
                  <button className="btn-mini btn-morado" disabled={ocupado === c.id}
                          onClick={() => accion((id) => api.cambiarRol(id, "CONDUCTOR"), c.id)}>Quitar admin</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p style={{ color: "var(--gris)", fontSize: 13, marginTop: 12 }}>
        Suspender bloquea el inicio de sesion del conductor en la app. "Hacer admin" requiere rol SUPER_ADMIN.
      </p>
    </div>
  );
}

