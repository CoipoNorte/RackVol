import { useState, type ReactNode } from "react";
import { ChevronDown, LayoutGrid, Pencil, Plus } from "lucide-react";
import {
  PARED_LABEL,
  type Ambiente,
  type Pared,
  type Puerta,
  type Rack,
  type Resultados,
  type Terrario,
} from "../lib/calc";
import { fmt } from "../lib/format";
import { BotonCopiar, DatoCalculado, NumCampo, SelectCampo } from "./Field";

interface Props {
  terrario: Terrario;
  puerta: Puerta;
  ambiente: Ambiente;
  alturaProtegida: number;
  racks: Rack[];
  resultados: Resultados;
  presion: number;
  seleccionado: string | null;
  onTerrario: (patch: Partial<Terrario>) => void;
  onPuerta: (patch: Partial<Puerta>) => void;
  onAmbiente: (patch: Partial<Ambiente>) => void;
  onAlturaProtegida: (v: number) => void;
  onAgregar: () => void;
  onOrdenar: () => void;
  onEditar: (id: string) => void;
}

/** Bloque plegable del panel lateral. */
function Bloque({
  titulo,
  children,
  abierto = true,
  acento = "sky",
}: {
  titulo: string;
  children: ReactNode;
  abierto?: boolean;
  acento?: "sky" | "emerald" | "amber" | "violet";
}) {
  const [open, setOpen] = useState(abierto);
  const colores = {
    sky: "bg-sky-400",
    emerald: "bg-emerald-400",
    amber: "bg-amber-400",
    violet: "bg-violet-400",
  };
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/40">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between px-4 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <span className={`h-2 w-2 rounded-full ${colores[acento]}`} />
          {titulo}
        </span>
        <ChevronDown size={16} className={`text-slate-500 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="space-y-3 px-4 pb-4">{children}</div>}
    </section>
  );
}

export default function Sidebar(props: Props) {
  const {
    terrario,
    puerta,
    ambiente,
    alturaProtegida,
    racks,
    resultados: r,
    presion,
    seleccionado,
    onTerrario,
    onPuerta,
    onAmbiente,
    onAlturaProtegida,
    onAgregar,
    onOrdenar,
    onEditar,
  } = props;

  const opcionesPared = (Object.keys(PARED_LABEL) as Pared[]).map((k) => ({
    valor: k,
    texto: PARED_LABEL[k],
  }));

  return (
    <div className="space-y-3 p-3 sm:p-4">
      {/* RESULTADOS */}
      <Bloque titulo="Volúmenes y superficies" acento="emerald">
        <div className="grid grid-cols-2 gap-2">
          <DatoCalculado etiqueta="Volumen total" valor={r.volTotal} unidad="m³" destacado />
          <DatoCalculado etiqueta="Volumen perdido (racks)" valor={r.volRacks} unidad="m³" />
          <DatoCalculado etiqueta="Volumen neto" valor={r.volNeto} unidad="m³" destacado />
          <DatoCalculado etiqueta="% volumen perdido" valor={r.porcentajePerdido} unidad="%" />
          <DatoCalculado etiqueta="Volumen protegido" valor={r.volProtegido} unidad="m³" />
          <DatoCalculado etiqueta="Volumen neto protegido" valor={r.volNetoProt} unidad="m³" destacado />
          <DatoCalculado etiqueta="Racks en protegido" valor={r.volRacksProt} unidad="m³" />
          <DatoCalculado etiqueta="Número de racks" valor={r.numRacks} decimales={0} />
        </div>
      </Bloque>

      <Bloque titulo="Áreas" acento="emerald" abierto={false}>
        <div className="grid grid-cols-2 gap-2">
          <DatoCalculado etiqueta="Área de piso" valor={r.areaPiso} unidad="m²" />
          <DatoCalculado etiqueta="Área de techo" valor={r.areaTecho} unidad="m²" />
          <DatoCalculado etiqueta="Área de paredes" valor={r.areaParedes} unidad="m²" />
          <DatoCalculado etiqueta="Área total" valor={r.areaTotal} unidad="m²" />
          <DatoCalculado etiqueta="Área de puerta" valor={r.areaPuerta} unidad="m²" />
          <DatoCalculado etiqueta="Altura protegida (efectiva)" valor={r.alturaProtegida} unidad="m" />
        </div>
      </Bloque>

      <Bloque titulo="Ambiente (datos calculados)" acento="violet" abierto={false}>
        <div className="grid grid-cols-2 gap-2">
          <DatoCalculado etiqueta="Presión atmosférica" valor={presion} unidad="kPa" />
          <DatoCalculado etiqueta="Δ Temperatura" valor={ambiente.tempActual - ambiente.tempMediana} unidad="°C" />
          <DatoCalculado etiqueta="Δ Humedad" valor={ambiente.humActual - ambiente.humMediana} unidad="%" />
        </div>
      </Bloque>

      {/* RACKS */}
      <Bloque titulo={`Racks (${racks.length})`} acento="sky">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onAgregar}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-sky-500"
          >
            <Plus size={15} /> Agregar rack
          </button>
          <button
            type="button"
            onClick={onOrdenar}
            disabled={racks.length === 0}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-sky-500/50 disabled:opacity-40"
          >
            <LayoutGrid size={15} /> Ordenar
          </button>
        </div>

        {racks.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-700 p-3 text-center text-xs text-slate-500">
            Aún no hay racks. Pulsa “Agregar rack” para colocar uno estándar (0.60 × 1.00 × 2.00 m).
          </p>
        ) : (
          <ul className="space-y-2">
            {racks.map((rk) => {
              const dims = `${fmt(rk.ancho)} × ${fmt(rk.largo)} × ${fmt(rk.alto)} m`;
              const sel = rk.id === seleccionado;
              return (
                <li
                  key={rk.id}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 ${
                    sel ? "border-sky-500/60 bg-sky-500/10" : "border-slate-800 bg-slate-900/60"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-100">{rk.nombre}</p>
                    <p className="truncate text-xs text-slate-400">
                      {dims} · {fmt(rk.rot, 0)}°
                    </p>
                  </div>
                  <BotonCopiar texto={`${rk.nombre}: ${dims}`} etiqueta={rk.nombre} />
                  <button
                    type="button"
                    onClick={() => onEditar(rk.id)}
                    className="flex h-8 items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 text-xs font-medium text-slate-200 hover:border-sky-500/60 hover:text-sky-300"
                  >
                    <Pencil size={13} /> Editar
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Bloque>

      {/* ENTRADAS */}
      <Bloque titulo="Dimensiones del terrario" acento="sky">
        <div className="grid grid-cols-3 gap-2">
          <NumCampo etiqueta="Ancho" unidad="m" valor={terrario.ancho} min={0.5} max={200} onChange={(v) => onTerrario({ ancho: v })} />
          <NumCampo etiqueta="Largo" unidad="m" valor={terrario.largo} min={0.5} max={200} onChange={(v) => onTerrario({ largo: v })} />
          <NumCampo etiqueta="Alto" unidad="m" valor={terrario.alto} min={0.5} max={50} onChange={(v) => onTerrario({ alto: v })} />
        </div>
      </Bloque>

      <Bloque titulo="Puerta · Tela aluminica" acento="amber">
        <div className="grid grid-cols-2 gap-2">
          <SelectCampo
            etiqueta="Pared"
            valor={puerta.pared}
            opciones={opcionesPared}
            onChange={(v) => onPuerta({ pared: v })}
            textoCopia={PARED_LABEL[puerta.pared]}
          />
          <NumCampo
            etiqueta="Posición"
            unidad="%"
            decimales={0}
            valor={puerta.posicion}
            min={0}
            max={100}
            onChange={(v) => onPuerta({ posicion: v })}
          />
          <NumCampo etiqueta="Ancho" unidad="m" valor={puerta.ancho} min={0.1} max={200} onChange={(v) => onPuerta({ ancho: v })} />
          <NumCampo etiqueta="Alto" unidad="m" valor={puerta.alto} min={0.1} max={50} onChange={(v) => onPuerta({ alto: v })} />
        </div>
      </Bloque>

      <Bloque titulo="Protección contra incendios" acento="amber">
        <NumCampo
          etiqueta="Altura protegida"
          unidad="m"
          valor={alturaProtegida}
          min={0}
          max={terrario.alto}
          onChange={onAlturaProtegida}
          ayuda="Altura hasta la que el gas inerte debe proteger el volumen (por defecto, la altura del terrario)."
        />
      </Bloque>

      <Bloque titulo="Ambiente" acento="violet">
        <div className="grid grid-cols-2 gap-2">
          <NumCampo
            etiqueta="Altura geológica"
            unidad="msnm"
            decimales={0}
            valor={ambiente.altitud}
            min={-500}
            max={9000}
            onChange={(v) => onAmbiente({ altitud: v })}
            ayuda="Altitud sobre el nivel del mar."
          />
          <NumCampo etiqueta="Humedad mediana (año)" unidad="%" decimales={1} valor={ambiente.humMediana} min={0} max={100} onChange={(v) => onAmbiente({ humMediana: v })} />
          <NumCampo etiqueta="Temp. mediana (año)" unidad="°C" decimales={1} valor={ambiente.tempMediana} min={-50} max={60} onChange={(v) => onAmbiente({ tempMediana: v })} />
          <NumCampo etiqueta="Temp. actual" unidad="°C" decimales={1} valor={ambiente.tempActual} min={-50} max={60} onChange={(v) => onAmbiente({ tempActual: v })} />
          <NumCampo etiqueta="Humedad actual" unidad="%" decimales={1} valor={ambiente.humActual} min={0} max={100} onChange={(v) => onAmbiente({ humActual: v })} />
        </div>
      </Bloque>

      <p className="px-1 pb-4 text-center text-[11px] text-slate-600">
        RackVol · Cálculo de volumen para sistemas de supresión por gas inerte
      </p>
    </div>
  );
}
