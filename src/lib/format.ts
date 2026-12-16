/** Formatea un número con separador decimal y decimales fijos (ej. 1.234,50). */
export function fmt(n: number, decimales = 2): string {
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("es", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
}

/** Convierte texto del usuario (acepta coma o punto) en número; NaN si no es válido. */
export function parseNum(texto: string): number {
  const limpio = texto.trim().replace(",", ".");
  if (limpio === "" || limpio === "-" || limpio === ".") return NaN;
  return Number(limpio);
}

/** Copia texto al portapapeles con respaldo para contextos no seguros (HTTP/iframes). */
export async function copiar(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    // se usa el respaldo de abajo
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = texto;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
