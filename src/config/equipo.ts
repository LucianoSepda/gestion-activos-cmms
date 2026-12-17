// Datos editables del grupo. Reemplace los marcadores «[Nombre N]» por los
// integrantes reales; los marcadores no se muestran en la aplicación.
// No se inventan nombres: complete solo con personas del grupo.

export const EQUIPO = {
  integrantes: ['Luciano Sepulveda', '[Nombre 2]', '[Nombre 3]', '[Nombre 4]'],
  institucion: 'Universidad Técnica Federico Santa María',
  /** Carrera o departamento. Vacío = no se muestra hasta confirmarlo. */
  carrera: '',
  curso: 'Gestión de Activos ACT010-B',
  anio: 2026,
  /** URL del repositorio en GitHub. Vacío = «Repositorio pendiente». */
  repositorio: '',
};

/** Integrantes ya completados (sin marcadores). */
export const integrantesVisibles = () => EQUIPO.integrantes.filter((n) => n.trim() && !/^\[.*\]$/.test(n.trim()));
