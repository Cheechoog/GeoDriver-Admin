import { useEffect, useMemo, useState } from "react";
import api, { esSuperAdmin } from "../api";
import Boton from "../componentes/Boton";
import Mensaje from "../componentes/Mensaje";
import Cabeza from "../componentes/Cabeza";

/**
 * ════════════════════════════════════════════════════════════
 *  Tarifa del taximetro — lo que cobra la flota entera.
 * ════════════════════════════════════════════════════════════
 *
 *  Antes cada conductor escribia el banderazo en su telefono, asi
 *  que dos taxis de la misma empresa podian cobrarle distinto al
 *  mismo cliente. Ahora sale de aca y la app la baja al entrar.
 *
 *  POR QUE HAY SIMULADOR
 *  Nadie sabe de memoria que pasa con el total si el kilometro
 *  sube $100. La unica forma honesta de decidir una tarifa es ver
 *  cuanto termina pagando una carrera de verdad, y verlo ANTES de
 *  guardar — porque despues de guardar ya lo estan pagando los
 *  clientes. La formula es la misma del motor de la app:
 *
 *      taximetro = banderazo + (km x porKm) + (min x porMinuto)
 *      total     = max(taximetro, minimo) + recargos
 * ════════════════════════════════════════════════════════════
 */

const CAMPOS = [
  { k: "banderazo", t: "Banderazo", d: "Lo que marca apenas arranca la carrera." },
  { k: "minimo", t: "Cobro minimo", d: "Piso del cobro. Una carrera corta nunca baja de aqui." },
  { k: "porKm", t: "Por kilometro", d: "Se suma por cada kilometro recorrido." },
  { k: "porMinuto", t: "Por minuto", d: "Se suma por el tiempo, incluso detenido en un semaforo." },
];

const RECARGOS = [
  { k: "recargoFp", t: "Fuera de perimetro", d: "Cuando la carrera sale del casco urbano." },
  { k: "recargoDomicilio", t: "Domicilio", d: "Cuando el taxi lleva un encargo, no una persona." },
  { k: "recargoNocturno", t: "Nocturno", d: "Recargo por horario." },
];

const pesos = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });
const money = (n) => "$ " + pesos.format(Math.round(Number(n) || 0));

/** Solo digitos: un peso no tiene centavos ni signos. */
const soloNumero = (txt) => {
  const limpio = String(txt).replace(/[^\d]/g, "");
  return limpio === "" ? "" : String(Number(limpio));
};

