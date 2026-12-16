import { useEffect, useMemo, useState } from "react";
import { Box, LayoutGrid, Plus, Rows3, Server } from "lucide-react";
import Room3D, { type SolicitudVista } from "./components/Room3D";
import RackEditor from "./components/RackEditor";
import Sidebar from "./components/Sidebar";
import {
  AMBIENTE_INICIAL,
  PUERTA_INICIAL,
  RACK_ESTANDAR,
  TERRARIO_INICIAL,
  advertenciaRack,
  ajustarPosicion,
  buscarHueco,
  calcularResultados,
  ordenarRacks,
  presionKpa,
  type Ambiente,
  type Puerta,
  type Rack,
  type Terrario,
} from "./lib/calc";
import { fmt } from "./lib/format";

/** Crea un rack estándar en el primer hueco libre (orden por filas). */
function crearRack(t: Terrario, existentes: Rack[], nombre: string): Rack | null {
  const hueco = buscarHueco(t, existentes, { ...RACK_ESTANDAR, rot: 0 });
  if (!hueco) return null;
  return {
    id: Math.random().toString(36).slice(2, 10),
    nombre,
    ...RACK_ESTANDAR,
    rot: 0,
    x: hueco.x,
    z: hueco.z,
  };
}

function racksIniciales(): Rack[] {
  const lista: Rack[] = [];
  const a = crearRack(TERRARIO_INICIAL, lista, "Rack 01");
  if (a) lista.push(a);
  const b = crearRack(TERRARIO_INICIAL, lista, "Rack 02");
  if (b) lista.push(b);
  return lista;
}

