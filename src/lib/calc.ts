// Modelo de datos y cálculos del terrario (sala de servidores / rack).
// Todas las medidas están en metros, los ángulos en grados.

export type Pared = "N" | "S" | "E" | "O";

export const PARED_LABEL: Record<Pared, string> = {
  N: "Norte",
  S: "Sur",
  E: "Este",
  O: "Oeste",
};

export interface Terrario {
  ancho: number; // eje X
  largo: number; // eje Z
  alto: number; // eje Y
}

export interface Puerta {
  pared: Pared;
  posicion: number; // % a lo largo de la pared (0-100)
  ancho: number;
  alto: number;
}

export interface Ambiente {
  altitud: number; // altura geológica (msnm)
  humMediana: number; // % HR mediana anual
  tempMediana: number; // °C mediana anual
  tempActual: number; // °C
  humActual: number; // % HR
}

export interface Huella {
  ancho: number;
  largo: number;
  rot: number;
}

export interface Posicionado extends Huella {
  x: number;
  z: number;
}

export interface Rack extends Posicionado {
  id: string;
  nombre: string;
  alto: number;
}

export const TERRARIO_INICIAL: Terrario = { ancho: 6, largo: 8, alto: 3 };
export const PUERTA_INICIAL: Puerta = { pared: "S", posicion: 50, ancho: 1.2, alto: 2.1 };
export const AMBIENTE_INICIAL: Ambiente = {
  altitud: 0,
  humMediana: 50,
  tempMediana: 22,
  tempActual: 22,
  humActual: 50,
};
// Rack estándar 19" de 42U (600 x 1000 x 2000 mm)
export const RACK_ESTANDAR = { ancho: 0.6, largo: 1.0, alto: 2.0 };
// Separación mínima entre racks (m)
export const SEPARACION = 0.1;
const PASO_BUSQUEDA = 0.1;

const acotar = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Semiejes de la caja envolvente (AABB) de una huella rotada. */
export function mitadesHuella(h: Huella) {
  const a = (h.rot * Math.PI) / 180;
  const c = Math.abs(Math.cos(a));
  const s = Math.abs(Math.sin(a));
  return {
    hx: (c * h.ancho + s * h.largo) / 2,
    hz: (s * h.ancho + c * h.largo) / 2,
  };
}

/** Mantiene una huella completamente dentro del terrario. */
export function ajustarPosicion(x: number, z: number, h: Huella, t: Terrario) {
  const { hx, hz } = mitadesHuella(h);
  const mx = t.ancho / 2 - hx;
  const mz = t.largo / 2 - hz;
  return {
    x: mx < 0 ? 0 : acotar(x, -mx, mx),
    z: mz < 0 ? 0 : acotar(z, -mz, mz),
  };
}

/** Dos racks colisionan si sus cajas envolventes (más separación) se solapan. */
export function colisiona(a: Posicionado, b: Posicionado, sep = SEPARACION): boolean {
  const A = mitadesHuella(a);
  const B = mitadesHuella(b);
  return (
    Math.abs(a.x - b.x) < A.hx + B.hx + sep - 1e-6 &&
    Math.abs(a.z - b.z) < A.hz + B.hz + sep - 1e-6
  );
}

/** Busca el primer hueco libre recorriendo desde la pared trasera (orden por filas). */
export function buscarHueco(
  t: Terrario,
  ocupados: Posicionado[],
  h: Huella,
): { x: number; z: number } | null {
  const { hx, hz } = mitadesHuella(h);
  const xMin = -t.ancho / 2 + hx;
  const xMax = t.ancho / 2 - hx;
  const zMin = -t.largo / 2 + hz;
  const zMax = t.largo / 2 - hz;
  if (xMax < xMin - 1e-9 || zMax < zMin - 1e-9) return null;

  for (let z = zMin; z <= zMax + 1e-9; z += PASO_BUSQUEDA) {
    for (let x = xMin; x <= xMax + 1e-9; x += PASO_BUSQUEDA) {
      const candidato = { ...h, x, z };
      if (!ocupados.some((o) => colisiona(candidato, o))) return { x, z };
    }
  }
  return null;
}

