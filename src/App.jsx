import { BrowserRouter, Routes, Route, NavLink, Navigate, Link } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Conductores from "./pages/Conductores";
import CarrerasHoy from "./pages/CarrerasHoy";
import ConductorDetalle from "./pages/ConductorDetalle";
import MapaVivo from "./pages/MapaVivo";
import Metricas from "./pages/Metricas";
import Grupos from "./pages/Grupos";
import Contactos from "./pages/Contactos";
import Empresas from "./pages/Empresas";
import Plantillas from "./pages/Plantillas";
import Taximetro from "./pages/Taximetro";
import { api, getToken, clearToken, getNombre, getRol, esSuperAdmin, getEmpresaVista, setEmpresaVista } from "./api";
import Confirmacion from "./componentes/Confirmacion";
import MarcaTramo from "./componentes/MarcaTramo";
import "./styles.css";

// ============================================================
// NAVEGACION
// Escritorio: pestanas arriba, todas las secciones a la vista.
// Celular: barra de pestanas abajo, estilo app.
//
// En la barra de abajo solo caben cinco destinos comodos, y las
// secciones son ocho. Las tres que sobran (Empresas, Metricas y
// Mensajes) van en una sexta pestana "Mas", que ademas es donde
// vive cerrar sesion. Antes esas estaban escondidas en el menu del
// avatar y nadie las encontraba.
// ============================================================

const SECCIONES = [
  { a: "/panel",             txt: "Dashboard",       corto: "Inicio",  fin: true },
  { a: "/panel/conductores", txt: "Conductores",     corto: "Conductores" },
  { a: "/panel/contactos",   txt: "Contactos",       corto: "Contactos" },
  { a: "/panel/grupos",      txt: "Grupos",          corto: "Grupos" },
  { a: "/panel/empresas",    txt: "Empresas",        corto: "Empresas", soloSuper: true },
  { a: "/panel/carreras",    txt: "Carreras de hoy", corto: "Carreras" },
  { a: "/panel/mapa",        txt: "Mapa en vivo",    corto: "Mapa" },
  { a: "/panel/metricas",    txt: "Metricas",        corto: "Metricas" },
  { a: "/panel/plantillas",  txt: "Mensajes",        corto: "Mensajes" },
  { a: "/panel/taximetro",   txt: "Taximetro",       corto: "Taximetro", soloSuper: true },
];

const EN_PISO = ["/panel", "/panel/conductores", "/panel/grupos", "/panel/carreras", "/panel/mapa"];
const EN_HOJA = ["/panel/empresas", "/panel/metricas", "/panel/plantillas", "/panel/taximetro", "/panel/contactos"];

const ICONOS = {
  "/panel": <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  "/panel/conductores": <><circle cx="12" cy="8" r="3.4" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></>,
  "/panel/grupos": <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4L3 21l1.1-3.3A8.4 8.4 0 1 1 21 11.5z" />,
  "/panel/carreras": <><path d="M5 17h14M6.5 17V9.5L8 6h8l1.5 3.5V17M6.5 10h11" /><circle cx="8.5" cy="17.5" r="1.6" /><circle cx="15.5" cy="17.5" r="1.6" /></>,
  "/panel/mapa": <><path d="M9 3 3 5.5v15L9 18l6 3 6-2.5v-15L15 6z" /><path d="M9 3v15M15 6v15" /></>,
  mas: <><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></>,
};

const claseActiva = ({ isActive }) => (isActive ? "activo" : "");

function iniciales(nombre) {
  return (nombre || "?").trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
}

function rolLegible(rol) {
  if (rol === "SUPER_ADMIN") return "Super administrador";
  if (rol === "ADMIN") return "Administrador";
  return "Conductor";
}

// Selector de empresa: solo lo ve el SUPER_ADMIN. Al cambiar recarga
// la pagina entera a proposito: cada seccion vuelve a pedir sus datos
// ya filtrados, sin sincronizar estado entre seis pantallas.
function SelectorEmpresa() {
  const [empresas, setEmpresas] = useState([]);
  const [valor, setValor] = useState(getEmpresaVista());

  useEffect(() => {
    if (!esSuperAdmin()) return;
    let vivo = true;
    api.empresas()
      .then((d) => { if (vivo) setEmpresas(d || []); })
      .catch(() => { if (vivo) setEmpresas([]); });
    return () => { vivo = false; };
  }, []);

  if (!esSuperAdmin()) return null;

  function cambiar(e) {
    const id = e.target.value;
    setValor(id);
    setEmpresaVista(id);
    window.location.reload();
  }

  return (
    <span className="chip-emp">
      <select value={valor} onChange={cambiar} aria-label="Empresa que estas viendo">
        <option value="">Todas las empresas</option>
        {empresas.map((e) => (
          <option key={e.id} value={e.id}>{e.nombre}</option>
        ))}
      </select>
    </span>
  );
}

