// Rutas relativas: Nginx se encarga de redirigir al microservicio correspondiente
const CONDUCTORES = "";
const CARRERAS = "";
// URL del WebSocket basada en el protocolo actual de la pagina
const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
export const WS_URL = `${protocol}//${window.location.host}/ws`;
export function getToken() { return localStorage.getItem("token"); }
export function setToken(t) { localStorage.setItem("token", t); }
export function clearToken() {
  localStorage.removeItem("token");
  localStorage.removeItem("nombre");
  localStorage.removeItem("rol");
  localStorage.removeItem("empresaVista");
}
export function getNombre() { return localStorage.getItem("nombre") || ""; }

// ★ MULTIEMPRESA (5 sep 2026)
//   El panel necesita saber QUIEN entro para decidir que mostrar.
//   Un ADMIN no ve el selector de empresas ni la seccion de grupos;
//   el SUPER_ADMIN si.
//
//   Ojo: esto es solo para la INTERFAZ. La seguridad real vive en
//   el backend, que filtra por el token. Si alguien edita el
//   localStorage y se pone SUPER_ADMIN, ve los botones pero el
//   servidor le responde 403 igual.
export function getRol() { return localStorage.getItem("rol") || "CONDUCTOR"; }
export function setRol(r) { localStorage.setItem("rol", r || "CONDUCTOR"); }
export function esSuperAdmin() { return getRol() === "SUPER_ADMIN"; }

// La empresa que el SUPER_ADMIN esta mirando. Vacio = todas.
export function getEmpresaVista() { return localStorage.getItem("empresaVista") || ""; }
export function setEmpresaVista(id) {
  if (id) localStorage.setItem("empresaVista", id);
  else localStorage.removeItem("empresaVista");
}
async function pedir(url, opciones = {}) {
  const resp = await fetch(url, {
    ...opciones,
    headers: {
      "Content-Type": "application/json",
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      ...(opciones.headers || {}),
    },
  });
  if (resp.status === 401) { clearToken(); window.location.href = "/"; throw new Error("Sesion vencida"); }
  if (!resp.ok) {
    let msg = resp.status === 403 ? "Sin permisos (se requiere rol de administrador)" : `Error ${resp.status}`;
    try { const b = await resp.json(); if (b.error) msg = b.error; } catch { }
    throw new Error(msg);
  }
  return resp.json();
}
async function pedirAccion(url, opciones = {}) {
  const resp = await fetch(url, {
    ...opciones,
    headers: {
      "Content-Type": "application/json",
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      ...(opciones.headers || {}),
    },
  });
  if (resp.status === 401) { clearToken(); window.location.href = "/"; throw new Error("Sesion vencida"); }
  if (!resp.ok) {
    let msg = resp.status === 403 ? "Sin permisos (se requiere rol de administrador)" : `Error ${resp.status}`;
    try { const b = await resp.json(); if (b.error) msg = b.error; } catch { }
    throw new Error(msg);
  }
  try { return await resp.json(); } catch { return {}; }
}
export const api = {
  login: (telefono, password) =>
    pedir(`/api/conductores/login`, {
      method: "POST", body: JSON.stringify({ telefono, password }),
    }),
  // El backend ya filtra por la empresa del token: un ADMIN recibe
  // solo los suyos sin que el panel haga nada. El parametro empresaId
  // es para que el SUPER_ADMIN pueda mirar una empresa concreta.
  conductores: (empresaId) =>
      pedir(`/api/admin/conductores${empresaId ? `?empresaId=${empresaId}` : ""}`),
  getConductores: (empresaId) =>
      pedir(`/api/admin/conductores${empresaId ? `?empresaId=${empresaId}` : ""}`),
  conductorDetalle: (id) => pedir(`/api/admin/conductores/${id}`),
  resumenConductores: (empresaId) =>
      pedir(`/api/admin/conductores/resumen${empresaId ? `?empresaId=${empresaId}` : ""}`),

  // ── EMPRESAS (solo SUPER_ADMIN) ──
  empresas: () => pedir(`/api/admin/empresas`),
  crearEmpresa: (datos) =>
      pedirAccion(`/api/admin/empresas`, { method: "POST", body: JSON.stringify(datos) }),
  estadoEmpresa: (id, estado) =>
      pedirAccion(`/api/admin/empresas/${id}/estado?estado=${estado}`, { method: "PUT" }),
  moverConductor: (id, empresaId) =>
      pedirAccion(`/api/admin/conductores/${id}/empresa?empresaId=${empresaId}`, { method: "PUT" }),

  // ── GRUPOS (viven en carreras-service) ──
  //   El bot los descubre solo; aca solo se asignan. Por eso no hay
  //   "crear grupo": escribir un JID de 18 digitos a mano no es algo
  //   que se le pida a nadie.
  grupos: () => pedir(`/api/admin/grupos`),
  gruposPendientes: () => pedir(`/api/admin/grupos/pendientes`),
  asignarGrupos: (chatIds, empresaId) =>
      pedirAccion(`/api/admin/grupos/asignar`, {
        method: "PUT",
        body: JSON.stringify({ chatIds, empresaId }),
      }),
  suspender: (id) => pedir(`/api/admin/conductores/${id}/suspender`, { method: "PUT" }),
  activar: (id) => pedir(`/api/admin/conductores/${id}/activar`, { method: "PUT" }),
  cambiarRol: (id, rol) => pedir(`/api/admin/conductores/${id}/rol?rol=${rol}`, { method: "PUT" }),
  resumenHoy: () => pedir(`/api/admin/resumen`),
  carrerasHoy: () => pedir(`/api/admin/carreras/hoy`),
  conductoresEnMapa: (empresaId) =>
      pedir(`/api/admin/conductores/en-mapa${empresaId ? `?empresaId=${empresaId}` : ""}`),
  carrerasDeConductor: (id) => pedir(`/api/admin/conductores/${id}/carreras`),
  gananciasDiariasDeConductor: (id, dias = 30) =>
    pedir(`/api/admin/conductores/${id}/ganancias-diarias?dias=${dias}`),
  gananciasDiariasGlobal: (dias = 30) =>
    pedir(`/api/admin/ganancias-diarias?dias=${dias}`),
  metricasTotales: (dias = 30) =>
    pedir(`/api/admin/metricas/totales?dias=${dias}`),
  metricasHorasPico: (dias = 30) =>
    pedir(`/api/admin/metricas/horas-pico?dias=${dias}`),
  metricasBarrios: (dias = 30, limite = 10) =>
    pedir(`/api/admin/metricas/barrios?dias=${dias}&limite=${limite}`),
  mapaCalor: (horas = 24) =>
    pedir(`/api/admin/mapa-calor?horas=${horas}`),

  aprobarAcceso: (id, dias) => {
    const q = (dias != null && dias > 0) ? `?dias=${dias}` : "";
    return pedirAccion(`/api/conductores/admin/${id}/aprobar${q}`, { method: "PUT" });
  },
  suspenderAcceso: (id) =>
    pedirAccion(`/api/conductores/admin/${id}/suspender`, { method: "PUT" }),
  extenderAcceso: (id, dias) =>
    pedirAccion(`/api/conductores/admin/${id}/extender?dias=${dias}`, { method: "PUT" }),
};

export default api;
