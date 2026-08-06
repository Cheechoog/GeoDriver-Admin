const CONDUCTORES = "http://localhost:8081";
const CARRERAS = "http://localhost:8082";
// URL del handshake WebSocket (rastreo en tiempo real).
// Apunta al mismo servicio de conductores, endpoint /ws.
export const WS_URL = "ws://localhost:8081/ws";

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
  if (resp.status === 403) throw new Error("Sin permisos (se requiere rol de administrador)");
  if (!resp.ok) {
    let msg = `Error ${resp.status}`;
    try { const b = await resp.json(); if (b.error) msg = b.error; } catch { }
    throw new Error(msg);
  }
  return resp.json();
}

export const api = {
  login: (telefono, password) =>
    pedir(`${CONDUCTORES}/api/conductores/login`, {
      method: "POST", body: JSON.stringify({ telefono, password }),
    }),
  conductores: () => pedir(`${CONDUCTORES}/api/admin/conductores`),
  conductorDetalle: (id) => pedir(`${CONDUCTORES}/api/admin/conductores/${id}`),
  resumenConductores: () => pedir(`${CONDUCTORES}/api/admin/conductores/resumen`),
  suspender: (id) => pedir(`${CONDUCTORES}/api/admin/conductores/${id}/suspender`, { method: "PUT" }),
  activar: (id) => pedir(`${CONDUCTORES}/api/admin/conductores/${id}/activar`, { method: "PUT" }),
  cambiarRol: (id, rol) => pedir(`${CONDUCTORES}/api/admin/conductores/${id}/rol?rol=${rol}`, { method: "PUT" }),
  resumenHoy: () => pedir(`${CARRERAS}/api/admin/resumen`),
  carrerasHoy: () => pedir(`${CARRERAS}/api/admin/carreras/hoy`),
  conductoresEnMapa: () => pedir(`${CONDUCTORES}/api/admin/conductores/en-mapa`),
  carrerasDeConductor: (id) => pedir(`${CARRERAS}/api/admin/conductores/${id}/carreras`),
  gananciasDiariasDeConductor: (id, dias = 30) =>
    pedir(`${CARRERAS}/api/admin/conductores/${id}/ganancias-diarias?dias=${dias}`),
  gananciasDiariasGlobal: (dias = 30) =>
    pedir(`${CARRERAS}/api/admin/ganancias-diarias?dias=${dias}`),
  metricasTotales: (dias = 30) =>
    pedir(`${CARRERAS}/api/admin/metricas/totales?dias=${dias}`),
  metricasHorasPico: (dias = 30) =>
    pedir(`${CARRERAS}/api/admin/metricas/horas-pico?dias=${dias}`),
  metricasBarrios: (dias = 30, limite = 10) =>
    pedir(`${CARRERAS}/api/admin/metricas/barrios?dias=${dias}&limite=${limite}`),
  mapaCalor: (horas = 24) =>
    pedir(`${CARRERAS}/api/admin/mapa-calor?horas=${horas}`),
};
