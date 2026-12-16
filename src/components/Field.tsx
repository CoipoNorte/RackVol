import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { copiar, fmt, parseNum } from "../lib/format";

/** Botón de copiar al portapapeles con confirmación visual. */
export function BotonCopiar({ texto, etiqueta }: { texto: string; etiqueta: string }) {
  const [ok, setOk] = useState(false);

  const onClick = async () => {
    const hecho = await copiar(texto);
    if (hecho) {
      setOk(true);
      window.setTimeout(() => setOk(false), 1400);
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      title={`Copiar ${etiqueta}`}
      aria-label={`Copiar ${etiqueta}`}
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${
        ok
          ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300"
          : "border-slate-700 bg-slate-800/70 text-slate-300 hover:border-sky-500/60 hover:text-sky-300"
      }`}
    >
      {ok ? <Check size={15} /> : <Copy size={15} />}
    </button>
  );
}

/** Contenedor con etiqueta, campo y botón de copiar. */
export function CampoBase({
  etiqueta,
  textoCopia,
  ayuda,
  children,
}: {
  etiqueta: string;
  textoCopia: string;
  ayuda?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <span className="mb-1 block truncate text-xs font-medium text-slate-400">{etiqueta}</span>
      <div className="flex items-center gap-1.5">
        <div className="min-w-0 flex-1">{children}</div>
        <BotonCopiar texto={textoCopia} etiqueta={etiqueta} />
      </div>
      {ayuda && <p className="mt-1 text-[11px] leading-tight text-slate-500">{ayuda}</p>}
    </div>
  );
}

const claseInput =
  "w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20";

interface NumCampoProps {
  etiqueta: string;
  valor: number;
  onChange: (v: number) => void;
  unidad?: string;
  min?: number;
  max?: number;
  decimales?: number;
  ayuda?: string;
}

/** Campo numérico que permite escribir libremente (coma o punto decimal). */
export function NumCampo({
  etiqueta,
  valor,
  onChange,
  unidad,
  min = 0,
  max,
  decimales = 2,
  ayuda,
}: NumCampoProps) {
  const [texto, setTexto] = useState(String(valor));

  useEffect(() => {
    // Sincroniza el texto solo cuando el valor cambia desde fuera (p. ej. al seleccionar otro rack)
    setTexto((prev) => (parseNum(prev) === valor ? prev : String(valor)));
  }, [valor]);

  const onInput = (t: string) => {
    setTexto(t);
    const n = parseNum(t);
    if (!Number.isNaN(n) && n >= min && (max === undefined || n <= max)) onChange(n);
  };

  return (
    <CampoBase
      etiqueta={etiqueta}
      ayuda={ayuda}
      textoCopia={`${fmt(valor, decimales)}${unidad ? ` ${unidad}` : ""}`}
    >
      <div className="relative">
        <input
          type="text"
          inputMode="decimal"
          value={texto}
          onChange={(e) => onInput(e.target.value)}
          className={`${claseInput} ${unidad ? "pr-12" : ""}`}
        />
        {unidad && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">
            {unidad}
          </span>
        )}
      </div>
    </CampoBase>
  );
}

export function TextoCampo({
  etiqueta,
  valor,
  onChange,
}: {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
}) {
  return (
    <CampoBase etiqueta={etiqueta} textoCopia={valor}>
      <input
        type="text"
        value={valor}
        maxLength={24}
        onChange={(e) => onChange(e.target.value)}
        className={claseInput}
      />
    </CampoBase>
  );
}

export function SelectCampo<T extends string>({
  etiqueta,
  valor,
  opciones,
  onChange,
  textoCopia,
}: {
  etiqueta: string;
  valor: T;
  opciones: { valor: T; texto: string }[];
  onChange: (v: T) => void;
  textoCopia: string;
}) {
  return (
    <CampoBase etiqueta={etiqueta} textoCopia={textoCopia}>
      <select
        value={valor}
        onChange={(e) => onChange(e.target.value as T)}
        className={claseInput}
      >
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
    </CampoBase>
  );
}

/** Fila de dato calculado (solo lectura) con botón de copiar. */
export function DatoCalculado({
  etiqueta,
  valor,
  unidad,
  decimales = 2,
  destacado = false,
}: {
  etiqueta: string;
  valor: number;
  unidad?: string;
  decimales?: number;
  destacado?: boolean;
}) {
  const texto = fmt(valor, decimales);
  return (
    <div
      className={`flex items-center gap-2 rounded-xl border p-2.5 ${
        destacado ? "border-sky-500/40 bg-sky-500/10" : "border-slate-800 bg-slate-900/60"
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11px] font-medium uppercase tracking-wide text-slate-400">
          {etiqueta}
        </p>
        <p className={`truncate font-semibold tabular-nums ${destacado ? "text-sky-300" : "text-slate-100"}`}>
          {texto}
          {unidad && <span className="ml-1 text-xs font-normal text-slate-400">{unidad}</span>}
        </p>
      </div>
      <BotonCopiar texto={`${texto}${unidad ? ` ${unidad}` : ""}`} etiqueta={etiqueta} />
    </div>
  );
}
