import { useEffect, useState } from "react";
import api from "../api";
import Boton from "../componentes/Boton";
import Mensaje from "../componentes/Mensaje";
import Cabeza from "../componentes/Cabeza";
import Chip from "../componentes/Chip";
import Confirmacion from "../componentes/Confirmacion";
import Vacio from "../componentes/Vacio";
import { exportarCSV } from "../exportar";

/**
 * ════════════════════════════════════════════════════════════
 *  Tarifas por destino — los 1184 barrios y pueblos.
 * ════════════════════════════════════════════════════════════
 *
 *  Hasta hoy esto solo se tocaba por SQL: cambiar una tarifa
 *  exigia entrar al contenedor de Postgres.
 *
 *  BUSCADOR PRIMERO
 *  Son mas de mil destinos. Una tabla con mil filas y sin
 *  buscador no es una herramienta, es un obstaculo. La busqueda
 *  la hace el backend con la misma normalizacion de tildes que
 *  usa el bot, asi que "penon" encuentra "El Peñón".
 *
 *  LAS TRES ZONAS
 *  Un destino premium cobra tarifa fija segun desde que zona de
 *  Armenia salga: Norte, Centro o Sur. Cuando las tres coinciden
 *  se muestra como "tarifa unica", que es como lo piensa quien
 *  despacha. El boton "=" copia la primera a las otras dos,
 *  porque es el caso mas comun y escribir el mismo numero tres
 *  veces invita a equivocarse en uno.
 * ════════════════════════════════════════════════════════════
 */

const FILTROS = [
  { v: "premium", t: "Con tarifa acordada" },
  { v: "sinTarifa", t: "Marcados sin precio" },
  { v: "todos", t: "Todos los destinos (1184)" },
  { v: "sinVerificar", t: "Sin verificar" },
];

const pesos = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });
const soloDigitos = (t) => {
  const l = String(t).replace(/[^\d]/g, "");
  return l === "" ? "" : String(Number(l));
};

