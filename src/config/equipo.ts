// Datos editables del grupo. Complete solo con personas del grupo; no se inventan nombres.
// «rol» (rol o módulo) es opcional: lo asigna el equipo para la tabla de aportes (P11)
// y el responsable del registro de IA (Validacion_IA). Vacío = «Por asignar».

export type Integrante = {
  nombre: string;
  /** Rol o módulo a cargo. Vacío hasta que el equipo lo defina. */
  rol?: string;
};

export const EQUIPO = {
  integrantes: [
    { nombre: 'Luciano Sepulveda', rol: '' },
    { nombre: 'Matías Silva', rol: '' },
    { nombre: 'Ziomara Zamora', rol: '' },
    { nombre: 'Ángela Valenzuela', rol: '' },
  ] as Integrante[],
  institucion: 'Universidad Técnica Federico Santa María',
  sede: 'Sede Viña del Mar',
  carrera: 'Ingeniería en Mantenimiento Industrial',
  curso: 'Gestión de Activos ACT010-B',
  anio: 2026,
  /** URL del repositorio en GitHub. Vacío = «Repositorio pendiente». */
  repositorio: 'https://github.com/LucianoSepda/gestion-activos-cmms',
};

/** Integrantes ya completados (se omiten vacíos y marcadores tipo «[Nombre]»). */
export const integrantesVisibles = (): Integrante[] => EQUIPO.integrantes.filter((p) => p.nombre.trim() && !/^\[.*\]$/.test(p.nombre.trim()));

/** «Equipo: A, B y C» para pies de página. */
export function equipoTexto(): string {
  const n = integrantesVisibles().map((p) => p.nombre);
  if (!n.length) return 'Equipo: por completar';
  return `Equipo: ${n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}` : n[0]}`;
}

/** «Universidad Técnica Federico Santa María · Sede Viña del Mar · Ingeniería en Mantenimiento Industrial · Gestión de Activos ACT010-B». */
export const IDENTIFICACION = [EQUIPO.institucion, EQUIPO.sede, EQUIPO.carrera, EQUIPO.curso].filter(Boolean).join(' · ');
