import { useState } from 'react';
import { BookOpen, ExternalLink, FileText, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { Ctx } from '../context';
import { Badge, Card, Note } from '../ui';
import { REGISTRO_IA_DEFAULT, type RegistroIA } from '../../core/project';
import { EQUIPO, integrantesVisibles } from '../../config/equipo';

const REPO = EQUIPO.repositorio || 'https://github.com/LucianoSepda/gestion-activos-cmms';
const archivo = (ruta: string) => `${REPO}/blob/main/${ruta}`;

const CAMPOS: { k: keyof RegistroIA; label: string; ayuda: string; area?: boolean }[] = [
  { k: 'herramienta', label: 'Herramienta y fecha', ayuda: 'Asistente, interfaz y momento de la interacción.' },
  { k: 'objetivo', label: 'Objetivo', ayuda: 'Qué se quería lograr o comprobar.' },
  { k: 'prompt', label: 'Prompt y contexto', ayuda: 'Solicitud usada y archivos entregados como contexto.', area: true },
  { k: 'propuesta', label: 'Propuesta recibida', ayuda: 'Cambio o explicación que entregó la IA.', area: true },
  { k: 'comprobacion', label: 'Comprobación', ayuda: 'Prueba, dato o fórmula con que se revisó la propuesta.', area: true },
  { k: 'decision', label: 'Decisión del equipo', ayuda: 'Aceptada, corregida o descartada, y por qué.', area: true },
  { k: 'evidencia', label: 'Evidencia', ayuda: 'Archivo, commit o captura.' },
  { k: 'responsable', label: 'Responsable de la revisión', ayuda: 'Integrante que revisó y firma la interacción.' },
];

const VACIA: RegistroIA = { herramienta: '', objetivo: '', prompt: '', propuesta: '', comprobacion: '', decision: '', evidencia: '', responsable: '' };

/** Pasos «Del proyecto al video» de la guía (secciones 14–17: P10, P11, P12 y revisión final). */
const PASOS: { n: number; titulo: string; prompt: string; que: string; enlaces: { t: string; href: string }[] }[] = [
  {
    n: 1,
    titulo: 'Suban el proyecto a GitHub',
    prompt: 'P10',
    que: 'Repositorio del equipo con código editable, datos del caso, pruebas, README y sitio compilado en docs/. Pages se activa desde main → /docs y se comprueba bajo el subdirectorio.',
    enlaces: [
      { t: 'Repositorio', href: REPO },
      { t: 'Aplicación publicada', href: 'https://lucianosepda.github.io/gestion-activos-cmms/' },
      { t: 'Instrucciones de ejecución', href: archivo('entregables/02_Plataforma/Instrucciones_ejecucion.md') },
    ],
  },
  {
    n: 2,
    titulo: 'Graben el video técnico',
    prompt: 'P11',
    que: '10–12 minutos en el orden de la guía, con la voz de cada integrante (30–60 s o más, con una decisión o comprobación propia). La secuencia de carga y lote debe poder verificarse.',
    enlaces: [
      { t: 'Guion del video', href: archivo('entregables/06_Video/Guion_video.md') },
      { t: 'Marcas y subtítulos', href: archivo('entregables/06_Video/Marcas_video.md') },
      { t: 'Tabla de aportes', href: archivo('entregables/06_Video/Tabla_aportes.xlsx') },
    ],
  },
  {
    n: 3,
    titulo: 'Elaboren las diapositivas',
    prompt: 'P12',
    que: '8–10 láminas con título que comunica un hallazgo, capturas reales de la app y notas del orador; PDF y formato editable. Cifras solo de los resultados verificados.',
    enlaces: [
      { t: 'Presentación (PDF)', href: archivo('entregables/07_Diapositivas/Presentacion_ACT010-B.pdf') },
      { t: 'Presentación (PPTX)', href: archivo('entregables/07_Diapositivas/Presentacion_ACT010-B.pptx') },
    ],
  },
  {
    n: 4,
    titulo: 'Entrega y revisión final',
    prompt: 'Sección 17',
    que: 'Excel, repositorio, aplicación, informe y síntesis, video, diapositivas y evidencias (concordancia, lote, registro de IA y aportes). Revisión cruzada de 10 puntos antes de entregar.',
    enlaces: [
      { t: 'Checklist de revisión', href: archivo('entregables/08_Revision_final/Checklist.md') },
      { t: 'Informe final (PDF)', href: archivo('entregables/05_Informe/Informe_final.pdf') },
      { t: 'Carpeta de entregables', href: `${REPO}/tree/main/entregables` },
    ],
  },
];

export function Guia({ ctx }: { ctx: Ctx }) {
  const reg = ctx.project.registroIA;
  const [abierta, setAbierta] = useState(0);
  const set = (i: number, k: keyof RegistroIA, v: string) => ctx.update((p) => ({ ...p, registroIA: p.registroIA.map((r, j) => (j === i ? { ...r, [k]: v } : r)) }));
  const editado = JSON.stringify(reg) !== JSON.stringify(REGISTRO_IA_DEFAULT);
  const sinResponsable = reg.filter((r) => !r.responsable.trim()).length;

  return (
    <div className="stack">
      <Card title="Documentos del curso" scope="Guía de la plataforma y rúbricas · se abren en una pestaña nueva">
        <ul className="plain doc-links">
          <li>
            <a className="btn" href="./documentos/Guia_plataforma_IA_CSV_y_presentacion.pdf" target="_blank" rel="noreferrer">
              <BookOpen size={16} aria-hidden="true" /> Guía: plataforma con IA, CSV y presentación (PDF)
            </a>
          </li>
          <li>
            <a className="btn" href="./documentos/Rubricas.pdf" target="_blank" rel="noreferrer">
              <FileText size={16} aria-hidden="true" /> Rúbricas del trabajo final (PDF)
            </a>
          </li>
        </ul>
      </Card>

      <Card
        title="Registro de uso de IA"
        scope={`Guía P09 · ${reg.length} interacciones · se guarda en el proyecto JSON (Cargar datos → Exportar proyecto)`}
        actions={
          <div className="row">
            {editado ? <Badge tone="sim">Editado en el proyecto</Badge> : <Badge tone="neutral">Precargado desde 04_Registro_IA</Badge>}
            <button className="btn" type="button" onClick={() => { ctx.update((p) => ({ ...p, registroIA: [...p.registroIA, { ...VACIA }] })); setAbierta(reg.length); }}>
              <Plus size={16} aria-hidden="true" /> Agregar
            </button>
            <button className="btn" type="button" disabled={!editado} onClick={() => ctx.update((p) => ({ ...p, registroIA: REGISTRO_IA_DEFAULT.map((r) => ({ ...r })) }))}>
              <RotateCcw size={16} aria-hidden="true" /> Restaurar precargado
            </button>
          </div>
        }
      >
        <Note tone={sinResponsable ? 'pend' : 'ok'}>
          {sinResponsable
            ? `${sinResponsable} interacción(es) sin responsable de la revisión. La guía pide indicar quién revisó cada una (${integrantesVisibles().map((p) => p.nombre).join(', ')}).`
            : 'Todas las interacciones tienen responsable de la revisión.'}{' '}
          Los cambios quedan en esta sesión; para conservarlos, exporten el proyecto JSON.
        </Note>
        <div className="reg-lista">
          {reg.map((r, i) => (
            <details key={i} className="reg-item" open={abierta === i} onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && setAbierta(i)}>
              <summary>
                <span className="reg-n">{i + 1}</span> {r.objetivo || 'Nueva interacción'}
                {!r.responsable.trim() && <Badge variant="pendiente">Sin responsable</Badge>}
              </summary>
              <div className="reg-campos">
                {CAMPOS.map((c) => {
                  const id = `reg-${i}-${c.k}`;
                  return (
                    <label key={c.k} htmlFor={id} className={c.area ? 'ancho' : ''}>
                      <span className="reg-l">{c.label}</span>
                      {c.area ? (
                        <textarea id={id} rows={3} value={r[c.k]} onChange={(e) => set(i, c.k, e.target.value)} />
                      ) : c.k === 'responsable' ? (
                        <input id={id} type="text" list="integrantes" value={r[c.k]} placeholder="[PENDIENTE: nombre]" onChange={(e) => set(i, c.k, e.target.value)} />
                      ) : (
                        <input id={id} type="text" value={r[c.k]} onChange={(e) => set(i, c.k, e.target.value)} />
                      )}
                      <span className="muted small">{c.ayuda}</span>
                    </label>
                  );
                })}
              </div>
              <button className="btn" type="button" onClick={() => ctx.update((p) => ({ ...p, registroIA: p.registroIA.filter((_, j) => j !== i) }))}>
                <Trash2 size={16} aria-hidden="true" /> Quitar esta interacción
              </button>
            </details>
          ))}
        </div>
        <datalist id="integrantes">
          {integrantesVisibles().map((p) => (
            <option key={p.nombre} value={p.nombre} />
          ))}
        </datalist>
      </Card>

      <Card title="Del proyecto al video" scope="Guía, secciones 14–17 · cuatro pasos y dónde está cada evidencia">
        <ol className="pasos">
          {PASOS.map((p) => (
            <li key={p.n}>
              <span className="paso-n">{p.n}</span>
              <div>
                <div className="paso-t">
                  {p.titulo} <span className="muted small">· {p.prompt}</span>
                </div>
                <p className="small">{p.que}</p>
                <div className="row">
                  {p.enlaces.map((e) => (
                    <a key={e.href} className="btn link" href={e.href} target="_blank" rel="noreferrer">
                      {e.t} <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
