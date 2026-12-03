import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, getEmpresaVista, esSuperAdmin } from "../api";
import Confirmacion from "../componentes/Confirmacion";
import Boton from "../componentes/Boton";
import Chip from "../componentes/Chip";
import Mensaje from "../componentes/Mensaje";
import Cabeza from "../componentes/Cabeza";
import { exportarCSV, fechaCelda, soloFecha } from "../exportar";
import Vacio from "../componentes/Vacio";

// rolActual() vivia aca y decodificaba el JWT por su cuenta,
// duplicando lo que api.js ya hacia en getRol(). Se borro: ahora
// se usa esSuperAdmin() de api.js, que es la unica fuente.

export default function Conductores() {
  const [lista, setLista] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exito, setExito] = useState("");
  const [ocupado, setOcupado] = useState(0);
  const [diasCustom, setDiasCustom] = useState({});
  const [empresas, setEmpresas] = useState([]);
  const [confirmar, setConfirmar] = useState(null);

  const soySuper = esSuperAdmin();

  // El backend manda solo el numero de empresa; el nombre lo
  // cruzamos aca con la lista que ya trae el panel.
  const nombreEmpresa = (id) => {
    if (id == null) return "Sin empresa";
    const e = empresas.find((x) => String(x.id) === String(id));
    return e ? e.nombre : `Empresa ${id}`;
  };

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

  // Solo el SUPER_ADMIN puede pedir /empresas; a un ADMIN le da 403.
  useEffect(() => {
    if (!soySuper) return;
    api.empresas().then((d) => setEmpresas(d || [])).catch(() => setEmpresas([]));
  }, [soySuper]);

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

  // Mover un conductor de empresa. El backend valida que la empresa
  // exista; aca solo se dispara y se recarga la lista.
  function moverDeEmpresa(c, nuevaId) {
    if (!nuevaId || String(nuevaId) === String(c.empresaId)) return;
    const destino = empresas.find((x) => String(x.id) === String(nuevaId));
    const nombreDestino = destino ? destino.nombre : nuevaId;
    setConfirmar({
      titulo: "Cambiar de empresa",
      texto: `${c.nombre} pasara a "${nombreDestino}". Sus carreras y su historial no se tocan.`,
      textoAceptar: "Mover",
      alAceptar: async () => {
        setOcupado(c.id); setError(""); setExito("");
        try {
          await api.moverConductor(c.id, nuevaId);
          await cargar();
          avisar(`${c.nombre} movido a ${nombreDestino}`);
        } catch (e) {
          setError(e.message);
        } finally {
          setOcupado(0);
        }
      },
    });
  }

  const cop = (v) => "$" + Number(v || 0).toLocaleString("es-CO");
  const fecha = (f) =>
    f ? new Date(f).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" }) : "Nunca";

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

  // Un solo lugar decide el estado de acceso, y devuelve el tono
  // que usan a la vez el chip y la barra del borde de la tarjeta.
  // Antes esto devolvia un hex escrito a mano.
  function acceso(c) {
    const est = estadoDe(c);
    if (est === "PENDIENTE") return { txt: "Pendiente", tono: "espera" };
    if (est === "SUSPENDIDO") return { txt: "Suspendido", tono: "mal" };
    const d = diasRestantes(c);
    if (d == null) return { txt: "Aprobado", tono: "ok" };
    if (d <= 0) return { txt: "Vencido", tono: "mal" };
    return { txt: `${d} dias restantes`, tono: d <= 3 ? "espera" : "ok" };
  }

  return (
    <div>
      <Confirmacion datos={confirmar} cerrar={() => setConfirmar(null)} />

      <Cabeza
        titulo="Conductores"
        conteo={lista.length}
        acciones={
          <>
            <Boton
              disabled={lista.length === 0}
              onClick={() => exportarCSV("conductores", [
                { t: "Id", v: (c) => c.id },
                { t: "Nombre", v: (c) => c.nombre || "" },
                { t: "Telefono", v: (c) => c.telefono || "" },
                { t: "Placa", v: (c) => c.placa || "" },
                { t: "Vehiculo", v: (c) => [c.modeloVehiculo, c.colorVehiculo].filter(Boolean).join(" ") },
                { t: "Rol", v: (c) => c.rol || "" },
                { t: "Estado", v: (c) => c.estado || "" },
                { t: "Activo", v: (c) => (c.activo ? "Si" : "No") },
                { t: "Acceso hasta", v: (c) => soloFecha(c.accesoHasta) },
                { t: "Carreras", v: (c) => c.carrerasCompletadas ?? "" },
                { t: "Km totales", v: (c) => (c.kmTotales == null ? "" : Number(c.kmTotales).toFixed(1)) },
                { t: "Ganancias", v: (c) => (c.gananciasTotales == null ? "" : Math.round(c.gananciasTotales)) },
                { t: "Ultima conexion", v: (c) => fechaCelda(c.ultimaConexion) },
              ], lista)}>
              Exportar a Excel
            </Boton>
            <Boton onClick={cargar} disabled={loading}>Actualizar</Boton>
          </>
        }
      />

      <Mensaje tono="error">{error}</Mensaje>
      <Mensaje tono="ok">{exito}</Mensaje>

      {loading ? (
        <div className="aviso">Cargando conductores...</div>
      ) : lista.length === 0 ? (
        <Vacio
          titulo="Todavia no hay conductores"
          texto="Aparecen aca en cuanto se registren desde la app con el celular que les diste."
        />
      ) : (
        lista.map((c) => {
          const acc = acceso(c);
          const esSuperEste = c.rol === "SUPER_ADMIN";
          const vencido = diasRestantes(c) != null && diasRestantes(c) <= 0;
          const necesitaAprobar = estadoDe(c) !== "APROBADO" || vencido;
          const dm = diasCustom[c.id] || "";
          const trabajando = ocupado === c.id;

          const darManual = () => {
            const n = parseInt(dm, 10);
            if (!n || n <= 0) return;
            accion((id) => api.aprobarAcceso(id, n), c.id, `Acceso dado: ${n} dias a ${c.nombre}`);
            setDiasCustom({ ...diasCustom, [c.id]: "" });
          };

          return (
            <article
              key={c.id}
              className={`cond-card ${esSuperEste ? "es-jefe" : "es-" + acc.tono}`}
            >
              {/* Identidad */}
              <div className="cond-col">
                <Link to={`/panel/conductores/${c.id}`} className="cond-nombre">
                  {c.nombre || "Sin nombre"}
                </Link>
                <div className="cond-dato">{c.telefono}</div>
                <div className="cond-dato">{nombreEmpresa(c.empresaId)}</div>
                {c.placa && (
                  <span className="placa">
                    {c.placa}
                    {(c.colorVehiculo || c.modeloVehiculo) && (
                      <i>{`${c.colorVehiculo || ""} ${c.modeloVehiculo || ""}`.trim()}</i>
                    )}
                  </span>
                )}
              </div>

              {/* Nivel y rol */}
              <div className="cond-col">
                <div className="cond-dato">
                  Rol <Chip tono={c.rol !== "CONDUCTOR" ? "info" : "neutro"} punto={false}>
                    {c.rol || "CONDUCTOR"}
                  </Chip>
                </div>
                <div className="cond-dato">
                  Nivel <b>{c.nivel || "NOVATO"}</b> ({c.puntos || 0} pts)
                </div>
                <div className="cond-dato">
                  Carreras <b>{c.carrerasCompletadas || 0}</b> ({Number(c.kmTotales || 0).toFixed(1)} km)
                </div>
              </div>

              {/* Acceso */}
              <div className="cond-col">
                <div className="cond-dato">
                  Acceso <Chip tono={acc.tono}>{acc.txt}</Chip>
                </div>
                <div className="cond-dato">Conexion {fecha(c.ultimaConexion)}</div>
                <div className="cond-dato">
                  Ganancias <b className="plata">{cop(c.gananciasTotales)}</b>
                </div>
              </div>

              {/* Gestion */}
              {esSuperEste ? (
                <div className="cond-sin-acciones">
                  Cuenta de super admin.<br />No se puede suspender.
                </div>
              ) : (
                <div className="cond-gestion">
                  <div className="titulo">Gestion de acceso</div>

                  <div className="fila">
                    {necesitaAprobar ? (
                      <>
                        <Boton mini disabled={trabajando}
                          onClick={() => accion((id) => api.aprobarAcceso(id, 15), c.id, `Aprobado 15 dias: ${c.nombre}`)}>
                          15 dias
                        </Boton>
                        <Boton mini disabled={trabajando}
                          onClick={() => accion((id) => api.aprobarAcceso(id, 30), c.id, `Aprobado 30 dias: ${c.nombre}`)}>
                          30 dias
                        </Boton>
                        <Boton mini disabled={trabajando}
                          onClick={() => accion((id) => api.aprobarAcceso(id, null), c.id, `Aprobado sin limite: ${c.nombre}`)}>
                          Sin limite
                        </Boton>
                      </>
                    ) : (
                      <>
                        <Boton mini disabled={trabajando}
                          onClick={() => accion((id) => api.extenderAcceso(id, 15), c.id, `+15 dias a ${c.nombre}`)}>
                          +15 dias
                        </Boton>
                        <Boton mini disabled={trabajando}
                          onClick={() => accion((id) => api.extenderAcceso(id, 30), c.id, `+30 dias a ${c.nombre}`)}>
                          +30 dias
                        </Boton>
                      </>
                    )}
                  </div>

                  <div className="fila">
                    <input
                      type="number"
                      min="1"
                      placeholder="dias"
                      value={dm}
                      onChange={(e) => setDiasCustom({ ...diasCustom, [c.id]: e.target.value })}
                    />
                    <Boton tono="principal" mini disabled={trabajando || !dm} onClick={darManual}>
                      Dar dias
                    </Boton>
                  </div>

                  {/* Empresa: solo el SUPER_ADMIN reparte conductores */}
                  {soySuper && empresas.length > 0 && (
                    <select
                      value={c.empresaId || ""}
                      disabled={trabajando}
                      aria-label={`Empresa de ${c.nombre}`}
                      onChange={(ev) => moverDeEmpresa(c, ev.target.value)}
                    >
                      <option value="">Sin empresa</option>
                      {empresas.map((emp) => (
                        <option key={emp.id} value={emp.id}>{emp.nombre}</option>
                      ))}
                    </select>
                  )}

                  <div className="divisor" />

                  <div className="fila">
                    {!necesitaAprobar && (
                      <Boton tono="peligro" mini disabled={trabajando}
                        onClick={() => accion(api.suspenderAcceso, c.id, `${c.nombre} suspendido`)}>
                        Suspender
                      </Boton>
                    )}
                    {soySuper && c.rol === "CONDUCTOR" && (
                      <Boton mini disabled={trabajando}
                        onClick={() => accion((id) => api.cambiarRol(id, "ADMIN"), c.id, `${c.nombre} ahora es admin`)}>
                        Hacer admin
                      </Boton>
                    )}
                    {soySuper && c.rol === "ADMIN" && (
                      <Boton mini disabled={trabajando}
                        onClick={() => accion((id) => api.cambiarRol(id, "CONDUCTOR"), c.id, `${c.nombre} ya no es admin`)}>
                        Quitar admin
                      </Boton>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })
      )}

      <p className="parrafo">
        Toca el nombre para ver el detalle. Suspender corta el acceso, efectivo
        al renovar el token, hasta 2 horas.
        {soySuper ? " Como super admin, tambien podes cambiar roles." : ""}
      </p>
    </div>
  );
}
