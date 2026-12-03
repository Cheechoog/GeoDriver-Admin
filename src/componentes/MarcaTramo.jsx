// ============================================================
//  El lockup de Tramo: simbolo + nombre.
//  2 dic 2026
//
//  Antes era lockup_oscuro.png, un mapa de bits de 889x167 que
//  en pantallas densas se veia pixelado y que ademas traia el
//  nombre quemado adentro de la imagen.
//
//  Ahora es SVG EN LINEA, no <img>. Esa diferencia importa: un
//  SVG metido con <img> no puede usar las tipografias de la
//  pagina, y en linea si. Por eso el nombre es un <text> de
//  verdad, con la Saira Condensed que ya carga el panel.
//
//  Y como es texto, cambiar el nombre de la marca es editar una
//  palabra aca. No hay que redibujar ni reexportar nada.
// ============================================================

const NOMBRE = "Tramo";

export default function MarcaTramo({ className = "lockup" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 214 72"
      role="img"
      aria-label={NOMBRE}
      xmlns="http://www.w3.org/2000/svg"
    >
      <title>{NOMBRE}</title>

      {/* El simbolo, dibujado sobre un lienzo de 512 y encogido
          a 72 para que coincida con el icono de la app. */}
      <g transform="scale(0.140625)">
        <clipPath id="tramoMarco">
          <rect x="12" y="12" width="488" height="488" rx="118" />
        </clipPath>
        <g clipPath="url(#tramoMarco)">
          <rect x="12" y="12" width="488" height="488" fill="#1A1E24" />
          <path d="M86,150 L124,150 L96,214 L58,214 Z" fill="#AFB6BF" opacity=".85" />
          <path d="M140,150 L170,150 L142,214 L112,214 Z" fill="#AFB6BF" opacity=".85" />
          <path d="M186,150 L206,150 L178,214 L158,214 Z" fill="#AFB6BF" opacity=".5" />
          <path d="M186,146 L404,146 L404,210 L318,210 L318,420 L240,420 L240,210 L186,210 Z" fill="#ECEEF1" />
          <path
            d="M452,170 C440,268 352,318 300,370 C262,408 238,440 232,470
               L330,470 C338,448 358,424 392,392 C446,342 486,268 486,172 Z"
            fill="#D9B45B"
          />
          <path
            d="M436,182 C426,264 342,312 290,364 C256,400 234,434 228,470
               L316,470 C324,446 344,420 378,388 C430,338 468,266 470,180 Z"
            fill="#121519"
          />
          <path d="M444,214 C440,238 430,258 418,276 L404,266 C415,249 424,231 428,210 Z" fill="#ECEEF1" />
          <path d="M396,302 C384,316 370,330 356,344 L343,331 C357,318 371,304 383,291 Z" fill="#ECEEF1" />
          <path d="M326,370 C312,386 298,404 288,422 L272,412 C283,392 298,374 313,357 Z" fill="#ECEEF1" />
          <path d="M268,444 C262,456 258,464 255,470 L236,470 C240,460 245,449 252,436 Z" fill="#ECEEF1" />
          <path
            d="M414,66 a62,62 0 0,1 62,62 c0,44 -62,96 -62,96 s-62,-52 -62,-96 a62,62 0 0,1 62,-62 z"
            fill="#D9B45B"
          />
          <circle cx="414" cy="128" r="25" fill="#14171B" />
        </g>
        <rect
          x="12" y="12" width="488" height="488" rx="118"
          fill="none" stroke="#D9B45B" strokeWidth="20"
        />
      </g>

      {/* El nombre. Texto, no dibujo. */}
      <text
        x="88"
        y="51"
        fontFamily='"Saira Condensed", Inter, sans-serif'
        fontSize="48"
        fontWeight="700"
        letterSpacing="0.5"
        fill="#ECEEF1"
      >
        {NOMBRE}
      </text>
    </svg>
  );
}