// Menu del avatar, solo en escritorio. Antes el avatar cerraba sesion
// de un clic, sin decirlo y sin confirmar.
function MenuUsuario({ alSalir }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef(null);
  const nombre = getNombre();

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e) => { if (caja.current && !caja.current.contains(e.target)) setAbierto(false); };
    const tecla = (e) => { if (e.key === "Escape") setAbierto(false); };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [abierto]);

  return (
    <div className="usuario" ref={caja} data-abierto={abierto ? "si" : "no"}>
      <button className="disparador" onClick={() => setAbierto(!abierto)} aria-haspopup="menu" aria-expanded={abierto}>
        <span className="av">{iniciales(nombre)}</span>
        <span className="nombre-corto">{(nombre || "").split(" ")[0]}</span>
        <i className="flecha" />
      </button>

      {abierto && (
        <div className="menu" role="menu">
          <div className="quien">
            <b>{nombre || "Sin nombre"}</b>
            <small>{rolLegible(getRol())}</small>
          </div>
          <button className="salir" onClick={() => { setAbierto(false); alSalir(); }}>
            Cerrar sesion
          </button>
        </div>
      )}
    </div>
  );
}

function Layout({ children }) {
  const [hoja, setHoja] = useState(false);
  const [confirmar, setConfirmar] = useState(null);

  if (!getToken()) return <Navigate to="/" replace />;

  const nombre = getNombre();
  const visibles = SECCIONES.filter((s) => !s.soloSuper || esSuperAdmin());
  const enPiso = visibles.filter((s) => EN_PISO.includes(s.a));
  const enHoja = visibles.filter((s) => EN_HOJA.includes(s.a));

  function pedirSalida() {
    setHoja(false);
    setConfirmar({
      titulo: "Cerrar sesion",
      texto: `Vas a salir del panel como ${nombre}. Vas a tener que volver a entrar con tu celular y tu contrasena.`,
      textoAceptar: "Cerrar sesion",
      peligro: true,
      alAceptar: () => {
        clearToken();
        window.location.href = "/";
      },
    });
  }

  return (
    <div className="layout">
      <Confirmacion datos={confirmar} cerrar={() => setConfirmar(null)} />

      <header className="techo">
        <div className="techo-in">
          <MarcaTramo />

          <nav className="tabs">
            {visibles.map((s) => (
              <NavLink key={s.a} to={s.a} end={s.fin} className={claseActiva}>{s.txt}</NavLink>
            ))}
          </nav>

          <div className="techo-der">
            <SelectorEmpresa />
            <MenuUsuario alSalir={pedirSalida} />
          </div>
        </div>
      </header>

      <main className="contenido">{children}</main>

      {hoja && <div className="hoja-velo" onClick={() => setHoja(false)} />}
      {hoja && (
        <div className="hoja" role="menu">
          <div className="quien">
            <b>{nombre || "Sin nombre"}</b>
            <small>{rolLegible(getRol())}</small>
          </div>
          {enHoja.map((s) => (
            <Link key={s.a} to={s.a} onClick={() => setHoja(false)}>{s.txt}</Link>
          ))}
          <div className="separador" />
          <button className="salir" onClick={pedirSalida}>Cerrar sesion</button>
        </div>
      )}

      <div className="piso">
        <nav>
          {enPiso.map((s) => (
            <NavLink key={s.a} to={s.a} end={s.fin} className={claseActiva} onClick={() => setHoja(false)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">{ICONOS[s.a]}</svg>
              <span>{s.corto}</span>
            </NavLink>
          ))}
          <a
            href="#"
            className={hoja ? "activo" : ""}
            onClick={(e) => { e.preventDefault(); setHoja(!hoja); }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">{ICONOS.mas}</svg>
            <span>Mas</span>
          </a>
        </nav>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/panel" element={<Layout><Dashboard /></Layout>} />
        <Route path="/panel/conductores" element={<Layout><Conductores /></Layout>} />
        <Route path="/panel/conductores/:id" element={<Layout><ConductorDetalle /></Layout>} />
        <Route path="/panel/carreras" element={<Layout><CarrerasHoy /></Layout>} />
        <Route path="/panel/mapa" element={<Layout><MapaVivo /></Layout>} />
        <Route path="/panel/metricas" element={<Layout><Metricas /></Layout>} />
        <Route path="/panel/grupos" element={<Layout><Grupos /></Layout>} />
        <Route path="/panel/contactos" element={<Layout><Contactos /></Layout>} />
        <Route path="/panel/empresas" element={<Layout><Empresas /></Layout>} />
        <Route path="/panel/plantillas" element={<Layout><Plantillas /></Layout>} />
        <Route path="/panel/taximetro" element={<Layout><Taximetro /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
