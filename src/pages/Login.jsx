import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, setToken, setRol } from "../api";

export default function Login() {
  const [telefono, setTelefono] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const nav = useNavigate();

  async function entrar(e) {
    e.preventDefault();
    setError(""); setCargando(true);
    try {
      const r = await api.login(telefono.trim(), password);
      setToken(r.token);
      localStorage.setItem("nombre", r.nombre);
      // El rol decide que ve el panel: un ADMIN no ve el selector de
      // empresas ni la seccion de grupos. Es solo para la interfaz —
      // la seguridad real la aplica el backend con el token.
      setRol(r.rol);
      nav("/panel");
    } catch (err) {
      setError(err.message.includes("permisos")
        ? "Esta cuenta no tiene rol de administrador"
        : "Credenciales incorrectas o servidor no disponible");
    } finally { setCargando(false); }
  }

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={entrar}>
        <h1>GeoDriver</h1>
        <p>Panel de administracion</p>
        <input placeholder="Telefono" value={telefono}
               onChange={(e) => setTelefono(e.target.value)} />
        <input placeholder="Contrasena" type="password" value={password}
               onChange={(e) => setPassword(e.target.value)} />
        {error && <div className="error">{error}</div>}
        <button className="btn-principal" disabled={cargando}>
          {cargando ? "Verificando..." : "Ingresar"}
        </button>
      </form>
    </div>
  );
}
