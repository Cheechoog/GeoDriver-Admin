import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../api";

export default function ConductorDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detalle, setDetalle] = useState(null);
  const [carreras, setCarreras] = useState([]);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vivo = true;
    setCargando(true);
    setError("");
    api.conductorDetalle(id)
      .then((d) => { if (vivo) setDetalle(d); })
      .catch((e) => { if (vivo) setError(e.message); })
      .finally(() => { if (vivo) setCargando(false); });

    // Las carreras del conductor (puede fallar si la ruta no esta lista;
    // no rompe el detalle, solo deja la lista vacia).
    api.carrerasDeConductor(id)
      .then((cs) => { if (vivo) setCarreras(cs || []); })
      .catch(() => { if (vivo) setCarreras([]); });

    return () => { vivo = false; };
  }, [id]);

  const cop = (v) => "$" + Number(v || 0).toLocaleString("es-CO");
  const fecha = (f) => (f ? new Date(f).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" }) : "-");

  const volver = () => navigate("/panel/conductores");

  const tarjeta = (titulo, valor, sub, colorValor) => (
    <div style={{ background: "var(--panel)", border: "1px solid var(--borde)", borderRadius: 12, padding: 16 }}>
      <div style={{ fontSize: 12, color: "var(--gris)" }}>{titulo}</div>
      <div style={{ fontSize: 20, fontWeight: 700, color: colorValor || "var(--morado)", marginTop: 4 }}>{valor}</div>
      {sub && <div style={{ fontSize: 13, color: "var(--gris)", marginTop: 2 }}>{sub}</div>}
    </div>
  );

  if (cargando) {
    return (
      <div>
        <button onClick={volver} className="btn-mini btn-morado" style={{ marginBottom: 16 }}>&larr; Volver</button>
        <div className="aviso">Cargando conductor...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <button onClick={volver} className="btn-mini btn-morado" style={{ marginBottom: 16 }}>&larr; Volver</button>
        <div className="error">{error}</div>
      </div>
    );
  }

  return (
    <div>
      <button onClick={volver} className="btn-mini btn-morado" style={{ marginBottom: 16 }}>&larr; Volver a conductores</button>

      <h2 style={{ marginBottom: 4 }}>{detalle?.nombre || "Conductor"}</h2>
      <p style={{ color: "var(--gris)", marginBottom: 20 }}>
        {detalle?.telefono || "-"}
        {detalle?.rol && detalle.rol !== "CONDUCTOR" ? ` · ${detalle.rol}` : ""}
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginBottom: 24 }}>
        {tarjeta("Vehiculo", detalle?.placa || "Sin placa",
          `${detalle?.colorVehiculo || ""} ${detalle?.modeloVehiculo || ""}`.trim() || "Sin datos")}
        {tarjeta("Nivel y puntos", detalle?.nivel || "NOVATO", `${detalle?.puntos || 0} pts`)}
        {tarjeta("Carreras completadas", detalle?.carrerasCompletadas || 0)}
        {tarjeta("Kilometros totales", `${Number(detalle?.kmTotales || 0).toFixed(1)} km`)}
        {tarjeta("Ganancias totales", cop(detalle?.gananciasTotales), null, "#2ecc71")}
        {tarjeta("Ultima conexion", fecha(detalle?.ultimaConexion), null, "var(--texto)")}
      </div>

      <h3 style={{ marginBottom: 12, fontSize: 17 }}>Ultimas carreras ({carreras.length})</h3>
      {carreras.length === 0 ? (
        <div className="aviso">Sin carreras registradas (o la ruta aun no esta disponible).</div>
      ) : (
        <div className="table-responsive">
          <table>
            <thead><tr>
              <th>Orden</th><th>Estado</th><th>Tarifa</th><th>Km</th><th>Fecha</th>
            </tr></thead>
            <tbody>
              {carreras.slice(0, 30).map((ca, i) => (
                <tr key={ca.id || i}>
                  <td data-label="Orden">{ca.numeroOrden || "-"}</td>
                  <td data-label="Estado">{ca.estado || "-"}</td>
                  <td data-label="Tarifa">{cop(ca.tarifa)}</td>
                  <td data-label="Km">{Number(ca.distanciaKm || 0).toFixed(1)}</td>
                  <td data-label="Fecha">{ca.fechaOriginal || fecha(ca.finalizadaEn || ca.creadaEn)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