export default function App() {
  const [terrario, setTerrario] = useState<Terrario>(TERRARIO_INICIAL);
  const [puerta, setPuerta] = useState<Puerta>(PUERTA_INICIAL);
  const [ambiente, setAmbiente] = useState<Ambiente>(AMBIENTE_INICIAL);
  const [alturaProtegida, setAlturaProtegida] = useState<number>(TERRARIO_INICIAL.alto);
  const [racks, setRacks] = useState<Rack[]>(racksIniciales);
  const [seleccionado, setSeleccionado] = useState<string | null>(null);
  const [vista, setVista] = useState<SolicitudVista>({ tipo: "3d", n: 0 });
  const [aviso, setAviso] = useState<string | null>(null);
  const [secuencia, setSecuencia] = useState(3);

  useEffect(() => {
    if (!aviso) return;
    const t = window.setTimeout(() => setAviso(null), 3500);
    return () => window.clearTimeout(t);
  }, [aviso]);

  const resultados = useMemo(
    () => calcularResultados(terrario, puerta, alturaProtegida, racks),
    [terrario, puerta, alturaProtegida, racks],
  );
  const presion = useMemo(() => presionKpa(ambiente.altitud), [ambiente.altitud]);

  const rackSeleccionado = racks.find((r) => r.id === seleccionado) ?? null;
  const advertencia = rackSeleccionado ? advertenciaRack(rackSeleccionado, racks, terrario) : null;

  const actualizarTerrario = (patch: Partial<Terrario>) => {
    const siguiente = { ...terrario, ...patch };
    setTerrario(siguiente);
    setAlturaProtegida((prev) => Math.min(prev, siguiente.alto));
    setRacks((rs) => rs.map((r) => ({ ...r, ...ajustarPosicion(r.x, r.z, r, siguiente) })));
  };

  const actualizarRack = (id: string, patch: Partial<Rack>) => {
    setRacks((rs) =>
      rs.map((r) => {
        if (r.id !== id) return r;
        const nuevo = { ...r, ...patch };
        return { ...nuevo, ...ajustarPosicion(nuevo.x, nuevo.z, nuevo, terrario) };
      }),
    );
  };

  const moverRack = (id: string, x: number, z: number) => {
    setRacks((rs) => rs.map((r) => (r.id === id ? { ...r, x, z } : r)));
  };

  const girarRack = (r: Rack) => actualizarRack(r.id, { rot: (r.rot + 90) % 360 });

  const eliminarRack = (id: string) => {
    setRacks((rs) => rs.filter((r) => r.id !== id));
    setSeleccionado(null);
  };

  const agregarRack = () => {
    const nombre = `Rack ${String(secuencia).padStart(2, "0")}`;
    setSecuencia((s) => s + 1);
    const nuevo = crearRack(terrario, racks, nombre);
    if (!nuevo) {
      setAviso("No hay espacio libre para un rack estándar. Amplía el terrario o mueve racks.");
      return;
    }
    setRacks((rs) => [...rs, nuevo]);
    setSeleccionado(nuevo.id);
  };

  const ordenar = () => {
    setRacks((rs) => ordenarRacks(terrario, rs));
    setAviso("Racks reordenados en filas.");
  };

  const cambiarVista = (tipo: SolicitudVista["tipo"]) =>
    setVista((v) => ({ tipo, n: v.n + 1 }));

  const kpis = [
    { etiqueta: "Volumen total", valor: resultados.volTotal, unidad: "m³" },
    { etiqueta: "Volumen perdido (racks)", valor: resultados.volRacks, unidad: "m³" },
    { etiqueta: "Volumen neto", valor: resultados.volNeto, unidad: "m³" },
    { etiqueta: "Neto protegido", valor: resultados.volNetoProt, unidad: "m³" },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-slate-950 text-slate-100 lg:h-dvh lg:overflow-hidden">
      <header className="sticky top-0 z-30 shrink-0 border-b border-slate-800 bg-slate-950/95 px-3 py-2.5 backdrop-blur sm:px-5 lg:static">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 shadow-lg shadow-sky-900/40">
            <Server size={18} className="text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">RackVol</h1>
            <p className="truncate text-[11px] text-slate-400 sm:text-xs">
              Volumen del terrario para supresión con gas inerte · Complemento Fan Testic Integrity
            </p>
          </div>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {kpis.map((k) => (
            <div key={k.etiqueta} className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5">
              <p className="truncate text-[10px] uppercase tracking-wide text-slate-500">{k.etiqueta}</p>
              <p className="truncate text-sm font-semibold tabular-nums text-sky-300">
                {fmt(k.valor)} <span className="text-[11px] font-normal text-slate-400">{k.unidad}</span>
              </p>
            </div>
          ))}
        </div>
      </header>

      <main className="flex flex-1 flex-col lg:min-h-0 lg:flex-row">
        <section className="relative h-[60svh] min-h-[360px] overflow-hidden bg-slate-950 lg:h-auto lg:min-h-0 lg:flex-1">
          <Room3D
            terrario={terrario}
            puerta={puerta}
            alturaProtegida={Math.min(alturaProtegida, terrario.alto)}
            racks={racks}
            seleccionado={seleccionado}
            vista={vista}
            onSeleccionar={setSeleccionado}
            onMover={moverRack}
          />

          {/* Barra de herramientas */}
          <div className="pointer-events-none absolute inset-x-2 top-2 z-10 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={agregarRack}
              className="pointer-events-auto flex items-center gap-1.5 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-medium text-white shadow-lg transition hover:bg-sky-500"
            >
              <Plus size={14} /> Rack
            </button>
            <button
              type="button"
              onClick={ordenar}
              disabled={racks.length === 0}
              className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/85 px-2.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur transition hover:border-sky-500/60 disabled:opacity-40"
            >
              <LayoutGrid size={14} /> Ordenar
            </button>
            <button
              type="button"
              onClick={() => cambiarVista("3d")}
              className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/85 px-2.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur transition hover:border-sky-500/60"
            >
              <Box size={14} /> 3D
            </button>
            <button
              type="button"
              onClick={() => cambiarVista("superior")}
              className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/85 px-2.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur transition hover:border-sky-500/60"
            >
              <Rows3 size={14} /> Planta
            </button>
          </div>

          {aviso && (
            <div className="pointer-events-none absolute inset-x-2 top-14 z-20 flex justify-center">
              <p className="rounded-lg border border-sky-500/40 bg-slate-900/95 px-3 py-2 text-center text-xs text-sky-200 shadow-lg">
                {aviso}
              </p>
            </div>
          )}

          {/* Leyenda */}
          <div className="pointer-events-none absolute bottom-2 left-2 z-10 hidden flex-wrap gap-2 rounded-lg bg-slate-900/80 px-2.5 py-1.5 text-[11px] text-slate-300 backdrop-blur md:flex">
            <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-red-600" />Tela aluminica</span>
            <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-yellow-400" />Ventilador</span>
            <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-cyan-400/70" />Altura protegida</span>
            <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-slate-500" />Rack</span>
          </div>

          {/* Editor del rack seleccionado */}
          {rackSeleccionado && (
            <div className="pointer-events-none absolute inset-x-2 bottom-2 z-20 flex justify-center lg:inset-x-auto lg:bottom-auto lg:right-3 lg:top-14 lg:justify-end">
              <div className="pointer-events-auto w-full max-w-sm lg:max-w-none">
                <RackEditor
                  rack={rackSeleccionado}
                  advertencia={advertencia}
                  onCambiar={(patch) => actualizarRack(rackSeleccionado.id, patch)}
                  onGirar={() => girarRack(rackSeleccionado)}
                  onEliminar={() => eliminarRack(rackSeleccionado.id)}
                  onCerrar={() => setSeleccionado(null)}
                />
              </div>
            </div>
          )}
        </section>

        <aside className="border-t border-slate-800 bg-slate-950 lg:min-h-0 lg:w-[400px] lg:overflow-y-auto lg:border-l lg:border-t-0 xl:w-[440px]">
          <Sidebar
            terrario={terrario}
            puerta={puerta}
            ambiente={ambiente}
            alturaProtegida={alturaProtegida}
            racks={racks}
            resultados={resultados}
            presion={presion}
            seleccionado={seleccionado}
            onTerrario={actualizarTerrario}
            onPuerta={(p) => setPuerta((prev) => ({ ...prev, ...p }))}
            onAmbiente={(a) => setAmbiente((prev) => ({ ...prev, ...a }))}
            onAlturaProtegida={setAlturaProtegida}
            onAgregar={agregarRack}
            onOrdenar={ordenar}
            onEditar={setSeleccionado}
          />
        </aside>
      </main>
    </div>
  );
}
