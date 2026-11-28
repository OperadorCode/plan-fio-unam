# Planificador Académico FIO (UNaM) — v2.0

Aplicación web progresiva (PWA), 100% autónoma y de código abierto para la gestión de cursada, correlatividades, transición de planes y mesas de examen de las carreras de la **Facultad de Ingeniería de Oberá — Universidad Nacional de Misiones (FIO - UNaM)**.

> **Estado del proyecto (Cierre v2.0):** Esta versión consolida el cierre técnico del proyecto dejándolo optimizado para redes móviles lentas, blindado en seguridad, sin dependencias de servidores ni servicios externos y **totalmente abierto a la comunidad estudiantil** para usarlo localmente o desplegar forks gratuitos. Herramienta estudiantil independiente (no oficial), elaborada a partir de las resoluciones públicas de los planes de estudio de la facultad.

---

## Carreras y Planes Soportados

- **Ingeniería Civil**: Plan 2025 *(predeterminado)* y Plan 2013 (con simulador de transición, equivalencias y sistema de créditos SACAU / TULOC / BUI).
- **Ingeniería Electromecánica**: Plan 2025 *(predeterminado)* y Plan 2013 (con transición, equivalencias y créditos SACAU / TUEM / BUI).
- **Ingeniería Electrónica**: Plan 2025 *(predeterminado)* y Plan 2013 (con transición, equivalencias y créditos SACAU / TUEA / BUI).
- **Ingeniería Industrial**: Plan 2025 *(predeterminado)* y Plan 2013 (con transición, equivalencias y créditos SACAU / TUGPP / BUI).
- **Ingeniería en Computación**: Plan 2018 (incluyendo espacios de asignaturas optativas `Optativa I` y `Optativa II`).
- **Ingeniería Mecatrónica**: Plan 2020.
- **Licenciatura en Higiene y Seguridad en el Trabajo**: Plan 2012.

---

## Características Principales

- **Motor Académico Verificado**: Validación estricta de correlativas para cursar (regulares y aprobadas), para rendir final, comodines de carrera completa (`ALL`) y reglas por bloques en planes anteriores.
- **Multi-Perfil Automático**: Podés alternar entre Plan 2025 y Plan 2013 o cambiar de carrera sin perder jamás el progreso cargado en cada plan.
- **Mapa Interactivo Optimizado**: Grafo de correlatividades con React Flow, resaltado liviano por contexto, aristas renderizadas bajo demanda y barra flotante de acción rápida.
- **Agenda Autónoma y Mesas Personalizadas**: Incluye calendario académico, notas personales por día y creación local de **turnos de examen propios** para que la herramienta siga siendo funcional en cualquier ciclo lectivo futuro sin depender de actualizaciones externas.
- **Privacidad Total y Modo Offline (PWA)**: Cero cuentas, cero bases de datos externas y cero telemetría. Todo el progreso vive en `localStorage` en el navegador del estudiante y puede respaldarse/restaurarse en JSON validado con Zod.
- **Optimizado para Móviles**: Code-splitting dinámico por plan de estudios, recursos gráficos livianos y Service Worker calibrado para conexiones lentas.

---

## Ejecución Local

### Requisitos

- **Node.js** v20 LTS o superior
- **npm**

### Pasos

```bash
# 1. Instalar dependencias
npm install

# 2. Levantar entorno de desarrollo (http://localhost:5173)
npm run dev

# 3. Correr suite de pruebas de integridad y lógica
npm run test -- --run

# 4. Verificar linter y compilar versión de producción en ./dist
npm run lint
npm run build

# 5. Previsualizar compilación final localmente
npm run preview
```

---

## Cómo Desplegar Gratis (1 Clic / Sin Dominio Propio)

El proyecto compila con rutas relativas (`base: "./"`), por lo que la carpeta `dist/` funciona en cualquier hosting estático gratuito, tanto en la raíz de un dominio como en una subcarpeta:

1. **GitHub Pages (100% gratuito desde tu fork)**:
   - Ejecutá `npm run build` o configurá GitHub Pages (`Settings → Pages → GitHub Actions / Deploy from branch`) sirviendo la carpeta `dist/`.
2. **Cloudflare Pages / Netlify**:
   - Comando de compilación: `npm run build`
   - Directorio de salida: `dist`
   - El archivo `public/_headers` aplica automáticamente las cabeceras de seguridad (CSP estricta sin `'unsafe-inline'` en scripts, HSTS, `X-Frame-Options`, `Permissions-Policy`).
3. **Vercel**:
   - Importá el repositorio como proyecto **Vite** (`Output Directory: dist`).

---

## Mantenimiento de Datos Académicos

Si querés actualizar planes, correlativas o agregar el calendario oficial de un nuevo ciclo lectivo en tu fork, consultá la guía detallada en [`CONTRIBUTING.md`](./CONTRIBUTING.md).

---

## Licencia

Distribuido bajo licencia **MIT** (ver [`LICENSE`](./LICENSE)). Libre para usar, estudiar, modificar y compartir.