/** Reordena todos los racks en filas, sin colisiones. */
export function ordenarRacks(t: Terrario, racks: Rack[]): Rack[] {
  const colocados: Rack[] = [];
  for (const r of racks) {
    const hueco = buscarHueco(t, colocados, r) ?? ajustarPosicion(0, 0, r, t);
    colocados.push({ ...r, x: hueco.x, z: hueco.z });
  }
  return colocados;
}

/** Ancho y alto efectivos de la puerta (no puede superar la pared ni la altura). */
export function puertaEfectiva(t: Terrario, p: Puerta) {
  const longitud = p.pared === "N" || p.pared === "S" ? t.ancho : t.largo;
  return {
    longitud,
    ancho: Math.min(Math.max(p.ancho, 0), longitud),
    alto: Math.min(Math.max(p.alto, 0), t.alto),
  };
}

/**
 * Geometría de una pared: punto base (centro de la pared a nivel de piso),
 * longitud, giro en Y y normal hacia el interior del terrario.
 */
export function geometriaPared(pared: Pared, t: Terrario) {
  switch (pared) {
    case "N":
      return { longitud: t.ancho, base: { x: 0, z: -t.largo / 2 }, giro: 0 };
    case "S":
      return { longitud: t.ancho, base: { x: 0, z: t.largo / 2 }, giro: Math.PI };
    case "O":
      return { longitud: t.largo, base: { x: -t.ancho / 2, z: 0 }, giro: Math.PI / 2 };
    case "E":
    default:
      return { longitud: t.largo, base: { x: t.ancho / 2, z: 0 }, giro: -Math.PI / 2 };
  }
}

/** Presión atmosférica estimada (kPa) a partir de la altitud (fórmula barométrica). */
export function presionKpa(altitudM: number): number {
  return 101.325 * Math.pow(1 - 2.25577e-5 * altitudM, 5.25588);
}

/** Motivo de advertencia para un rack (o null si está bien). */
export function advertenciaRack(r: Rack, racks: Rack[], t: Terrario): string | null {
  if (r.alto > t.alto + 1e-6) return "El rack supera la altura del terrario";
  if (racks.some((o) => o.id !== r.id && colisiona(r, o))) return "Colisiona con otro rack";
  return null;
}

export function calcularResultados(
  t: Terrario,
  p: Puerta,
  alturaProtegida: number,
  racks: Rack[],
) {
  const W = t.ancho;
  const L = t.largo;
  const H = t.alto;
  const ap = acotar(alturaProtegida, 0, H);

  const areaPiso = W * L;
  const areaTecho = W * L;
  const areaParedes = 2 * (W + L) * H;
  const areaTotal = areaPiso + areaTecho + areaParedes;

  const volTotal = W * L * H;
  const volRacks = racks.reduce((s, r) => s + r.ancho * r.largo * Math.min(r.alto, H), 0);
  const volNeto = volTotal - volRacks;

  const volProtegido = areaPiso * ap;
  const volRacksProt = racks.reduce((s, r) => s + r.ancho * r.largo * Math.min(r.alto, ap), 0);
  const volNetoProt = volProtegido - volRacksProt;

  const puerta = puertaEfectiva(t, p);

  return {
    areaPiso,
    areaTecho,
    areaParedes,
    areaTotal,
    areaPuerta: puerta.ancho * puerta.alto,
    volTotal,
    volRacks,
    volNeto,
    porcentajePerdido: volTotal > 0 ? (volRacks / volTotal) * 100 : 0,
    alturaProtegida: ap,
    volProtegido,
    volRacksProt,
    volNetoProt,
    numRacks: racks.length,
  };
}

export type Resultados = ReturnType<typeof calcularResultados>;
