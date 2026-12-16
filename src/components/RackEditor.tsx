import { RotateCw, Trash2, X, Move } from "lucide-react";
import type { Rack } from "../lib/calc";
import { NumCampo, TextoCampo } from "./Field";

interface Props {
  rack: Rack;
  advertencia: string | null;
  onCambiar: (patch: Partial<Rack>) => void;
  onGirar: () => void;
  onEliminar: () => void;
  onCerrar: () => void;
}

export default function RackEditor({ rack, advertencia, onCambiar, onGirar, onEliminar, onCerrar }: Props) {
  return (
    <div className="pointer-events-auto max-h-[70%] overflow-y-auto rounded-2xl border border-sky-500/30 bg-slate-950/95 p-4 shadow-2xl shadow-black/50 backdrop-blur lg:max-h-[calc(100%-4rem)] lg:w-72">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">Editar rack</h2>
          <p className="flex items-center gap-1 text-[11px] text-slate-500">
            <Move size={11} /> Arrastra el rack en el piso para moverlo
          </p>
        </div>
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar editor"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
        >
          <X size={16} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <TextoCampo etiqueta="Nombre" valor={rack.nombre} onChange={(v) => onCambiar({ nombre: v })} />
        </div>
        <NumCampo
          etiqueta="Ancho"
          unidad="m"
          valor={rack.ancho}
          min={0.1}
          max={5}
          onChange={(v) => onCambiar({ ancho: v })}
        />
        <NumCampo
          etiqueta="Largo"
          unidad="m"
          valor={rack.largo}
          min={0.1}
          max={5}
          onChange={(v) => onCambiar({ largo: v })}
        />
        <NumCampo
          etiqueta="Alto"
          unidad="m"
          valor={rack.alto}
          min={0.1}
          max={10}
          onChange={(v) => onCambiar({ alto: v })}
        />
        <NumCampo
          etiqueta="Rotación"
          unidad="°"
          decimales={0}
          valor={rack.rot}
          min={0}
          max={360}
          onChange={(v) => onCambiar({ rot: v % 360 })}
        />
      </div>

      {advertencia && (
        <p className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
          {advertencia}
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onGirar}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-sky-500"
        >
          <RotateCw size={15} /> Girar 90°
        </button>
        <button
          type="button"
          onClick={onEliminar}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-300 transition hover:bg-rose-500/20"
        >
          <Trash2 size={15} /> Eliminar
        </button>
      </div>
    </div>
  );
}
