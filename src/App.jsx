import { BrowserRouter, Routes, Route, NavLink, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Conductores from "./pages/Conductores";
import CarrerasHoy from "./pages/CarrerasHoy";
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
        <Route path="/panel/carreras" element={<Layout><CarrerasHoy /></Layout>} />
      </Routes>
    </BrowserRouter>
  );
}
