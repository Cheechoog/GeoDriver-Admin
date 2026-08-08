// Rutas relativas: Nginx se encarga de redirigir al microservicio correspondiente
const CONDUCTORES = "";
const CARRERAS = "";
// URL del WebSocket basada en el protocolo actual de la pagina
const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
export const WS_URL = `${protocol}//${window.location.host}/ws`;
export function getToken() { return localStorage.getItem("token"); }
export function setToken(t) { localStorage.setItem("token", t); }
export function clearToken() { localStorage.removeItem("token"); localStorage.removeItem("nombre"); }
export function getNombre() { return localStorage.getItem("nombre") || ""; }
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
  conductores: () => pedir(`/api/admin/conductores`),
  getConductores: () => pedir(`/api/admin/conductores`),
  conductorDetalle: (id) => pedir(`/api/admin/conductores/${id}`),
  resumenConductores: () => pedir(`/api/admin/conductores/resumen`),
  suspender: (id) => pedir(`/api/admin/conductores/${id}/suspender`, { method: "PUT" }),
  activar: (id) => pedir(`/api/admin/conductores/${id}/activar`, { method: "PUT" }),
  cambiarRol: (id, rol) => pedir(`/api/admin/conductores/${id}/rol?rol=${rol}`, { method: "PUT" }),
  resumenHoy: () => pedir(`/api/admin/resumen`),
  carrerasHoy: () => pedir(`/api/admin/carreras/hoy`),
  conductoresEnMapa: () => pedir(`/api/admin/conductores/en-mapa`),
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
