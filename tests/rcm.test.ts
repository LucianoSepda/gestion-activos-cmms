import { describe, expect, it } from 'vitest';
import { RAMAS, conformidad, leerEntrada, leerRuta, recorrer, type RespuestaDada } from '../src/core/rcm';
import dec from '../src/case/decisiones_excel.json';

const si: RespuestaDada = { respuesta: 'Sí' };
const no: RespuestaDada = { respuesta: 'No' };

describe('Diagrama RCM II · preguntas de entrada H → S → E → O', () => {
  it('H No → rama H (falla oculta), sin preguntar S, E ni O', () => {
    const r = recorrer({ H: no }, [si]);
    expect(r.rama).toBe('H');
    expect(r.entrada.map((p) => p.id)).toEqual(['H']);
  });
  it('H Sí → S Sí → rama S/E', () => expect(recorrer({ H: si, S: si }, [si]).rama).toBe('S/E'));
  it('H Sí → S No → E Sí → rama S/E', () => expect(recorrer({ H: si, S: no, E: si }, [si]).rama).toBe('S/E'));
  it('H Sí → S No → E No → O Sí → rama O', () => expect(recorrer({ H: si, S: no, E: no, O: si }, [si]).rama).toBe('O'));
  it('H Sí → S No → E No → O No → rama N', () => expect(recorrer({ H: si, S: no, E: no, O: no }, [si]).rama).toBe('N'));
  it('respuesta a una pregunta que el diagrama no alcanza se informa', () => {
    expect(recorrer({ H: no, S: si }, [si]).problemas.join(' ')).toMatch(/no llega a esa pregunta/);
  });
  it('falta una respuesta de entrada', () => expect(recorrer({ H: si }, [si]).problemas.join(' ')).toMatch(/Falta la respuesta a la pregunta S/));
});

describe('Diagrama RCM II · ramas y salidas', () => {
  const entradas = { H: { H: no }, 'S/E': { H: si, S: si }, O: { H: si, S: no, E: no, O: si }, N: { H: si, S: no, E: no, O: no } } as const;
  const esperado: Record<string, string[]> = {
    H: ['Tarea a condición', 'Reacondicionamiento cíclico', 'Sustitución cíclica', 'Búsqueda de fallas', 'Rediseño obligatorio', 'Sin tarea programada'],
    'S/E': ['Tarea a condición', 'Reacondicionamiento cíclico', 'Sustitución cíclica', 'Combinar tareas', 'Rediseño obligatorio'],
    O: ['Tarea a condición', 'Reacondicionamiento cíclico', 'Sustitución cíclica', 'Sin tarea proactiva programada'],
    N: ['Tarea a condición', 'Reacondicionamiento cíclico', 'Sustitución cíclica', 'Sin tarea proactiva programada'],
  };
  for (const rama of Object.keys(esperado) as (keyof typeof entradas)[]) {
    it(`rama ${rama}: ${RAMAS[rama].preguntas.map((p) => p.code).join('-')} y sus salidas`, () => {
      const n = RAMAS[rama].preguntas.length;
      const salidas = Array.from({ length: n + 1 }, (_, k) => recorrer(entradas[rama], [...Array(Math.min(k, n)).fill(no), ...(k < n ? [si] : [])]).salida);
      expect(salidas).toEqual(esperado[rama]);
    });
  }
  it('ruta incompleta o con respuestas sobrantes se informa', () => {
    expect(recorrer({ H: no }, [no, no]).problemas.join(' ')).toMatch(/falta responder H3/);
    expect(recorrer({ H: no }, [si, no]).problemas.join(' ')).toMatch(/ya termina en «Tarea a condición»/);
    expect(recorrer({ H: si, S: no, E: no, O: si }, [no, no, no, no]).problemas.join(' ')).toMatch(/termina en O3/);
  });
  it('criterios del pie según la salida', () => {
    expect(recorrer({ H: si, S: si }, [si]).criterios.join(' ')).toMatch(/P–F.*tolerable/);
    expect(recorrer({ H: si, S: no, E: no, O: si }, [no, si]).criterios).toEqual(['Cíclicas: evidencia de edad o uso.']);
    expect(recorrer({ H: no }, [no, no, no, si]).criterios).toEqual(['Búsqueda: intervalo basado en la disponibilidad de la protección.']);
    expect(recorrer({ H: no }, [no, no, no, no, si]).criterios).toContain('H5 evalúa la falla de la protección junto con la demanda.');
  });
});

describe('Decision_RCM del Excel del grupo contra el diagrama', () => {
  it('lee respuestas de entrada sin tomar «no aplican» como respuesta', () => {
    expect(leerEntrada('H Sí (provisional). S Sí. E y O no aplican en esta ruta.')).toEqual({ H: { respuesta: 'Sí', provisional: true }, S: { respuesta: 'Sí', provisional: false } });
    expect(leerEntrada('H No. S, E y O no aplican en esta ruta.')).toEqual({ H: { respuesta: 'No', provisional: false } });
  });
  it('lee la ruta y la rama condicionada', () => {
    const r = leerRuta('H1 No → H2 No → H3 No → H4 Sí provisional. Si H4 No: H5 Sí → rediseño obligatorio.');
    expect(r.pasos.map((p) => `${p.code}${p.respuesta}${p.provisional ? '*' : ''}`)).toEqual(['H1No', 'H2No', 'H3No', 'H4Sí*']);
    expect(r.alternativa).toMatchObject({ si: 'H4', respuesta: 'No', salida: 'rediseño obligatorio' });
  });
  for (const r of dec.rcm) {
    const politica = dec.plan.find((p) => p.id === r.id)!.politica;
    it(`${r.id}: ruta, rama y política calzan con una rama válida del diagrama`, () => {
      const c = conformidad({ hseo: r.hseo, consecuencia: r.consecuencia, ruta: r.ruta, politica });
      expect(c.problemas).toEqual([]);
      expect(c.recorrido.rama).toBe(r.consecuencia);
      expect(c.rutaDiagrama).toBe(r.ruta);
      expect(c.politicaDiagrama).toBe(politica);
    });
  }
  it('una respuesta que no calza se informa sin corregirla', () => {
    const c = conformidad({ hseo: 'H No.', consecuencia: 'S/E', ruta: 'S1 No → S2 Sí', politica: 'Reacondicionamiento cíclico' });
    expect(c.problemas.join(' ')).toMatch(/rama H/);
    expect(c.problemas.join(' ')).toMatch(/escrita como S1; en la rama H esa pregunta es H1/);
  });
});
