import { useEffect, useState } from "react";
import { api, getToken } from "../api";
import { Link } from "react-router-dom";


// Lee el rol del usuario logueado desde el token JWT (el rol viaja
// en el payload). Sirve para mostrar acciones solo a quien puede.
function rolActual() {
  try {
    const t = getToken();
    if (!t) return null;
    const payload = JSON.parse(atob(t.split(".")[1]));
    return payload.rol || null;
  } catch {
    return null;
  }
}

export default function Conductores() {
  const [lista, setLista] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");
  const [ocupado, setOcupado] = useState(0);
  const [diasCustom, setDiasCustom] = useState({});

  const soySuper = rolActual() === "SUPER_ADMIN";

  const cargar = async () => {
    try {
      setLoading(true);
      const data = await api.conductores(getEmpresaVista());
      setLista(data || []);
      setError("");
    } catch (e) {
      setError(e.message || "Error al cargar conductores");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  function avisar(msg) {
    setExito(msg);
    setTimeout(() => setExito(""), 4000);
  }

  async function accion(fn, id, mensajeOk) {
    setOcupado(id); setError(""); setExito("");
    try {
      await fn(id);
      await cargar();
      if (mensajeOk) avisar(mensajeOk);
    } catch (e) {
      setError(e.message);
    } finally {
      setOcupado(0);
    }
  }

  const cop = (v) => "$" + Number(v || 0).toLocaleString("es-CO");
  const fecha = (f) => (f ? new Date(f).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" }) : "Nunca");

  // El estado viene del backend. Si no hay 'estado', se infiere de 'activo'.
  const estadoDe = (c) => {
    if (c.estado) return c.estado.toUpperCase();
    return c.activo === false ? "SUSPENDIDO" : "APROBADO";
  };

  function diasRestantes(c) {
    if (!c.accesoHasta) return null;
    const ms = new Date(c.accesoHasta) - new Date();
    return Math.ceil(ms / (1000 * 60 * 60 * 24));
  }

  function textoAcceso(c) {
    const est = estadoDe(c);
    if (est === "PENDIENTE") return { txt: "PENDIENTE", color: "#FFD54F" };
    if (est === "SUSPENDIDO") return { txt: "SUSPENDIDO", color: "#E57373" };
    const d = diasRestantes(c);
    if (d == null) return { txt: "APROBADO", color: "#81C784" };
    if (d <= 0) return { txt: "VENCIDO", color: "#E57373" };
    return { txt: `${d}d restantes`, color: d <= 3 ? "#FFD54F" : "#81C784" };
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, flexWrap: "wrap", gap: 10 }}>
        <h2 style={{ margin: 0 }}>Conductores ({lista.length})</h2>
        <button onClick={cargar} className="btn-mini btn-morado" style={{ padding: "8px 16px" }}>Actualizar</button>
      </div>

      {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}
      {exito && (
        <div style={{ background: "#1B3B1D", color: "#81C784", padding: "10px 14px", borderRadius: 10, fontSize: 13, fontWeight: 600, marginBottom: 12, border: "1px solid #2E7D32" }}>
          {exito}
        </div>
      )}

      {loading ? (
        <div className="aviso">Cargando conductores...</div>
      ) : lista.length === 0 ? (
        <div className="aviso">No hay conductores registrados.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {lista.map((c) => {
            const acc = textoAcceso(c);
            const est = estadoDe(c);
            const vencido = diasRestantes(c) != null && diasRestantes(c) <= 0;
            const necesitaAprobar = est !== "APROBADO" || vencido;
            const dm = diasCustom[c.id] || "";
            const esSuperEste = c.rol === "SUPER_ADMIN";
            const darManual = () => {
              const n = parseInt(dm, 10);
              if (!n || n <= 0) return;
              accion((id) => api.aprobarAcceso(id, n), c.id, `Acceso dado: ${n} dias a ${c.nombre}`);
              setDiasCustom({ ...diasCustom, [c.id]: "" });
            };
            return (
              <div key={c.id} className="cond-card">
                {/* Info */}
                <div className="cond-col">
                  <Link to={`/panel/conductores/${c.id}`} style={{ fontWeight: 700, fontSize: 16, color: "var(--morado)", textDecoration: "none" }}>
                    {c.nombre || "Sin nombre"}
                  </Link>
                  <div style={{ fontSize: 13, color: "var(--gris)" }}>{c.telefono}</div>
                  <div style={{ fontSize: 12, color: "var(--gris)", marginTop: 4 }}>
                    {c.placa || "-"}{c.colorVehiculo || c.modeloVehiculo ? ` · ${c.colorVehiculo || ""} ${c.modeloVehiculo || ""}` : ""}
                  </div>
                </div>

                {/* Nivel / rol */}
                <div className="cond-col">
                  <div style={{ fontSize: 13 }}>
                    Rol: <span className={"chip " + (c.rol !== "CONDUCTOR" ? "admin" : "")}>{c.rol || "CONDUCTOR"}</span>
                  </div>
                  <div style={{ fontSize: 13, marginTop: 4 }}>Nivel: <b>{c.nivel || "NOVATO"}</b> ({c.puntos || 0} pts)</div>
                  <div style={{ fontSize: 13, marginTop: 4 }}>Carreras: <b>{c.carrerasCompletadas || 0}</b> ({Number(c.kmTotales || 0).toFixed(1)} km)</div>
                </div>

                {/* Acceso */}
                <div className="cond-col">
                  <div style={{ fontSize: 13 }}>Acceso: <b style={{ color: acc.color }}>{acc.txt}</b></div>
                  <div style={{ fontSize: 12, color: "var(--gris)", marginTop: 4 }}>Conexion: {fecha(c.ultimaConexion)}</div>
                  <div style={{ fontSize: 13, marginTop: 4 }}>Ganancias: <b style={{ color: "#2ecc71" }}>{cop(c.gananciasTotales)}</b></div>
                </div>

                {/* Gestion */}
                {esSuperEste ? (
                  <div className="cond-gestion" style={{ justifyContent: "center", alignItems: "center", color: "var(--gris)", fontSize: 12, textAlign: "center" }}>
                    Cuenta de super admin<br />(sin acciones)
                  </div>
                ) : (
                  <div className="cond-gestion">
                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--gris)", textTransform: "uppercase", letterSpacing: ".5px" }}>
                      Gestion de acceso
                    </div>

                    {/* Grupo 1: dar/extender acceso */}
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {necesitaAprobar ? (
                        <>
                          <button className="btn-mini btn-verde" disabled={ocupado === c.id}
                            onClick={() => accion((id) => api.aprobarAcceso(id, 15), c.id, `Aprobado 15 dias: ${c.nombre}`)}>15 dias</button>
                          <button className="btn-mini btn-verde" disabled={ocupado === c.id}
                            onClick={() => accion((id) => api.aprobarAcceso(id, 30), c.id, `Aprobado 30 dias: ${c.nombre}`)}>30 dias</button>
                          <button className="btn-mini btn-verde" disabled={ocupado === c.id}
                            onClick={() => accion((id) => api.aprobarAcceso(id, null), c.id, `Aprobado sin limite: ${c.nombre}`)}>Sin limite</button>
                        </>
                      ) : (
                        <>
                          <button className="btn-mini btn-verde" disabled={ocupado === c.id}
                            onClick={() => accion((id) => api.extenderAcceso(id, 15), c.id, `+15 dias a ${c.nombre}`)}>+15 dias</button>
                          <button className="btn-mini btn-verde" disabled={ocupado === c.id}
                            onClick={() => accion((id) => api.extenderAcceso(id, 30), c.id, `+30 dias a ${c.nombre}`)}>+30 dias</button>
                        </>
                      )}
                    </div>

                    {/* Grupo 2: dias personalizados */}
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <input type="number" min="1" placeholder="dias" value={dm}
                        onChange={(e) => setDiasCustom({ ...diasCustom, [c.id]: e.target.value })}
                        style={{ width: 70, padding: "5px 8px", background: "#1a1a1a", border: "1px solid var(--borde)", color: "white", borderRadius: 6, fontSize: 12, margin: 0 }} />
                      <button className="btn-mini btn-morado" disabled={ocupado === c.id || !dm} onClick={darManual}>Dar dias</button>
                    </div>

                    {/* Divisor */}
                    <div style={{ height: 1, background: "var(--borde)", margin: "2px 0" }} />

                    {/* Grupo 3: acciones criticas */}
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {!necesitaAprobar && (
                        <button className="btn-mini btn-rojo" disabled={ocupado === c.id}
                          onClick={() => accion(api.suspenderAcceso, c.id, `${c.nombre} suspendido`)}>Suspender</button>
                      )}
                      {/* Cambiar rol: SOLO visible para SUPER_ADMIN */}
                      {soySuper && c.rol === "CONDUCTOR" && (
                        <button className="btn-mini btn-morado" disabled={ocupado === c.id}
                          onClick={() => accion((id) => api.cambiarRol(id, "ADMIN"), c.id, `${c.nombre} ahora es admin`)}>Hacer admin</button>
                      )}
                      {soySuper && c.rol === "ADMIN" && (
                        <button className="btn-mini btn-morado" disabled={ocupado === c.id}
                          onClick={() => accion((id) => api.cambiarRol(id, "CONDUCTOR"), c.id, `${c.nombre} ya no es admin`)}>Quitar admin</button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div style={{ marginTop: 20, padding: 14, background: "var(--panel)", border: "1px solid var(--borde)", borderRadius: 8, fontSize: 12, color: "var(--gris)", lineHeight: 1.5 }}>
        <b>Nota de control:</b> Toca el nombre para ver el detalle. Aprueba con 15/30 dias, sin limite, o dias personalizados. "Suspender" corta el acceso (efectivo al renovar el token, hasta 2h).{soySuper ? " Como super admin, puedes cambiar roles." : ""}
      </div>
    </div>
  );
}
