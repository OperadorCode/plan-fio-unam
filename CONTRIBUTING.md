# Guía de Contribución y Mantenimiento de Datos

Este documento detalla la arquitectura y el procedimiento para mantener o ampliar el **Planificador Académico FIO (v2.0)** en forks comunitarios.

## Stack Tecnológico

- **Core**: React 19 + TypeScript (Strict Mode) + Vite (`base: "./"`)
- **Estado y Persistencia**: Zustand (`useAppStore.ts`, con soporte multi-perfil `planProfiles`)
- **Estilos e Íconos**: Tailwind CSS + Lucide React
- **Grafo de Correlatividades**: React Flow (`CareerMap.tsx` + `GraphHighlightContext.tsx`)
- **Animaciones Diferidas**: Framer Motion (cargado bajo demanda fuera del arranque móvil)
- **Validación**: Zod (`.strict()` en esquemas de planes y validación de backups JSON)
- **Testing**: Vitest + Testing Library

---

## Organización de Datos Académicos (`src/data/`)

Para que la aplicación cargue rápido en redes móviles lentas, los metadatos livianos están separados de los archivos completos de cada plan:

1. **`src/data/careers/metadata.ts`**:
   Contiene el registro liviano de carreras (`careersRegistry`), el plan predeterminado de cada especialidad (`DEFAULT_PLAN_BY_CAREER`), metadatos de planes (`PLAN_METADATA`) y metadatos de transición (`TRANSITION_METADATA`).
2. **`src/data/careers/planLoader.ts`**:
   Carga dinámicamente (`import()`) cada plan (`plan2013.ts`, `plan2025.ts`, etc.) y cada paquete de transición (`equivalencias.ts` + `creditos2025.ts`) únicamente cuando el usuario los solicita, guardándolos en caché en memoria.
3. **`src/data/careers/{carrera}/`**:
   - `plan{anio}.ts`: Definición completa de asignaturas, cuatrimestres, correlativas, bloques (`CB`, `TB`, `TA`, `CC`) y flags de títulos intermedios (`isBUI`, `isTULOC`, `isTUEM`, `isTUEA`, `isTUGPP`).
   - `creditos2025.ts`: Carga horaria y créditos SACAU (`HPS`, `HPT`, `HAT`, `CHT`, `CRE`).
   - `equivalencias.ts`: Tabla de reconocimiento entre Plan 2013 y Plan 2025.
4. **`src/data/calendar/`**:
   - `examDates.ts`: Turnos oficiales precargados de mesas de examen (los usuarios además pueden crear sus propios turnos locales desde la interfaz).
   - `calendarConfig.ts`: Feriados y fechas académicas generales.

---

## Cómo Actualizar o Agregar Información

### 1. Modificar correlativas o materias de un plan
1. Editá `src/data/careers/{carrera}/plan{anio}.ts` (y `creditos2025.ts` si cambia una materia de un Plan 2025).
2. Ejecutá `npm run test -- --run`: la suite `src/data/validation.test.ts` verifica automáticamente que:
   - No existan propiedades mal escritas (Zod `.strict()`).
   - No haya IDs duplicados ni referencias inexistentes.
   - No se formen ciclos (DAG válido) ni inversiones cronológicas de año/cuatrimestre.
   - Ninguna materia de 4º o 5º año quede desbloqueada con 0% de avance.
   - Exista correspondencia 1 a 1 entre `plan2025.ts` y `creditos2025.ts`, y la suma de créditos sea exacta.

### 2. Actualizar el calendario oficial para un nuevo año
1. En `src/data/calendar/examDates.ts`, agregá el nuevo arreglo de turnos respetando el formato ISO `YYYY-MM-DD` y sumalo a `examDates`.
2. En `src/data/calendar/calendarConfig.ts`, agregá las fechas del nuevo ciclo lectivo a `generalEvents`.
3. Corré `npm run test -- --run` para validar todas las fechas con `ExamDateSchema` y `GeneralEventSchema`.

---

## Checklist Antes de Publicar Cambios

```bash
npm run lint
npm run test -- --run
npm run build
```

> **Importante sobre privacidad**: Nunca agregues documentos internos en `Planes_Estudio/`, tokens, archivos `.env` ni respaldos personales al repositorio (ya están excluidos en `.gitignore`).
