import { BrowserRouter, Routes, Route, NavLink, Navigate, Link, useLocation } from "react-router-dom";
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
import Tarifas from "./pages/Tarifas";
import { api, getToken, clearToken, getNombre, getRol, esSuperAdmin, getEmpresaVista, setEmpresaVista } from "./api";
import Confirmacion from "./componentes/Confirmacion";
import MarcaTramo from "./componentes/MarcaTramo";
import "./styles.css";

// ============================================================
// NAVEGACION
// ============================================================
//  ★ POR QUE HAY UN SOLO GRUPO
//  Las secciones pasaron de cinco a once en dos dias y la fila se
//  partia en dos lineas. Las tres de configuracion se tocan una
//  vez y no se vuelven a mirar, asi que son las unicas que vale la
//  pena guardar en un cajon.
//
//  Se agrupa SOLO la configuracion. Todo lo que se usa a diario
//  queda plano y a un clic; esconderlo en cajones costaba dos
//  clics para lo mas frecuente y dejaba la barra medio vacia, que
//  es peor que una barra llena.
//
//  Celular: barra de pestanas abajo con los cinco destinos de uso
//  diario, y el resto en la hoja de "Mas", ahi si con los mismos
//  titulos de grupo para que las dos navegaciones se parezcan.
// ============================================================

const NAV = [
  { a: "/panel",             txt: "Dashboard",     corto: "Inicio", fin: true },
  { a: "/panel/carreras",    txt: "Carreras",      corto: "Carreras" },
  { a: "/panel/mapa",        txt: "Mapa en vivo",  corto: "Mapa" },
  { a: "/panel/contactos",   txt: "Contactos",     corto: "Contactos" },
  { a: "/panel/conductores", txt: "Conductores",   corto: "Conductores" },
  { a: "/panel/grupos",      txt: "Grupos",        corto: "Grupos" },
  { a: "/panel/empresas",    txt: "Empresas",      soloSuper: true },
  { a: "/panel/metricas",    txt: "Metricas",      corto: "Metricas" },

  // Lo unico agrupado. Son las tres pantallas que se tocan una vez
  // y no se vuelven a mirar: las tarifas, el taximetro y los textos
  // que recibe el cliente. Meter tambien lo del dia a dia en cajones
  // obligaba a dos clics para llegar a lo que mas se usa, y dejaba
  // la barra medio vacia.
  { grupo: "Configuracion", items: [
    { a: "/panel/tarifas",    txt: "Tarifas fijas" },
    { a: "/panel/taximetro",  txt: "Taximetro", soloSuper: true },
    { a: "/panel/plantillas", txt: "Mensajes al cliente" },
  ]},
];

/** Los cinco de uso diario, que son los que van en la barra de abajo. */
const EN_PISO = ["/panel", "/panel/carreras", "/panel/mapa", "/panel/conductores", "/panel/contactos"];

/** Todas las hojas del arbol, ya filtradas por rol. */
function entradasVisibles() {
  const fuera = [];
  for (const n of NAV) {
    const hijos = n.grupo ? n.items : [n];
    for (const h of hijos) {
      if (h.soloSuper && !esSuperAdmin()) continue;
      fuera.push(h);
    }
  }
  return fuera;
}

/** El menu de un grupo. Mismo patron que el menu del avatar. */
function GrupoNav({ grupo, items }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef(null);
  const { pathname } = useLocation();

  // El grupo se marca activo cuando la pagina abierta es una de las
  // suyas. Sin esto, al entrar a Tarifas la barra entera queda
  // apagada y uno no sabe donde esta parado.
  const activo = items.some((i) => pathname === i.a);

  useEffect(() => { setAbierto(false); }, [pathname]);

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
    <div className="grupo-nav" ref={caja} data-abierto={abierto ? "si" : "no"}>
      <button
        className={activo ? "activo" : ""}
        onClick={() => setAbierto(!abierto)}
        aria-haspopup="menu"
        aria-expanded={abierto}
      >
        {grupo}
        <i className="flecha" />
      </button>

      {abierto && (
        <div className="menu-grupo" role="menu">
          {items.map((i) => (
            <NavLink key={i.a} to={i.a} className={claseActiva} role="menuitem">
              {i.txt}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

// Iconos de la barra de abajo. Solo los cinco del piso: en
// escritorio la navegacion es de texto y no los necesita.
const ICONOS = {
  "/panel": <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  "/panel/carreras": <><path d="M5 17h14M6.5 17V9.5L8 6h8l1.5 3.5V17M6.5 10h11" /><circle cx="8.5" cy="17.5" r="1.6" /><circle cx="15.5" cy="17.5" r="1.6" /></>,
  "/panel/mapa": <><path d="M9 3 3 5.5v15L9 18l6 3 6-2.5v-15L15 6z" /><path d="M9 3v15M15 6v15" /></>,
  "/panel/conductores": <><circle cx="12" cy="8" r="3.4" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></>,
  "/panel/contactos": <><path d="M20 21v-2a4 4 0 0 0-3-3.87" /><path d="M4 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" /><circle cx="10" cy="7" r="3.2" /><path d="M16.5 3.6a4 4 0 0 1 0 6.8" /></>,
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
  const visibles = entradasVisibles();
  const enPiso = EN_PISO.map((a) => visibles.find((v) => v.a === a)).filter(Boolean);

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
            {NAV.map((n) => {
              if (!n.grupo) {
                return (
                  <NavLink key={n.a} to={n.a} end={n.fin} className={claseActiva}>{n.txt}</NavLink>
                );
              }
              const items = n.items.filter((i) => !i.soloSuper || esSuperAdmin());
              if (items.length === 0) return null;
              return <GrupoNav key={n.grupo} grupo={n.grupo} items={items} />;
            })}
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
          {NAV.map((n) => {
            const hijos = (n.grupo ? n.items : [n])
              .filter((i) => (!i.soloSuper || esSuperAdmin()) && !EN_PISO.includes(i.a));
            if (hijos.length === 0) return null;
            return (
              <div key={n.grupo || n.a} className="hoja-grupo">
                {n.grupo && <span className="titulo-grupo">{n.grupo}</span>}
                {hijos.map((i) => (
                  <Link key={i.a} to={i.a} onClick={() => setHoja(false)}>{i.txt}</Link>
                ))}
              </div>
            );
          })}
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
        <Route path="/panel/tarifas" element={<Layout><Tarifas /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
