import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.heat";
import { Client } from "@stomp/stompjs";
import { api, WS_URL } from "../api";

const CENTRO_ARMENIA = [4.5339, -75.6811];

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

    // CARTO empezó a exigir clave y estampa "API KEY REQUIRED" sobre
    // los mosaicos. OpenStreetMap no pide clave ni limita peticiones
    // — importante porque el panel lo van a mirar varios. Es claro,
    // así que se oscurece por CSS (ver .mapa-oscuro en styles.css).
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "(c) OpenStreetMap",
      maxZoom: 19,
      className: "mapa-oscuro",
    }).addTo(mapa);
    mapaRef.current = mapa;

    api.conductoresEnMapa()
      .then(reconciliar)
      .catch((e) => console.error("Error foto inicial:", e.message));

    const intervaloRefresco = setInterval(() => {
      api.conductoresEnMapa()
        .then(reconciliar)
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
    });
    cliente.activate();
    clienteRef.current = cliente;

    return () => {
      clearInterval(intervaloRefresco);
      if (clienteRef.current) clienteRef.current.deactivate();
      if (mapaRef.current) {
        mapaRef.current.remove();
      }
      markersRef.current.clear();
      heatRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!verDemanda) return;
    setErrorCalor("");
    api.mapaCalor(horas)
      .then(setZonas)
      .catch((e) => setErrorCalor(e.message));
  }, [verDemanda, horas]);

  useEffect(() => {
    if (!verDemanda || zonas.length === 0) {
      if (heatRef.current) {
        mapaRef.current.removeLayer(heatRef.current);
        heatRef.current = null;
      }
      return;
    }

    // BUSCAMOS EL MÁXIMO REAL DE LA CIUDAD EN ESTE RANGO DE HORAS
    const maxDemanda = Math.max(...zonas.map((z) => z.intensidad), 1); 

    // LE PASAMOS LA INTENSIDAD CRUDA A LEAFLET SIN HACER MATEMÁTICA RARA
    const puntosCalor = zonas.map((z) => [z.lat, z.lng, z.intensidad]);

    if (!heatRef.current) {
      heatRef.current = L.heatLayer(puntosCalor, {
        radius: 20,         // RADIO FIJO de 20px. Evita la "mancha gigante" y los errores gráficos
        blur: 15,           // Difuminado proporcional
        max: maxDemanda,    // Leaflet usa esto para saber dónde poner los colores cálidos
        minOpacity: 0.35,   // Base para que no se pierdan los puntos pequeños
        maxZoom: 15,        // En zoom 15 los puntos llegan a su tope de intensidad visual
        gradient: {
          0.1: "#4a148c",   // Morado (poco servicio)
          0.3: "#9c27b0",   // Fucsia
          0.5: "#e53935",   // Rojo (movimiento medio)
          0.7: "#fb8c00",   // Naranja (caliente)
          1.0: "#ffeb3b",   // Amarillo (alta saturación de servicios)
        },
      }).addTo(mapaRef.current);
      
    } else {
      heatRef.current.setLatLngs(puntosCalor);
      heatRef.current.setOptions({ max: maxDemanda }); 
    }

    // Asegurar que los conductores siempre se vean por encima del mapa de calor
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
          {conectado ? "conectado" : "conectando..."} - {enMapa} en el mapa
        </span>
      </h2>

      <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 10, fontSize: 13, flexWrap: "wrap" }}>
        <span><span style={{ color: "#2ECC71" }}>&#9679;</span> Disponible</span>
        <span><span style={{ color: "#7B6EF6" }}>&#9679;</span> Ocupado</span>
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
                background: "linear-gradient(to right, #4a148c, #9c27b0, #e53935, #fb8c00, #ffeb3b)" }}></span>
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
