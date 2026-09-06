import { useEffect, useState } from "react";
import { api } from "../api";
import {
  BarChart, Bar, AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid
} from "recharts";
import { tokens } from "../estilos/tokens.js";
import Tarjeta from "../componentes/Tarjeta";
import Tabla from "../componentes/Tabla";
import Segmento from "../componentes/Segmento";
import Grafico from "../componentes/Grafico";
import Mensaje from "../componentes/Mensaje";
import Cabeza from "../componentes/Cabeza";

export default function Metricas() {
  const [dias, setDias] = useState(30);
  const [totales, setTotales] = useState(null);
  const [tendencia, setTendencia] = useState([]);
  const [horas, setHoras] = useState([]);
  const [barrios, setBarrios] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    api.metricasTotales(dias).then(setTotales).catch((e) => setError(e.message));
    api.gananciasDiariasGlobal(dias).then(setTendencia).catch((e) => setError(e.message));
    api.metricasHorasPico(dias).then(setHoras).catch((e) => setError(e.message));
    api.metricasBarrios(dias).then(setBarrios).catch((e) => setError(e.message));
  }, [dias]);

  // Recharts pide los colores en JavaScript. Se leen del :root, no se
  // copian: tokens.css sigue siendo el unico lugar donde viven.
  const c = tokens();

  const cop = (v) => "$" + Number(v || 0).toLocaleString("es-CO", { maximumFractionDigits: 0 });
  const diaCorto = (f) => (f ? f.slice(5) : "");
  const horaLabel = (h) => String(h).padStart(2, "0") + "h";

  const cajaTooltip = {
    background: c.superficie,
    border: `1px solid ${c.linea}`,
    borderRadius: 12,
  };

  // Tabla recibe filas, no indices: se numera antes de pasarlas.
  const barriosNumerados = barrios.map((b, i) => ({ ...b, puesto: i + 1 }));

  return (
    <div>
      <Cabeza
        titulo="Metricas del negocio"
        acciones={
          <Segmento
            etiqueta="Periodo"
            valor={dias}
            alCambiar={setDias}
            opciones={[
              { v: 7, t: "7 dias" },
              { v: 30, t: "30 dias" },
              { v: 90, t: "90 dias" },
            ]}
          />
        }
      />

      <Mensaje tono="error">{error}</Mensaje>

      <div className="tarjetas">
        <Tarjeta titulo={`Facturado (${dias} dias)`} tono="plata"
          valor={totales ? cop(totales.facturado) : "-"} />
        <Tarjeta titulo="Carreras completadas" valor={totales?.carreras ?? "-"} />
        <Tarjeta titulo="Ticket promedio" valor={totales ? cop(totales.ticketPromedio) : "-"} />
        <Tarjeta titulo="Kilometros totales"
          valor={totales ? Number(totales.kmTotales).toFixed(1) + " km" : "-"} />
      </div>

      <Grafico titulo="Tendencia de ingresos" hayDatos={tendencia.length > 0}>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={tendencia}>
            <defs>
              <linearGradient id="gradIngresos" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={c.acento} stopOpacity={0.55} />
                <stop offset="100%" stopColor={c.acento} stopOpacity={0.04} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={c.linea} />
            <XAxis dataKey="fecha" tickFormatter={diaCorto} stroke={c.tenue} fontSize={11} />
            <YAxis stroke={c.tenue} fontSize={11} tickFormatter={(v) => "$" + v / 1000 + "k"} />
            <Tooltip
              contentStyle={cajaTooltip}
              labelStyle={{ color: c.texto }}
              formatter={(v) => [cop(v), "Ingresos"]} />
            <Area type="monotone" dataKey="ganancias" stroke={c.acento}
                  strokeWidth={2} fill="url(#gradIngresos)" />
          </AreaChart>
        </ResponsiveContainer>
      </Grafico>

      <Grafico
        titulo="Horas pico"
        nota="Carreras por franja horaria. Sirve para saber a que hora conviene tener mas conductores conectados."
        hayDatos={horas.length > 0}
      >
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={horas}>
            <CartesianGrid strokeDasharray="3 3" stroke={c.linea} />
            <XAxis dataKey="hora" tickFormatter={horaLabel} stroke={c.tenue} fontSize={11} />
            <YAxis stroke={c.tenue} fontSize={11} allowDecimals={false} />
            <Tooltip
              contentStyle={cajaTooltip}
              labelStyle={{ color: c.texto }}
              labelFormatter={(h) => horaLabel(h) + " - " + horaLabel(h + 1)}
              formatter={(v) => [v, "Carreras"]} />
            <Bar dataKey="carreras" fill={c.acento} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Grafico>

      <section className="grafico-bloque">
        <h3>Barrios con mas carreras</h3>
        <Tabla
          columnas={[
            { t: "#", ancho: 48, r: (b) => b.puesto },
            { t: "Barrio o zona de recogida", r: (b) => <b>{b.barrio}</b> },
            { t: "Carreras", r: (b) => b.carreras },
          ]}
          filas={barriosNumerados}
          clave={(b) => b.barrio}
          vacio="Sin datos en el periodo."
        />
      </section>
    </div>
  );
}
