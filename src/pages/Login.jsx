import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, setToken, setRol } from "../api";
import lockup from "../assets/lockup_oscuro.png";
import fondo from "../assets/armenia_noche.jpg";

// ============================================================
// LOGIN
// La logica de entrada no cambia: api.login -> setToken -> nombre
// -> setRol -> /panel.
//
// CORRECCION 6 sep: la version anterior traia un celular real
// escrito como placeholder y como enlace de soporte. Era texto fijo,
// no un dato recordado, pero se lo mostraba a cualquiera que abriera
// el panel. Se saco. Si mas adelante queres poner un contacto de
// soporte, se llena la constante de abajo y la linea aparece sola.
// ============================================================

const SOPORTE = ""; // ej: "573001234567" (con indicativo, sin +)

export default function Login() {
  const [telefono, setTelefono] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const nav = useNavigate();

  async function entrar(e) {
    e.preventDefault();
    setError("");
    setCargando(true);
    try {
      const r = await api.login(telefono.trim(), password);
      setToken(r.token);
      localStorage.setItem("nombre", r.nombre);
      // El rol decide que secciones muestra el panel. Es solo interfaz:
      // la seguridad real la aplica el backend leyendo el token.
      setRol(r.rol);
      nav("/panel");
    } catch (err) {
      setError(
        err.message.includes("permisos")
          ? "Esta cuenta no tiene rol de administrador"
          : "Credenciales incorrectas o servidor no disponible"
      );
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="login-wrap">
      {/* Armenia de noche. La imagen ya viene desaturada y tenida hacia
          el azul del panel desde el archivo, para que se lea como parte
          de la interfaz y no como una foto pegada encima. */}
      <div className="escena">
        <img className="foto" src={fondo} alt="" aria-hidden="true" />
      </div>

      <div className="login-rejilla">
        <div className="login-izq">
          <img className="lockup" src={lockup} alt="GeoDriver" />
          <h1>
            Tu flota, tus grupos y tu plata en <b>una sola central</b>.
          </h1>
          <p>
            Plataforma de despacho hecha en Armenia, por alguien que maneja
            taxi. Sin planillas, sin llamadas perdidas, sin depender de que
            alguien este pegado al celular.
          </p>
          <div className="pruebas">
            <div className="prueba"><b>24/7</b><small>bot despachando</small></div>
            <div className="prueba"><b>GPS</b><small>en vivo</small></div>
            <div className="prueba"><b>Armenia</b><small>Quindio</small></div>
          </div>
        </div>

        <form className="login-card" onSubmit={entrar}>
          <h1>Entrar al panel</h1>
          <p>Usa el celular con el que te registraron como administrador.</p>

          <div className="campo">
            <label htmlFor="gd-tel">Celular</label>
            <input
              id="gd-tel"
              type="tel"
              inputMode="numeric"
              autoComplete="username"
              placeholder="Numero de celular"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
            />
          </div>

          <div className="campo">
            <label htmlFor="gd-pass">Contrasena</label>
            <input
              id="gd-pass"
              type="password"
              autoComplete="current-password"
              placeholder="Tu contrasena"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <div className="error">{error}</div>}

          <button className="btn-principal btn-bloque" disabled={cargando}>
            {cargando ? "Verificando..." : "Entrar"}
          </button>

          {SOPORTE && (
            <p className="login-pie">
              No podes entrar?{" "}
              <a href={`https://wa.me/${SOPORTE}`} target="_blank" rel="noreferrer">
                Escribinos por WhatsApp
              </a>
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
