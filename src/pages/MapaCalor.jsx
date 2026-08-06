import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.heat";
import { api } from "../api";

const CENTRO_ARMENIA = [4.5339, -75.6811];

export default function MapaCalor() {
  const mapaRef = useRef(null);
  const heatRef = useRef(null);
  const [horas, setHoras] = useState(24);
  const [zonas, setZonas] = useState([]);
  const [error, setError] = useState("");

  // Iniciar el mapa una sola vez
  useEffect(() => {
    const mapa = L.map("mapa-calor").setView(CENTRO_ARMENIA, 13);
    mapaRef.current = mapa;
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: "&copy; OpenStreetMap &copy; CARTO",
      maxZoom: 19,
    }).addTo(mapa);
    return () => { mapa.remove(); mapaRef.current = null; };
  }, []);

  // Cargar zonas cuando cambia la ventana de tiempo
  useEffect(() => {
    setError("");
    api.mapaCalor(horas).then(setZonas).catch((e) => setError(e.message));
  }, [horas]);

  // Pintar la capa de calor difusa cada vez que cambian los datos
  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa) return;

    // Quitar capa anterior
    if (heatRef.current) {
      mapa.removeLayer(heatRef.current);
      heatRef.current = null;
    }
    if (zonas.length === 0) return;

    const max = Math.max(...zonas.map((z) => z.intensidad));
    // Formato de leaflet.heat: [lat, lng, intensidad_normalizada 0..1]
    const puntos = zonas.map((z) => [z.lat, z.lng, z.intensidad / max]);

    heatRef.current = L.heatLayer(puntos, {
      radius: 35,        // radio de cada punto de calor (px)
      blur: 25,          // difuminado (mientras mas alto, mas suave)
      maxZoom: 17,
      max: 1.0,
      minOpacity: 0.35,
      // Degradado profesional verde -> amarillo -> naranja -> rojo
      gradient: {
        0.0: "#2ECC71",
        0.4: "#F1C40F",
        0.7: "#E67E22",
        1.0: "#E74C3C",
      },
    }).addTo(mapa);
  }, [zonas]);

  const botonHoras = (h, txt) => (
    <button onClick={() => setHoras(h)}
      style={{ padding: "7px 14px", marginRight: 8, fontSize: 13,
        background: horas === h ? "var(--morado)" : "var(--panel)",
        color: horas === h ? "white" : "var(--gris)",
        border: "1px solid var(--borde)" }}>
      {txt}
    </button>
  );

  const totalServicios = zonas.reduce((s, z) => s + z.intensidad, 0);

  return (
    <div>
      <h2>Mapa de calor de demanda</h2>
      <div style={{ marginBottom: 14 }}>
        {botonHoras(3, "Ultimas 3h")}
        {botonHoras(12, "12h")}
        {botonHoras(24, "24h")}
        {botonHoras(168, "7 dias")}
        {botonHoras(720, "30 dias")}
      </div>
      {error && <div className="error">{error}</div>}
      <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 10, fontSize: 12, color: "var(--gris)" }}>
        <span>Zonas: <b style={{ color: "var(--texto)" }}>{zonas.length}</b></span>
        <span>Servicios: <b style={{ color: "var(--texto)" }}>{totalServicios}</b></span>
        <span style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: 8 }}>
          Menor
          <span style={{ width: 90, height: 10, borderRadius: 5, display: "inline-block",
            background: "linear-gradient(to right, #2ECC71, #F1C40F, #E67E22, #E74C3C)" }}></span>
          Mayor demanda
        </span>
      </div>
      <div id="mapa-calor" style={{ height: "70vh", borderRadius: 14, border: "1px solid var(--borde)" }}></div>
      {zonas.length === 0 && !error && (
        <p style={{ color: "var(--gris)", fontSize: 13, marginTop: 10 }}>
          No hay demanda registrada en este periodo. A medida que lleguen servicios con barrio identificable, apareceran las zonas calientes.
        </p>
      )}
    </div>
  );
}