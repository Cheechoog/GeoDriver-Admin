import { useEffect, useState } from "react";
import api from "../api";

/**
 * Grupos de WhatsApp descubiertos por el bot.
 *
 * El bot los detecta solo al conectarse. Aca solo se ASIGNAN a una
 * empresa — de ahi sale de quien es cada servicio y a quien se le
 * cobra. No hay "crear grupo" a proposito: escribir un JID de 18
 * digitos a mano no es algo que se le pida a nadie.
 *
 * La asignacion es en lote porque un admin puede tener cien grupos:
 * de uno en uno serian cien confirmaciones.
 */
export default function Grupos() {
    const [grupos, setGrupos] = useState([]);
    const [empresas, setEmpresas] = useState([]);
    const [marcados, setMarcados] = useState([]);
    const [destino, setDestino] = useState("");
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");
    const [aviso, setAviso] = useState("");

    async function cargar() {
        setCargando(true); setError("");
        try {
            const [g, e] = await Promise.all([api.grupos(), api.empresas()]);
            setGrupos(g || []);
            setEmpresas(e || []);
        } catch (err) {
            setError(err.message);
        } finally { setCargando(false); }
    }

    useEffect(() => { cargar(); }, []);

    function alternar(chatId) {
        setMarcados((p) =>
            p.includes(chatId) ? p.filter((x) => x !== chatId) : [...p, chatId]);
    }

    const pendientes = grupos.filter((g) => !g.empresaId);

    function marcarPendientes() {
        setMarcados(pendientes.map((g) => g.chatId));
    }

    async function asignar() {
        if (marcados.length === 0) return;
        setError(""); setAviso("");
        try {
            const r = await api.asignarGrupos(marcados, destino ? Number(destino) : null);
            setAviso(`${r.asignados} grupo(s) asignado(s)`);
            setMarcados([]);
            await cargar();
        } catch (err) { setError(err.message); }
    }

    const nombreEmpresa = (id) =>
        empresas.find((e) => e.id === id)?.nombre || "—";

    if (cargando) return <div className="pagina"><p>Cargando grupos...</p></div>;

    return (
        <div className="pagina">
            <h2>Grupos de WhatsApp</h2>
            <p style={{ color: "var(--gris)", fontSize: 13 }}>
                El bot detecta los grupos automaticamente. Asignalos a una empresa
                para que empiecen a atender servicios.
            </p>

            {error && <div className="error">{error}</div>}
            {aviso && <div style={{ color: "var(--verde, #1c9c5b)", margin: "8px 0" }}>{aviso}</div>}

            {pendientes.length > 0 && (
                <div style={{
                    background: "#FFF6E0", border: "1px solid #E9C46A",
                    borderRadius: 8, padding: "10px 14px", margin: "12px 0"
                }}>
                    <strong>{pendientes.length} grupo(s) sin asignar.</strong>{" "}
                    Mientras no tengan empresa, no atienden servicios.{" "}
                    <button className="btn-sec" onClick={marcarPendientes}>
                        Marcar todos los pendientes
                    </button>
                </div>
            )}

            <div style={{
                display: "flex", gap: 10, alignItems: "center",
                margin: "14px 0", flexWrap: "wrap"
            }}>
                <span>{marcados.length} marcado(s)</span>
                <select value={destino} onChange={(e) => setDestino(e.target.value)}>
                    <option value="">— Sin empresa (desasignar) —</option>
                    {empresas.map((e) => (
                        <option key={e.id} value={e.id}>{e.nombre}</option>
                    ))}
                </select>
                <button className="btn-principal" disabled={marcados.length === 0} onClick={asignar}>
                    Asignar
                </button>
            </div>

            <table className="tabla">
                <thead>
                <tr>
                    <th style={{ width: 36 }}></th>
                    <th>Grupo</th>
                    <th>Empresa</th>
                    <th>Estado</th>
                    <th>Detectado</th>
                </tr>
                </thead>
                <tbody>
                {grupos.map((g) => (
                    <tr key={g.chatId}>
                        <td>
                            <input type="checkbox"
                                   checked={marcados.includes(g.chatId)}
                                   onChange={() => alternar(g.chatId)} />
                        </td>
                        <td>
                            <div>{g.nombre}</div>
                            <div style={{ fontSize: 11, color: "var(--gris)" }}>{g.chatId}</div>
                        </td>
                        <td>
                            {g.empresaId
                                ? nombreEmpresa(g.empresaId)
                                : <span style={{ color: "#B26A00" }}>Sin asignar</span>}
                        </td>
                        <td>{g.activo ? "Activo" : "Inactivo"}</td>
                        <td style={{ fontSize: 12 }}>
                            {g.fechaDescubrimiento
                                ? new Date(g.fechaDescubrimiento).toLocaleDateString()
                                : "—"}
                        </td>
                    </tr>
                ))}
                </tbody>
            </table>
        </div>
    );
}