export default function Taximetro() {
  const [t, setT] = useState(null);
  const [original, setOriginal] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  // Carrera de ejemplo para el simulador. 5 km y 15 minutos es un
  // recorrido tipico de Armenia, no un numero redondo cualquiera.
  const [km, setKm] = useState(5);
  const [min, setMin] = useState(15);
  const [conFp, setConFp] = useState(false);
  const [conDom, setConDom] = useState(false);
  const [conNoct, setConNoct] = useState(false);

  const puedeEditar = esSuperAdmin();

  async function cargar() {
    setCargando(true); setError("");
    try {
      const d = await api.tarifa();
      setT({ ...d });
      setOriginal({ ...d });
    } catch (err) {
      setError(err.message);
    } finally { setCargando(false); }
  }

  useEffect(() => { cargar(); }, []);

  const sucio = useMemo(() => {
    if (!t || !original) return false;
    return [...CAMPOS, ...RECARGOS].some((c) => String(t[c.k]) !== String(original[c.k]));
  }, [t, original]);

  const sim = useMemo(() => {
    if (!t) return null;
    const n = (k) => Number(t[k]) || 0;
    const taximetro = n("banderazo") + km * n("porKm") + min * n("porMinuto");
    const base = Math.max(taximetro, n("minimo"));
    const recargos =
      (conFp ? n("recargoFp") : 0) +
      (conDom ? n("recargoDomicilio") : 0) +
      (conNoct ? n("recargoNocturno") : 0);
    return { taximetro, base, recargos, total: base + recargos, aplicoMinimo: n("minimo") > taximetro };
  }, [t, km, min, conFp, conDom, conNoct]);

  function cambiar(k, valor) {
    setT((p) => ({ ...p, [k]: soloNumero(valor) }));
    setAviso("");
  }

  async function guardar() {
    setError(""); setAviso(""); setGuardando(true);
    try {
      const cuerpo = {};
      [...CAMPOS, ...RECARGOS].forEach((c) => { cuerpo[c.k] = Number(t[c.k]) || 0; });
      const d = await api.guardarTarifa(cuerpo);
      setT({ ...d });
      setOriginal({ ...d });
      setAviso("Tarifa guardada. Los conductores la reciben la proxima vez que abran la app.");
    } catch (err) {
      setError(err.message);
    } finally { setGuardando(false); }
  }

  if (cargando) return <div className="aviso">Cargando la tarifa...</div>;
  if (!t) return <Mensaje tono="error">{error || "No se pudo leer la tarifa."}</Mensaje>;

  const minimoInutil = Number(t.minimo) < Number(t.banderazo);

  return (
    <div>
      <Cabeza
        titulo="Tarifa del taximetro"
        acciones={puedeEditar && (
          <>
            <Boton onClick={cargar} disabled={guardando}>Descartar cambios</Boton>
            <Boton tono="principal" onClick={guardar} disabled={!sucio || guardando}>
              {guardando ? "Guardando..." : "Guardar tarifa"}
            </Boton>
          </>
        )}
      />

      <p className="parrafo">
        Esto es lo que cobra la flota entera. Antes cada conductor lo configuraba
        en su propio telefono, asi que dos taxis podian cobrarle distinto al mismo
        cliente por el mismo recorrido. La app baja estos valores al entrar y los
        guarda, asi el taximetro sigue funcionando sin señal.
      </p>

      <Mensaje tono="error">{error}</Mensaje>
      <Mensaje tono="ok">{aviso}</Mensaje>

      {!puedeEditar && (
        <Mensaje tono="alerta">
          Estas viendo la tarifa en modo lectura. Solo el super administrador
          puede cambiarla, porque un error aca le cambia el precio a todos los
          taxis a la vez.
        </Mensaje>
      )}

      {minimoInutil && (
        <Mensaje tono="alerta">
          <b>El cobro minimo esta por debajo del banderazo.</b>{" "}
          Como el taximetro arranca en el banderazo, ese minimo no se va a
          aplicar nunca. No rompe nada, pero no esta haciendo lo que parece.
        </Mensaje>
      )}

      <div className="tarifa-grid">
        <div>
          <h3 className="sub">Cobro</h3>
          {CAMPOS.map((c) => (
            <div className="campo-tarifa" key={c.k}>
              <div className="etiq">
                <b>{c.t}</b>
                <span>{c.d}</span>
              </div>
              <div className="valor-pesos">
                <span className="signo">$</span>
                <input
                  value={t[c.k] ?? ""}
                  onChange={(e) => cambiar(c.k, e.target.value)}
                  disabled={!puedeEditar}
                  inputMode="numeric"
                  aria-label={c.t}
                />
              </div>
            </div>
          ))}

          <h3 className="sub">Recargos</h3>
          {RECARGOS.map((c) => (
            <div className="campo-tarifa" key={c.k}>
              <div className="etiq">
                <b>{c.t}</b>
                <span>{c.d}</span>
              </div>
              <div className="valor-pesos">
                <span className="signo">$</span>
                <input
                  value={t[c.k] ?? ""}
                  onChange={(e) => cambiar(c.k, e.target.value)}
                  disabled={!puedeEditar}
                  inputMode="numeric"
                  aria-label={c.t}
                />
              </div>
            </div>
          ))}

          {t.actualizadaEn && (
            <p className="pie-tarifa">
              Ultimo cambio: {new Date(t.actualizadaEn).toLocaleString("es-CO")}
              {t.actualizadaPor ? ` — ${t.actualizadaPor}` : ""}
            </p>
          )}
        </div>

        {/* ---- Simulador ---- */}
        <div className="simulador">
          <div className="sim-cab">
            <span className="rotulo">Simulador</span>
            <h4>Cuanto cobraria esta carrera</h4>
          </div>

          <label className="sim-control">
            <span>Distancia <b>{km} km</b></span>
            <input type="range" min="1" max="40" step="1"
              value={km} onChange={(e) => setKm(Number(e.target.value))} />
          </label>

          <label className="sim-control">
            <span>Duracion <b>{min} min</b></span>
            <input type="range" min="1" max="90" step="1"
              value={min} onChange={(e) => setMin(Number(e.target.value))} />
          </label>

          <div className="sim-recargos">
            <label><input type="checkbox" checked={conFp} onChange={(e) => setConFp(e.target.checked)} /> Fuera de perimetro</label>
            <label><input type="checkbox" checked={conDom} onChange={(e) => setConDom(e.target.checked)} /> Domicilio</label>
            <label><input type="checkbox" checked={conNoct} onChange={(e) => setConNoct(e.target.checked)} /> Nocturno</label>
          </div>

          <div className="sim-desglose">
            <div><span>Banderazo</span><b>{money(t.banderazo)}</b></div>
            <div><span>{km} km</span><b>{money(km * (Number(t.porKm) || 0))}</b></div>
            <div><span>{min} min</span><b>{money(min * (Number(t.porMinuto) || 0))}</b></div>
            {sim.aplicoMinimo && (
              <div className="ajuste">
                <span>Sube al minimo</span><b>{money(sim.base - sim.taximetro)}</b>
              </div>
            )}
            {sim.recargos > 0 && (
              <div><span>Recargos</span><b>{money(sim.recargos)}</b></div>
            )}
          </div>

          <div className="sim-total">
            <span>Total</span>
            <strong>{money(sim.total)}</strong>
          </div>

          {sucio && (
            <p className="sim-nota">
              Estas viendo el resultado de los valores <b>sin guardar</b>.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
