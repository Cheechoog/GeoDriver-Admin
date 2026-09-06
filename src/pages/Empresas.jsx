import { useEffect, useState } from "react";
import api, { esSuperAdmin } from "../api";
import Tabla from "../componentes/Tabla";
import Chip from "../componentes/Chip";
import Boton from "../componentes/Boton";
import Mensaje from "../componentes/Mensaje";
import Cabeza from "../componentes/Cabeza";

/**
 * Empresas — solo el SUPER_ADMIN.
 *
 * Cada empresa es un administrador con sus conductores y sus grupos.
 * Suspender una NO corta las carreras en curso: dejar a un cliente
 * tirado en la calle por una factura no se hace. Lo que se corta es
 * tomar servicios nuevos.
 */
export default function Empresas() {
  const [lista, setLista] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [creando, setCreando] = useState(false);
  const [form, setForm] = useState({ nombre: "", contacto: "", telefono: "", plan: "", diaCorte: "" });

  async function cargar() {
    setCargando(true); setError("");
    try { setLista((await api.empresas()) || []); }
    catch (err) { setError(err.message); }
    finally { setCargando(false); }
  }

  useEffect(() => { cargar(); }, []);

  async function crear(e) {
    e.preventDefault();
    setError("");
    try {
      await api.crearEmpresa({ ...form, diaCorte: form.diaCorte ? Number(form.diaCorte) : null });
      setForm({ nombre: "", contacto: "", telefono: "", plan: "", diaCorte: "" });
      setCreando(false);
      await cargar();
    } catch (err) { setError(err.message); }
  }

  async function cambiarEstado(id, estado) {
    setError("");
    try { await api.estadoEmpresa(id, estado); await cargar(); }
    catch (err) { setError(err.message); }
  }

  // El color del estado salia de tres hex escritos a mano.
  const tonoEstado = (e) => (e === "ACTIVA" ? "ok" : e === "MORA" ? "espera" : "mal");

  const columnas = [
    { t: "Empresa", r: (e) => <b>{e.nombre}</b> },
    {
      t: "Contacto",
      r: (e) => (<>{e.contacto || "-"}<span className="sec">{e.telefono || ""}</span></>),
    },
    { t: "Plan",   r: (e) => e.plan || "-" },
    { t: "Corte",  r: (e) => (e.diaCorte ? `Dia ${e.diaCorte}` : "-") },
    { t: "Estado", r: (e) => <Chip tono={tonoEstado(e.estado)}>{e.estado}</Chip> },
    {
      t: "Cambiar a",
      r: (e) => (
        <select
          value={e.estado}
          onChange={(ev) => cambiarEstado(e.id, ev.target.value)}
          aria-label={`Estado de ${e.nombre}`}
        >
          <option value="ACTIVA">Activa</option>
          <option value="MORA">En mora</option>
          <option value="SUSPENDIDA">Suspendida</option>
        </select>
      ),
    },
  ];

  if (!esSuperAdmin()) {
    return <div className="aviso">Esta seccion es solo para el super administrador.</div>;
  }
  if (cargando) return <div className="aviso">Cargando empresas...</div>;

  return (
    <div>
      <Cabeza
        titulo="Empresas"
        conteo={lista.length}
        acciones={
          <Boton tono={creando ? "sec" : "principal"} onClick={() => setCreando(!creando)}>
            {creando ? "Cancelar" : "Nueva empresa"}
          </Boton>
        }
      />
      <p className="parrafo">
        Cada empresa es un administrador con sus conductores y sus grupos.
      </p>

      <Mensaje tono="error">{error}</Mensaje>

      {creando && (
        <form onSubmit={crear} className="barra-acciones">
          <input placeholder="Nombre" required value={form.nombre}
                 onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
          <input placeholder="Contacto" value={form.contacto}
                 onChange={(e) => setForm({ ...form, contacto: e.target.value })} />
          <input placeholder="Celular" value={form.telefono}
                 onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
          <input placeholder="Plan" value={form.plan}
                 onChange={(e) => setForm({ ...form, plan: e.target.value })} />
          <input placeholder="Dia de corte" type="number" min="1" max="31" value={form.diaCorte}
                 onChange={(e) => setForm({ ...form, diaCorte: e.target.value })} />
          <Boton tono="principal" type="submit">Crear</Boton>
        </form>
      )}

      <Tabla columnas={columnas} filas={lista} clave={(e) => e.id}
             vacio="Todavia no hay empresas cargadas." />
    </div>
  );
}
