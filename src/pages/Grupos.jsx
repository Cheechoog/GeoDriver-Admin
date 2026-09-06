import { useEffect, useState } from "react";
import api, { getEmpresaVista } from "../api";
import Tabla from "../componentes/Tabla";
import Chip from "../componentes/Chip";
import Boton from "../componentes/Boton";
import Mensaje from "../componentes/Mensaje";
import Cabeza from "../componentes/Cabeza";

/**
 * Grupos de WhatsApp descubiertos por el bot.
 *
 * El bot los detecta solo al conectarse. Aca solo se ASIGNAN a una
 * empresa: de ahi sale de quien es cada servicio y a quien se le
 * cobra. No hay "crear grupo" a proposito, escribir un JID de 18
 * digitos a mano no es algo que se le pida a nadie.
 *
 * La asignacion es EN LOTE porque un admin puede tener cien grupos:
 * de uno en uno serian cien confirmaciones y un dia de trabajo.
 */
export default function Grupos() {
  const [grupos, setGrupos] = useState([]);
  const [empresas, setEmpresas] = useState([]);
  const [marcados, setMarcados] = useState([]);
  const [destino, setDestino] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  async function cargar() {
    setCargando(true); setError("");
    try {
      const [g, e] = await Promise.all([api.grupos(), api.empresas()]);
      setGrupos(g || []);
      setEmpresas(e || []);
    } catch (err) {
      setError(err.message);
    } finally { setCargando(false); }
  }

  useEffect(() => { cargar(); }, []);

  // Coherencia con el selector del techo: si se esta viendo una
  // empresa concreta, la tabla muestra solo sus grupos. Los grupos
  // sin asignar se siguen viendo siempre: son los que hay que repartir.
  const empresaVista = getEmpresaVista();
  const gruposVisibles = empresaVista
    ? grupos.filter((g) => g.empresaId == null || String(g.empresaId) === String(empresaVista))
    : grupos;

  const pendientes = grupos.filter((g) => !g.empresaId);

  function alternar(chatId) {
    setMarcados((p) => (p.includes(chatId) ? p.filter((x) => x !== chatId) : [...p, chatId]));
  }

  async function asignar() {
    if (marcados.length === 0) return;
    setError(""); setAviso("");
    try {
      const r = await api.asignarGrupos(marcados, destino ? Number(destino) : null);
      setAviso(`${r.asignados} grupo(s) asignado(s)`);
      setMarcados([]);
      await cargar();
    } catch (err) { setError(err.message); }
  }

  const nombreEmpresa = (id) => empresas.find((e) => e.id === id)?.nombre || "-";

  const columnas = [
    {
      t: "", ancho: 40,
      r: (g) => (
        <input
          type="checkbox"
          checked={marcados.includes(g.chatId)}
          onChange={() => alternar(g.chatId)}
          aria-label={`Marcar ${g.nombre}`}
        />
      ),
    },
    {
      t: "Grupo",
      r: (g) => (<><b>{g.nombre}</b><span className="sec">{g.chatId}</span></>),
    },
    {
      t: "Empresa",
      r: (g) => (g.empresaId
        ? nombreEmpresa(g.empresaId)
        : <Chip tono="espera">Sin asignar</Chip>),
    },
    {
      t: "Estado",
      r: (g) => <Chip tono={g.activo ? "ok" : "neutro"} punto={false}>{g.activo ? "Activo" : "Inactivo"}</Chip>,
    },
    {
      t: "Detectado",
      r: (g) => (g.fechaDescubrimiento
        ? new Date(g.fechaDescubrimiento).toLocaleDateString("es-CO")
        : "-"),
    },
  ];

  if (cargando) return <div className="aviso">Cargando grupos...</div>;

  return (
    <div>
      <Cabeza titulo="Grupos de WhatsApp" conteo={grupos.length} />
      <p className="parrafo">
        El bot detecta los grupos automaticamente. Asignalos a una empresa para
        que empiecen a atender servicios.
      </p>

      <Mensaje tono="error">{error}</Mensaje>
      <Mensaje tono="ok">{aviso}</Mensaje>

      {pendientes.length > 0 && (
        <Mensaje
          tono="alerta"
          accion={
            <Boton mini onClick={() => setMarcados(pendientes.map((g) => g.chatId))}>
              Marcar los pendientes
            </Boton>
          }
        >
          <b>{pendientes.length} grupo(s) sin empresa.</b>{" "}
          Mientras no tengan dueno, no se sabe a quien cobrarle sus servicios.
        </Mensaje>
      )}

      <div className="barra-acciones">
        <span className="cuenta">{marcados.length} marcado(s)</span>
        <select value={destino} onChange={(e) => setDestino(e.target.value)} aria-label="Empresa destino">
          <option value="">Sin empresa (desasignar)</option>
          {empresas.map((e) => (
            <option key={e.id} value={e.id}>{e.nombre}</option>
          ))}
        </select>
        <Boton tono="principal" disabled={marcados.length === 0} onClick={asignar}>
          Asignar
        </Boton>
      </div>

      <Tabla
        columnas={columnas}
        filas={gruposVisibles}
        clave={(g) => g.chatId}
        vacio="El bot todavia no ha detectado ningun grupo."
      />
    </div>
  );
}
