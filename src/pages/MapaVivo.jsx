import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.heat";
import { Client } from "@stomp/stompjs";
import { api, WS_URL, getEmpresaVista } from "../api";
import { tokens } from "../estilos/tokens.js";
import Segmento from "../componentes/Segmento";
import Chip from "../componentes/Chip";
import Mensaje from "../componentes/Mensaje";
import Cabeza from "../componentes/Cabeza";

// OJO al tocar este archivo: acá viven el WebSocket (STOMP) y Leaflet.
// El refactor visual NO cambió nada de la lógica de conexión, del
// reconciliado de marcadores ni del ciclo de vida del mapa. Lo único
// que se movió fueron los colores, que antes estaban escritos a mano
// dentro del componente y ahora salen de tokens.css.

const CENTRO_ARMENIA = [4.5339, -75.6811];

function popupHtml(c, color) {
  return `
    <b>${c.nombre}</b><br/>
    ${c.placa || "sin placa"}<br/>
    <span style="color:${color}">${c.estadoTrabajo}</span><br/>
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

  // Se leen una vez por render; getComputedStyle no es gratis y esto
  // se llama por cada marcador que se pinta.
  const c = tokens();
  // Verde = libre para trabajar. Naranja = ya tiene pasajero.
  // El oro NO se usa aca: es el color de la marca y en un mapa
  // compite con los nombres de calle.
  const colorDe = (estado) => (estado === "OCUPADO" ? c.alerta : c.dinero);

  function iconoPorEstado(estado) {
    return L.divIcon({
      className: "",
      html: `<div class="pin" style="--c:${colorDe(estado)}"></div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });
  }

  function pintar(cd) {
    if (cd.latitud == null || cd.longitud == null) return;
    const mapa = mapaRef.current;
    if (!mapa) return;

    let marcador = markersRef.current.get(cd.id);
    if (marcador) {
      marcador.setLatLng([cd.latitud, cd.longitud]);
      marcador.setIcon(iconoPorEstado(cd.estadoTrabajo));
      marcador.setPopupContent(popupHtml(cd, colorDe(cd.estadoTrabajo)));
    } else {
      marcador = L.marker([cd.latitud, cd.longitud], {
        icon: iconoPorEstado(cd.estadoTrabajo),
        zIndexOffset: 1000,
      }).addTo(mapa).bindPopup(popupHtml(cd, colorDe(cd.estadoTrabajo)));
      markersRef.current.set(cd.id, marcador);
    }
    setEnMapa(markersRef.current.size);
  }

  function reconciliar(lista) {
    const idsFrescos = new Set(lista.map((x) => x.id));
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

    // ── El mapa base ──────────────────────────────────────────
    // ANTES: mosaicos claros de OpenStreetMap invertidos por CSS.
    // Invertir un mapa claro NUNCA da un mapa oscuro bueno: los
    // verdes y marrones quedan de un gris lodoso y el relieve
    // asoma como manchas. Era lo que se veia sucio.
    //
    // AHORA: Dark Gray Canvas de Esri, un mapa disenado oscuro
    // desde el origen. Sin clave, sin filtros. Viene en dos capas
    // a proposito: el lienzo va debajo de los marcadores y los
    // nombres de calles van ENCIMA, que es como lo hace Uber.
    // Asi un conductor nunca tapa el nombre de la calle donde
    // esta, que es justo el dato que se necesita leer.
    //
    // Si algun dia Esri tambien pide clave, el respaldo es volver
    // a la linea de OpenStreetMap con className "mapa-oscuro".
    const ESRI = "https://services.arcgisonline.com/ArcGIS/rest/services/Canvas";

    // maxNativeZoom es la clave: Esri solo tiene mosaicos hasta el
    // nivel 16. Sin esto, al acercar mas Leaflet le pedia niveles
    // que no existen y Esri devolvia cuadros grises que dicen
    // "Map data not yet available". Con maxNativeZoom, Leaflet
    // agranda el ultimo nivel bueno: se ve un poco mas blando pero
    // el mapa nunca se rompe. maxZoom queda en 19 para que el
    // conductor pueda seguir acercando.
    const NIVEL_MAX_ESRI = 16;

    L.tileLayer(ESRI + "/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
      attribution: "Esri, HERE, Garmin, (c) OpenStreetMap",
      maxNativeZoom: NIVEL_MAX_ESRI,
      maxZoom: 19,
    }).addTo(mapa);

    L.tileLayer(ESRI + "/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}", {
      maxNativeZoom: NIVEL_MAX_ESRI,
      maxZoom: 19,
      pane: "shadowPane",
    }).addTo(mapa);
    mapaRef.current = mapa;

    api.conductoresEnMapa(getEmpresaVista())
      .then(reconciliar)
      .catch((e) => console.error("Error foto inicial:", e.message));

    const intervaloRefresco = setInterval(() => {
      api.conductoresEnMapa(getEmpresaVista())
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
            pintar(JSON.parse(msg.body));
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
      if (mapaRef.current) mapaRef.current.remove();
      markersRef.current.clear();
      heatRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!verDemanda) return;
    setErrorCalor("");
    api.mapaCalor(horas).then(setZonas).catch((e) => setErrorCalor(e.message));
  }, [verDemanda, horas]);

  useEffect(() => {
    if (!verDemanda || zonas.length === 0) {
      if (heatRef.current) {
        mapaRef.current.removeLayer(heatRef.current);
        heatRef.current = null;
      }
      return;
    }

    // Máximo real de la ciudad en este rango de horas. Leaflet lo usa
    // para saber dónde poner los colores cálidos.
    const maxDemanda = Math.max(...zonas.map((z) => z.intensidad), 1);
    const puntosCalor = zonas.map((z) => [z.lat, z.lng, z.intensidad]);

    if (!heatRef.current) {
      heatRef.current = L.heatLayer(puntosCalor, {
        radius: 20,        // Radio fijo: evita la mancha gigante
        blur: 15,
        max: maxDemanda,
        minOpacity: 0.35,  // Para que no se pierdan los puntos chicos
        maxZoom: 15,
        gradient: {
          0.1: c.calor[0],
          0.3: c.calor[1],
          0.5: c.calor[2],
          0.7: c.calor[3],
          1.0: c.calor[4],
        },
      }).addTo(mapaRef.current);
    } else {
      heatRef.current.setLatLngs(puntosCalor);
      heatRef.current.setOptions({ max: maxDemanda });
    }

    // Los conductores siempre por encima del mapa de calor.
    for (const marcador of markersRef.current.values()) {
      if (marcador.setZIndexOffset) marcador.setZIndexOffset(1000);
    }
  }, [verDemanda, zonas]);

  const totalServicios = zonas.reduce((s, z) => s + z.intensidad, 0);

  return (
    <div>
      <Cabeza
        titulo="Central de despacho"
        acciones={
          <>
            <Chip tono={conectado ? "ok" : "espera"}>
              {conectado ? "Conectado" : "Conectando..."}
            </Chip>
            <Chip tono="neutro" punto={false}>{enMapa} en el mapa</Chip>
          </>
        }
      />

      <div className="leyenda">
        <span><i className="punto-leyenda libre" /> Disponible</span>
        <span><i className="punto-leyenda ocupado" /> Ocupado</span>
        <label>
          <input
            type="checkbox"
            checked={verDemanda}
            onChange={(e) => setVerDemanda(e.target.checked)}
          />
          Ver demanda
        </label>
      </div>

      {verDemanda && (
        <>
          <div className="barra-acciones">
            <Segmento
              etiqueta="Rango de horas"
              valor={horas}
              alCambiar={setHoras}
              opciones={[
                { v: 3, t: "3h" },
                { v: 12, t: "12h" },
                { v: 24, t: "24h" },
                { v: 168, t: "7 dias" },
                { v: 720, t: "30 dias" },
              ]}
            />
          </div>

          <Mensaje tono="error">{errorCalor}</Mensaje>

          <div className="leyenda">
            <span>Zonas: <b>{zonas.length}</b></span>
            <span>Servicios: <b>{totalServicios}</b></span>
            <span className="escala-calor">
              Menor <i className="rampa" /> Mayor demanda
            </span>
          </div>
        </>
      )}

      <div id="mapa-vivo" className="mapa-caja" />
    </div>
  );
}
