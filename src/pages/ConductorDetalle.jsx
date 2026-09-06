import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../api";
import Tarjeta from "../componentes/Tarjeta";
import Tabla from "../componentes/Tabla";
import Boton from "../componentes/Boton";
import Mensaje from "../componentes/Mensaje";
import Cabeza from "../componentes/Cabeza";

export default function ConductorDetalle() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detalle, setDetalle] = useState(null);
  const [carreras, setCarreras] = useState([]);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vivo = true;
    setCargando(true);
    setError("");
    api.conductorDetalle(id)
      .then((d) => { if (vivo) setDetalle(d); })
      .catch((e) => { if (vivo) setError(e.message); })
      .finally(() => { if (vivo) setCargando(false); });

    // Las carreras del conductor pueden fallar si la ruta no esta
    // lista; no rompe el detalle, solo deja la lista vacia.
    api.carrerasDeConductor(id)
      .then((cs) => { if (vivo) setCarreras(cs || []); })
      .catch(() => { if (vivo) setCarreras([]); });

    return () => { vivo = false; };
  }, [id]);

  const cop = (v) => "$" + Number(v || 0).toLocaleString("es-CO");
  const fecha = (f) =>
    f ? new Date(f).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" }) : "-";

  const volver = () => navigate("/panel/conductores");
  const atras = <Boton onClick={volver}>Volver a conductores</Boton>;

  if (cargando) {
    return (<div>{atras}<div className="aviso">Cargando conductor...</div></div>);
  }
  if (error) {
    return (<div>{atras}<Mensaje tono="error">{error}</Mensaje></div>);
  }

  const columnas = [
    { t: "Orden",  r: (c) => c.numeroOrden || "-" },
    { t: "Estado", r: (c) => c.estado || "-" },
    { t: "Tarifa", r: (c) => cop(c.tarifa) },
    { t: "Km",     r: (c) => Number(c.distanciaKm || 0).toFixed(1) },
    { t: "Fecha",  r: (c) => c.fechaOriginal || fecha(c.finalizadaEn || c.creadaEn) },
  ];

  return (
    <div>
      <Cabeza titulo={detalle?.nombre || "Conductor"} acciones={atras} />
      <p className="parrafo">
        {detalle?.telefono || "-"}
        {detalle?.rol && detalle.rol !== "CONDUCTOR" ? ` — ${detalle.rol}` : ""}
      </p>

      <div className="tarjetas">
        <Tarjeta titulo="Vehiculo" valor={detalle?.placa || "Sin placa"}
          nota={`${detalle?.colorVehiculo || ""} ${detalle?.modeloVehiculo || ""}`.trim() || "Sin datos"} />
        <Tarjeta titulo="Nivel" valor={detalle?.nivel || "NOVATO"} nota={`${detalle?.puntos || 0} pts`} />
        <Tarjeta titulo="Carreras completadas" valor={detalle?.carrerasCompletadas || 0} />
        <Tarjeta titulo="Kilometros totales" valor={`${Number(detalle?.kmTotales || 0).toFixed(1)} km`} />
        <Tarjeta titulo="Ganancias totales" tono="plata" valor={cop(detalle?.gananciasTotales)} />
        <Tarjeta titulo="Ultima conexion" tono="tenue" valor={fecha(detalle?.ultimaConexion)} />
      </div>

      <h3>Ultimas carreras ({carreras.length})</h3>
      <Tabla
        columnas={columnas}
        filas={carreras.slice(0, 30)}
        clave={(c) => c.id}
        vacio="Sin carreras registradas todavia."
      />
    </div>
  );
}
