import { BrowserRouter, Routes, Route, NavLink, Navigate, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Conductores from "./pages/Conductores";
import CarrerasHoy from "./pages/CarrerasHoy";
import ConductorDetalle from "./pages/ConductorDetalle";
import MapaVivo from "./pages/MapaVivo";
import Metricas from "./pages/Metricas";
import { getToken, clearToken, getNombre } from "./api";
import "./styles.css";

function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // Cerrar el menú automáticamente al cambiar de ruta en celular
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  if (!getToken()) return <Navigate to="/" replace />;

  return (
    <div className="layout">
      {/* Botón flotante para abrir menú en móviles */}
      <button 
        className="menu-toggle-btn" 
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Abrir menú"
      >
        {sidebarOpen ? "✕" : "☰"}
      </button>

      {/* Overlay oscuro de fondo cuando se abre el menú en móvil */}
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)}></div>
      )}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="marca">GeoDriver</div>
        <NavLink to="/panel" end className={({ isActive }) => (isActive ? "activo" : "")}>Dashboard</NavLink>
        <NavLink to="/panel/conductores" className={({ isActive }) => (isActive ? "activo" : "")}>Conductores</NavLink>
        <NavLink to="/panel/carreras" className={({ isActive }) => (isActive ? "activo" : "")}>Carreras de hoy</NavLink>
        <NavLink to="/panel/mapa" className={({ isActive }) => (isActive ? "activo" : "")}>Mapa en vivo</NavLink>
        <NavLink to="/panel/metricas" className={({ isActive }) => (isActive ? "activo" : "")}>Metricas</NavLink>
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
      </Routes>
    </BrowserRouter>
  );
}
