import { BrowserRouter, Routes, Route, NavLink, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Conductores from "./pages/Conductores";
import CarrerasHoy from "./pages/CarrerasHoy";
import ConductorDetalle from "./pages/ConductorDetalle";
import MapaVivo from "./pages/MapaVivo";
import Metricas from "./pages/Metricas";
import MapaCalor from "./pages/MapaCalor";
import { getToken, clearToken, getNombre } from "./api";
import "./styles.css";

function Layout({ children }) {
  if (!getToken()) return <Navigate to="/" replace />;
  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="marca">GeoDriver</div>
        <NavLink to="/panel" end className={({ isActive }) => (isActive ? "activo" : "")}>Dashboard</NavLink>
        <NavLink to="/panel/conductores" className={({ isActive }) => (isActive ? "activo" : "")}>Conductores</NavLink>
        <NavLink to="/panel/carreras" className={({ isActive }) => (isActive ? "activo" : "")}>Carreras de hoy</NavLink>
        <NavLink to="/panel/mapa" className={({ isActive }) => (isActive ? "activo" : "")}>Mapa en vivo</NavLink>
        <NavLink to="/panel/metricas" className={({ isActive }) => (isActive ? "activo" : "")}>Metricas</NavLink>
        <NavLink to="/panel/mapa-calor" className={({ isActive }) => (isActive ? "activo" : "")}>Mapa de calor</NavLink>
        <div className="abajo">
          <div style={{ color: "var(--gris)", fontSize: 12, padding: "0 14px 8px" }}>{getNombre()}</div>
          <a href="/" onClick={() => clearToken()}>Cerrar sesion</a>
        </div>
      </aside>
      <main className="contenido">{children}</main>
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
        <Route path="/panel/mapa-calor" element={<Layout><MapaCalor /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}


