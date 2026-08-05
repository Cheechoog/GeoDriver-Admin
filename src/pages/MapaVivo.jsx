import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Client } from "@stomp/stompjs";
import { api, WS_URL } from "../api";

// ══════════════════════════════════════════════════════════
// MAPA EN VIVO — dos fuentes de datos juntas:
//   1) Foto inicial (HTTP GET /en-mapa) al abrir.
//   2) Tiempo real (WebSocket /topic/ubicaciones) en vivo.
// Marcadores por color: verde=DISPONIBLE, morado=OCUPADO.
// ══════════════════════════════════════════════════════════

// Centro por defecto: Armenia, Quindio.
const CENTRO_ARMENIA = [4.5339, -75.6811];

// Crea un icono de color (circulo) segun el estado del conductor.
function iconoPorEstado(estado) {
  const color = estado === "OCUPADO" ? "#7B6EF6" : "#2ECC71";
  return L.divIcon({
    className: "",
    html: `<div style="
      background:${color};
      width:20px;height:20px;border-radius:50%;
      border:3px solid white;box-shadow:0 0 6px rgba(0,0,0,.5);
    "></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  });
}

function popupHtml(c) {
  return `
    <b>${c.nombre}</b><br/>
    ${c.placa || "sin placa"}<br/>
    <span style="color:${c.estadoTrabajo === "OCUPADO" ? "#7B6EF6" : "#2ECC71"}">
      ${c.estadoTrabajo}
    </span><br/>
    <small>${c.telefono}</small>
  `;
}

export default function MapaVivo() {
  const mapaRef = useRef(null);        // instancia del mapa Leaflet
  const markersRef = useRef(new Map()); // id conductor -> marcador
  const clienteRef = useRef(null);     // cliente STOMP
  const [conectado, setConectado] = useState(false);
  const [enMapa, setEnMapa] = useState(0);

  // Pinta o mueve el marcador de un conductor.
  function pintar(c) {
    if (c.latitud == null || c.longitud == null) return;
    const mapa = mapaRef.current;
    if (!mapa) return;

    let marcador = markersRef.current.get(c.id);
    if (marcador) {
      // Ya existe: lo movemos y actualizamos su color/popup.
      marcador.setLatLng([c.latitud, c.longitud]);
      marcador.setIcon(iconoPorEstado(c.estadoTrabajo));
      marcador.setPopupContent(popupHtml(c));
    } else {
      // Nuevo: lo creamos.
      marcador = L.marker([c.latitud, c.longitud], {
        icon: iconoPorEstado(c.estadoTrabajo),
      }).addTo(mapa).bindPopup(popupHtml(c));
      markersRef.current.set(c.id, marcador);
    }
    setEnMapa(markersRef.current.size);
  }

  // Reconcilia el mapa con la lista fresca del backend: pinta/mueve
  // los que estan, y BORRA los que ya no vienen (se desconectaron).
  // Esta es la pieza que quita los marcadores fantasma — el WebSocket
  // solo empuja apariciones/movimientos, nunca desapariciones.
  function reconciliar(lista) {
    const idsFrescos = new Set(lista.map((c) => c.id));
    // Borrar los que ya no estan trabajando.
    for (const [id, marcador] of markersRef.current.entries()) {
      if (!idsFrescos.has(id)) {
        marcador.remove();
        markersRef.current.delete(id);
      }
    }
    // Pintar/mover los que siguen.
    lista.forEach(pintar);
    setEnMapa(markersRef.current.size);
  }

  useEffect(() => {
    // ── 1) Iniciar el mapa Leaflet ──
    const mapa = L.map("mapa-vivo").setView(CENTRO_ARMENIA, 13);
    // CARTO Dark Matter: mapa oscuro minimalista estilo Uber/InDrive.
    // Fondo casi negro, calles gris tenue -> los marcadores resaltan.
    // Gratis, sin API key. Los subdominios a-d reparten la carga.
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: "© OpenStreetMap © CARTO",
      subdomains: "abcd",
      maxZoom: 20,
    }).addTo(mapa);
    mapaRef.current = mapa;

    // ── 2) Foto inicial via HTTP ──
    api.conductoresEnMapa()
      .then((lista) => reconciliar(lista))
      .catch((e) => console.error("Error foto inicial:", e.message));

    // ── 2b) Refresco periodico cada 30s: vuelve a pedir la lista
    //   fresca y reconcilia. Asi los conductores que se desconectan
    //   (dejan de reportar) desaparecen del mapa en ~30s, aunque el
    //   WebSocket nunca avise de desapariciones.
    const intervaloRefresco = setInterval(() => {
      api.conductoresEnMapa()
        .then((lista) => reconciliar(lista))
        .catch((e) => console.error("Error refresco mapa:", e.message));
    }, 30000);

    // ── 3) Conexion WebSocket para tiempo real ──
    const cliente = new Client({
      brokerURL: WS_URL, // WebSocket nativo (ws://...), sin SockJS
      reconnectDelay: 5000, // reintenta solo si se cae
      onConnect: () => {
        setConectado(true);
        cliente.subscribe("/topic/ubicaciones", (msg) => {
          try {
            const c = JSON.parse(msg.body);
            pintar(c);
          } catch (e) {
            console.error("Mensaje WS invalido:", e);
          }
        });
      },
      onDisconnect: () => setConectado(false),
      onStompError: (f) => console.error("STOMP error:", f.headers["message"]),
    });
    cliente.activate();
    clienteRef.current = cliente;

    // ── 4) Limpieza al salir de la pestaña ──
    return () => {
      clearInterval(intervaloRefresco);
      if (clienteRef.current) clienteRef.current.deactivate();
      if (mapaRef.current) mapaRef.current.remove();
      markersRef.current.clear();
    };
  }, []);

  return (
    <div>
      <h2>
        Mapa en vivo{" "}
        <span style={{
          fontSize: 13,
          color: conectado ? "var(--verde)" : "var(--gris)",
          marginLeft: 8,
        }}>
          ● {conectado ? "conectado" : "conectando..."} — {enMapa} en el mapa
        </span>
      </h2>
      <div style={{ display: "flex", gap: 16, marginBottom: 10, fontSize: 13 }}>
        <span><span style={{ color: "#2ECC71" }}>●</span> Disponible</span>
        <span><span style={{ color: "#7B6EF6" }}>●</span> Ocupado</span>
      </div>
      <div id="mapa-vivo" style={{
        height: "70vh",
        borderRadius: 14,
        border: "1px solid var(--borde)",
        overflow: "hidden",
      }} />
    </div>
  );
}