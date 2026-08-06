import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.heat";
import { Client } from "@stomp/stompjs";
import { api, WS_URL } from "../api";

// ══════════════════════════════════════════════════════════
// MAPA EN VIVO + CALOR — central de despacho tipo Uber:
//   1) Foto inicial (HTTP GET /en-mapa) al abrir.
//   2) Tiempo real (WebSocket /topic/ubicaciones) en vivo.
//   3) Capa de calor de demanda DEBAJO, toggleable.
// Marcadores por color: verde=DISPONIBLE, morado=OCUPADO.
// ══════════════════════════════════════════════════════════

const CENTRO_ARMENIA = [4.5339, -75.6811];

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
  const mapaRef = useRef(null);
  const markersRef = useRef(new Map());
  const clienteRef = useRef(null);
  const heatRef = useRef(null);
  const [conectado, setConectado] = useState(false);
  const [enMapa, setEnMapa] = useState(0);

  const [verDemanda, setVerDemanda] = useState(false);
  const [horas, setHoras] = useState(24);
  const [zonas, setZonas] = useState([]);
  const [errorCalor, setErrorCalor] = useState("");

  function pintar(c) {
    if (c.latitud == null || c.longitud == null) return;
    const mapa = mapaRef.current;
    if (!mapa) return;

    let marcador = markersRef.current.get(c.id);
    if (marcador) {
      marcador.setLatLng([c.latitud, c.longitud]);
      marcador.setIcon(iconoPorEstado(c.estadoTrabajo));
      marcador.setPopupContent(popupHtml(c));
    } else {
      marcador = L.marker([c.latitud, c.longitud], {
        icon: iconoPorEstado(c.estadoTrabajo),
        zIndexOffset: 1000,
      }).addTo(mapa).bindPopup(popupHtml(c));
      markersRef.current.set(c.id, marcador);
    }
    setEnMapa(markersRef.current.size);
  }

  function reconciliar(lista) {
    const idsFrescos = new Set(lista.map((c) => c.id));
    for (const [id, marcador] of markersRef.current.entries()) {
      if (!idsFrescos.has(id)) {
        marcador.remove();
        markersRef.current.delete(id);
      }
    }
    lista.forEach(pintar);
    setEnMapa(markersRef.current.size);
  }

  useEffect(() => {
    const mapa = L.map("mapa-vivo").setView(CENTRO_ARMENIA, 13);

    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: "© OpenStreetMap © CARTO",
      subdomains: "abcd",
      maxZoom: 20,
    }).addTo(mapa);
    mapaRef.current = mapa;

    api.conductoresEnMapa()
      .then((lista) => reconciliar(lista))
      .catch((e) => console.error("Error foto inicial:", e.message));

    const intervaloRefresco = setInterval(() => {
      api.conductoresEnMapa()
        .then((lista) => reconciliar(lista))
        .catch((e) => console.error("Error refresco mapa:", e.message));
    }, 30000);

    const cliente = new Client({
      brokerURL: WS_URL,
      reconnectDelay: 5000,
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

    return () => {
      clearInterval(intervaloRefresco);
      if (clienteRef.current) clienteRef.current.deactivate();
      if (mapaRef.current) mapaRef.current.remove();
      markersRef.current.clear();
      heatRef.current = null;
    };
  }, []);

  // Cargar zonas SOLO si el calor esta encendido.
  useEffect(() => {
    if (!verDemanda) return;
    setErrorCalor("");
    api.mapaCalor(horas)
      .then(setZonas)
      .catch((e) => setErrorCalor(e.message));
  }, [verDemanda, horas]);

  // Pintar / quitar la capa de calor.
  // SIN pane custom: leaflet.heat pinta en el overlayPane normal.
  // Para que los conductores queden encima, los traemos al frente
  // con bringToFront() despues de agregar el calor.
  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa) return;

    if (heatRef.current) {
      mapa.removeLayer(heatRef.current);
      heatRef.current = null;
    }

    if (!verDemanda || zonas.length === 0) return;

    const max = Math.max(...zonas.map((z) => z.intensidad));
    const puntos = zonas.map((z) => [z.lat, z.lng, z.intensidad / max]);

    heatRef.current = L.heatLayer(puntos, {
      radius: 35,
      blur: 25,
      maxZoom: 17,
      max: 1.0,
      minOpacity: 0.35,
      gradient: {
        0.0: "#2ECC71",
        0.4: "#F1C40F",
        0.7: "#E67E22",
        1.0: "#E74C3C",
      },
    }).addTo(mapa);

    // Traer los marcadores de conductores al frente del calor.
    for (const marcador of markersRef.current.values()) {
      if (marcador.setZIndexOffset) marcador.setZIndexOffset(1000);
    }
  }, [verDemanda, zonas]);

  const botonHoras = (h, txt) => (
    <button onClick={() => setHoras(h)}
      style={{ padding: "6px 12px", marginRight: 6, fontSize: 12,
        cursor: "pointer",
        background: horas === h ? "var(--morado)" : "var(--panel)",
        color: horas === h ? "white" : "var(--gris)",
        border: "1px solid var(--borde)", borderRadius: 6 }}>
      {txt}
    </button>
  );

  const totalServicios = zonas.reduce((s, z) => s + z.intensidad, 0);

  return (
    <div>
      <h2>
        Central de despacho{" "}
        <span style={{
          fontSize: 13,
          color: conectado ? "var(--verde)" : "var(--gris)",
          marginLeft: 8,
        }}>
          ● {conectado ? "conectado" : "conectando..."} — {enMapa} en el mapa
        </span>
      </h2>

      <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 10, fontSize: 13, flexWrap: "wrap" }}>
        <span><span style={{ color: "#2ECC71" }}>●</span> Disponible</span>
        <span><span style={{ color: "#7B6EF6" }}>●</span> Ocupado</span>
        <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer", marginLeft: 8 }}>
          <input
            type="checkbox"
            checked={verDemanda}
            onChange={(e) => setVerDemanda(e.target.checked)}
            style={{ cursor: "pointer" }}
          />
          Ver demanda
        </label>
      </div>

      {verDemanda && (
        <div style={{ marginBottom: 10 }}>
          <div style={{ marginBottom: 8 }}>
            {botonHoras(3, "3h")}
            {botonHoras(12, "12h")}
            {botonHoras(24, "24h")}
            {botonHoras(168, "7 dias")}
            {botonHoras(720, "30 dias")}
          </div>
          {errorCalor && <div className="error">{errorCalor}</div>}
          <div style={{ display: "flex", gap: 16, alignItems: "center", fontSize: 12, color: "var(--gris)", flexWrap: "wrap" }}>
            <span>Zonas: <b style={{ color: "var(--texto)" }}>{zonas.length}</b></span>
            <span>Servicios: <b style={{ color: "var(--texto)" }}>{totalServicios}</b></span>
            <span style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: 8 }}>
              Menor
              <span style={{ width: 90, height: 10, borderRadius: 5, display: "inline-block",
                background: "linear-gradient(to right, #2ECC71, #F1C40F, #E67E22, #E74C3C)" }}></span>
              Mayor demanda
            </span>
          </div>
        </div>
      )}

      <div id="mapa-vivo" style={{
        height: "70vh",
        borderRadius: 14,
        border: "1px solid var(--borde)",
        overflow: "hidden",
      }} />
    </div>
  );
}