export default function Tarifas() {
  const [datos, setDatos] = useState(null);
  const [resumen, setResumen] = useState(null);
  const [filas, setFilas] = useState([]);
  const [tocadas, setTocadas] = useState({});
  const [buscar, setBuscar] = useState("");
  // ★ ARRANCA EN "premium", NO EN "todos".
  //   Esta pantalla es la lista de precios de la empresa: los
  //   destinos con tarifa acordada, que son unas decenas. Los 1184
  //   barrios de la base son el universo del que salen, no lo que
  //   alguien viene a mirar aca — abrir con mil filas convierte la
  //   herramienta en un obstaculo.
  const [filtro, setFiltro] = useState("premium");
  const [pagina, setPagina] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [confirmar, setConfirmar] = useState(null);
  const [nuevo, setNuevo] = useState(null);

  async function cargar() {
    setCargando(true); setError("");
    try {
      const d = await api.barrios({ buscar, filtro, pagina, tam: 50 });
      setDatos(d);
      setFilas((d.destinos || []).map((b) => ({ ...b })));
      setTocadas({});
      api.resumenBarrios().then(setResumen).catch(() => {});
    } catch (e) { setError(e.message); }
    finally { setCargando(false); }
  }

  // Se espera a que deje de escribir: cada consulta recorre los
  // 1184 destinos en el servidor.
  useEffect(() => {
    const id = setTimeout(cargar, buscar ? 350 : 0);
    return () => clearTimeout(id);
  }, [buscar, filtro, pagina]);

  function cambiarBusqueda(v) { setBuscar(v); setPagina(0); }
  function cambiarFiltro(v) { setFiltro(v); setPagina(0); }

  function tocar(idx, campo, valor) {
    setFilas((p) => p.map((f, i) => (i === idx ? { ...f, [campo]: valor } : f)));
    setTocadas((t) => ({ ...t, [filas[idx].id]: true }));
    setAviso("");
  }

  /** Copia la tarifa Norte a las otras dos. */
  function igualar(idx) {
    const v = filas[idx].tarifaNorte;
    setFilas((p) => p.map((f, i) =>
      i === idx ? { ...f, tarifaCentro: v, tarifaSur: v } : f));
    setTocadas((t) => ({ ...t, [filas[idx].id]: true }));
  }

  const hayCambios = Object.keys(tocadas).length > 0;

  async function guardar() {
    setError(""); setAviso(""); setGuardando(true);
    try {
      const cambios = {};
      for (const f of filas) {
        if (!tocadas[f.id]) continue;
        cambios[f.id] = {
          id: f.id, nombre: f.nombre, esPremium: !!f.esPremium,
          tarifaNorte: f.tarifaNorte === "" || f.tarifaNorte == null ? null : Number(f.tarifaNorte),
          tarifaCentro: f.tarifaCentro === "" || f.tarifaCentro == null ? null : Number(f.tarifaCentro),
          tarifaSur: f.tarifaSur === "" || f.tarifaSur == null ? null : Number(f.tarifaSur),
          verificado: f.verificado,
        };
      }
      const r = await api.guardarBarrios(cambios);
      setAviso(`${r.guardados} destino(s) guardado(s). El bot ya cobra con los valores nuevos.`);
      await cargar();
    } catch (e) { setError(e.message); }
    finally { setGuardando(false); }
  }

  function pedirBorrado(f) {
    setConfirmar({
      titulo: `Borrar ${f.nombre}`,
      texto: "El destino desaparece y el bot deja de reconocerlo. Si un cliente lo escribe, no va a encontrar nada.",
      textoAceptar: "Borrar",
      peligro: true,
      alAceptar: async () => {
        try { await api.borrarBarrio(f.id); setAviso("Destino borrado"); await cargar(); }
        catch (e) { setError(e.message); }
      },
    });
  }

  async function crear() {
    if (!nuevo?.nombre?.trim()) { setError("El destino necesita un nombre"); return; }
    setError("");
    try {
      await api.crearBarrio({
        nombre: nuevo.nombre.trim(),
        comuna: nuevo.comuna || null,
        esPremium: !!nuevo.esPremium,
        tarifaNorte: nuevo.tarifa ? Number(nuevo.tarifa) : null,
        tarifaCentro: nuevo.tarifa ? Number(nuevo.tarifa) : null,
        tarifaSur: nuevo.tarifa ? Number(nuevo.tarifa) : null,
      });
      setNuevo(null);
      setAviso("Destino creado");
      await cargar();
    } catch (e) { setError(e.message); }
  }

  const unica = (f) =>
    f.tarifaNorte != null && f.tarifaNorte !== "" &&
    String(f.tarifaNorte) === String(f.tarifaCentro) &&
    String(f.tarifaNorte) === String(f.tarifaSur);

  if (cargando && !datos) return <div className="aviso">Cargando destinos...</div>;

  return (
    <div>
      <Confirmacion datos={confirmar} cerrar={() => setConfirmar(null)} />

      <Cabeza
        titulo="Tarifas fijas"
        conteo={datos?.total}
        acciones={
          <>
            <Boton onClick={() => setNuevo({ nombre: "", esPremium: true, tarifa: "" })}>
              Nuevo destino
            </Boton>
            <Boton tono="principal" onClick={guardar} disabled={!hayCambios || guardando}>
              {guardando ? "Guardando..." : `Guardar${hayCambios ? ` (${Object.keys(tocadas).length})` : ""}`}
            </Boton>
          </>
        }
      />

      <p className="parrafo">
        La lista de precios de la empresa: los destinos que se cobran a un valor
        acordado segun la zona de salida, en vez de taximetro. Todo lo que no
        este aca va por taximetro normal.
        {filtro !== "todos" && (
          <>
            {" "}Para agregar un barrio que ya existe, cambia el filtro a{" "}
            <b>Todos los destinos</b>, buscalo y prendele <b>Tarifa fija</b>.
          </>
        )}
      </p>

      <Mensaje tono="error">{error}</Mensaje>
      <Mensaje tono="ok">{aviso}</Mensaje>

      {resumen && (
        <div className="tiras">
          <div className="tira"><span>Con tarifa acordada</span><b className="plata">{pesos.format(resumen.premium)}</b></div>
          <div className="tira"><span>Van por taximetro</span><b>{pesos.format(resumen.total - resumen.premium)}</b></div>
          <div className="tira">
            <span>Premium sin tarifa</span>
            <b className={resumen.premiumSinTarifa > 0 ? "malo" : ""}>{pesos.format(resumen.premiumSinTarifa)}</b>
          </div>
          <div className="tira"><span>Destinos en la base</span><b>{pesos.format(resumen.total)}</b></div>
        </div>
      )}

      {resumen?.premiumSinTarifa > 0 && (
        <Mensaje tono="alerta">
          <b>{resumen.premiumSinTarifa} destino(s) marcados como tarifa fija pero sin precio.</b>{" "}
          El cliente que pida uno de esos no recibe ningun valor acordado. Usa el
          filtro "Premium sin tarifa" para encontrarlos.
        </Mensaje>
      )}

      {nuevo && (
        <div className="nuevo-destino">
          <input placeholder="Nombre del destino" value={nuevo.nombre}
            onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} autoFocus />
          <input placeholder="Comuna (opcional)" value={nuevo.comuna || ""}
            onChange={(e) => setNuevo({ ...nuevo, comuna: e.target.value })} />
          <label className="interruptor">
            <input type="checkbox" checked={!!nuevo.esPremium}
              onChange={(e) => setNuevo({ ...nuevo, esPremium: e.target.checked })} />
            <span>Tarifa fija</span>
          </label>
          {nuevo.esPremium && (
            <div className="valor-pesos">
              <span className="signo">$</span>
              <input value={nuevo.tarifa} inputMode="numeric" placeholder="0"
                onChange={(e) => setNuevo({ ...nuevo, tarifa: soloDigitos(e.target.value) })} />
            </div>
          )}
          <Boton tono="principal" mini onClick={crear}>Crear</Boton>
          <Boton mini onClick={() => setNuevo(null)}>Cancelar</Boton>
        </div>
      )}

      <div className="barra-acciones">
        <input className="buscador" value={buscar} placeholder="Buscar destino, alias o comuna..."
          onChange={(e) => cambiarBusqueda(e.target.value)} aria-label="Buscar destino" />
        <select value={filtro} onChange={(e) => cambiarFiltro(e.target.value)} aria-label="Filtro">
          {FILTROS.map((f) => <option key={f.v} value={f.v}>{f.t}</option>)}
        </select>
        <Boton onClick={() => exportarCSV("tarifas", [
          { t: "Destino", v: (b) => b.nombre },
          { t: "Comuna", v: (b) => b.comuna || "" },
          { t: "Zona", v: (b) => b.zona || "" },
          { t: "Tarifa fija", v: (b) => (b.esPremium ? "Si" : "No") },
          { t: "Norte", v: (b) => b.tarifaNorte ?? "" },
          { t: "Centro", v: (b) => b.tarifaCentro ?? "" },
          { t: "Sur", v: (b) => b.tarifaSur ?? "" },
          { t: "Verificado", v: (b) => (b.verificado ? "Si" : "No") },
        ], filas)} disabled={filas.length === 0}>
          Exportar pagina
        </Boton>
        {cargando && <span className="cuenta">Buscando...</span>}
      </div>

      {filas.length === 0 ? (
        <Vacio
          titulo={buscar ? "Sin resultados" : "Todavia no hay tarifas acordadas"}
          texto={buscar
            ? "Probá con otro nombre, o cambiá el filtro de arriba."
            : "Cambiá el filtro a Todos los destinos, buscá el barrio o municipio y prendele Tarifa fija."} />
      ) : (
        <>
          <div className="tabla-tarifas">
            <div className="fila-tarifa cabecera">
              <span>Destino</span>
              <span>Tarifa fija</span>
              <span>Norte</span>
              <span>Centro</span>
              <span>Sur</span>
              <span></span>
            </div>

            {filas.map((f, idx) => (
              <div className="fila-tarifa" key={f.id} data-tocada={tocadas[f.id] ? "si" : "no"}>
                <div className="destino">
                  <b>{f.nombre}</b>
                  <span className="sec">
                    {[f.comuna, f.zona].filter(Boolean).join(" · ") || "sin comuna"}
                    {unica(f) && <> · tarifa unica ${pesos.format(f.tarifaNorte)}</>}
                  </span>
                  {!f.verificado && <Chip tono="espera">Sin verificar</Chip>}
                </div>

                <label className="interruptor">
                  <input type="checkbox" checked={!!f.esPremium}
                    onChange={(e) => tocar(idx, "esPremium", e.target.checked)} />
                  <span>{f.esPremium ? "Si" : "No"}</span>
                </label>

                {["tarifaNorte", "tarifaCentro", "tarifaSur"].map((k) => (
                  <div className="valor-pesos" key={k}>
                    <span className="signo">$</span>
                    <input value={f[k] ?? ""} inputMode="numeric" disabled={!f.esPremium}
                      onChange={(e) => tocar(idx, k, soloDigitos(e.target.value))}
                      aria-label={`${k} de ${f.nombre}`} />
                  </div>
                ))}

                <div className="acciones-fila">
                  <Boton mini onClick={() => igualar(idx)} disabled={!f.esPremium}
                         title="Copiar la tarifa Norte a Centro y Sur">=</Boton>
                  <Boton tono="peligro" mini onClick={() => pedirBorrado(f)}>Borrar</Boton>
                </div>
              </div>
            ))}
          </div>

          {datos?.paginas > 1 && (
            <div className="paginador">
              <Boton mini disabled={pagina === 0} onClick={() => setPagina((p) => p - 1)}>Anterior</Boton>
              <span className="cuenta">Pagina {pagina + 1} de {datos.paginas}</span>
              <Boton mini disabled={pagina + 1 >= datos.paginas} onClick={() => setPagina((p) => p + 1)}>Siguiente</Boton>
            </div>
          )}
        </>
      )}
    </div>
  );
}
