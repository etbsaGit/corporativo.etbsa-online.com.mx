# Plantilla y Guía de Estilo — Manuales de Usuario (ETBSA Corporativo)

Este documento define la **estructura, el tono de redacción, los criterios de investigación técnica y el diseño visual en Word (`.docx`)** utilizados como estándar para elaborar manuales de usuario de los módulos del **Portal Corporativo ETBSA** (`corporativo.etbsa-online.com.mx`).

> **Cómo reutilizar esta guía:** Al solicitar un manual para otro módulo, indica el nombre del módulo, la ruta en frontend (`corporativo.etbsa-online.com.mx`) y el controlador correspondiente en backend (`api.etbsa-online.com.mx`), haciendo referencia a este archivo (`PLANTILLA_MANUAL_USUARIO.md`).

---

## 1. Proceso de Levantamiento Técnico (Obligatorio antes de Redactar)

Nunca redactes un manual con suposiciones genéricas. Antes de escribir o generar el `.docx`, inspecciona el código real de **ambos repositorios**:

### A. Frontend (`corporativo.etbsa-online.com.mx`)
1. **Rutas y accesos:** revisar `src/router/routes.js` (middlewares/permisos) y `src/layouts/MenuList.vue` (nombres exactos en el menú lateral).
2. **Vista principal (`src/pages/...`):** identificar filtros, contadores rápidos, columnas de la tabla, acciones por fila, modales de confirmación, acciones masivas, paginación y condiciones de visibilidad (`v-if`, `disable`, `checkRole`, `checkPuestoIncludes`).
3. **Formularios y diálogos (`src/components/...`):** documentar cada campo, si es obligatorio/opcional/condicional, reglas de validación (`:rules`, tipos de archivo, límites de caracteres), validaciones previas bloqueantes (ej. checklists o prerrequisitos) y avisos por perfil.
4. **Identidad visual:** confirmar colores en `src/css/quasar.variables.scss` y logotipo en `src/assets/logo.png`.

### B. Backend (`api.etbsa-online.com.mx`)
1. **Controlador principal (`app/Http/Controllers/Api/...`):** verificar reglas de negocio del servidor, cambios de estatus, generación de bitácora y efectos colaterales (ej. eliminación automática de archivos temporales en S3).
2. **Correos electrónicos (`app/Mail/...`):** revisar asunto exacto (`Envelope`), destinatarios reales (`Mail::to`, `cc`), condiciones de envío y si algún destinatario está desactivado/comentado en código.
3. **Notificaciones Push (`NotificationService`):** extraer título exacto, mensaje y destinatarios por evento.
4. **Tareas programadas (`app/Console/Kernel.php` y `app/Console/Commands/...`):** identificar procesos automáticos (horarios, frecuencia, prevención de duplicados y cierres automáticos).
5. **Exportaciones (`app/Exports/...`):** listar columnas exactas, formato de archivo, hipervínculos, autofiltros y filas de totales.

---

## 2. Estilo y Normas de Redacción

- **Voz y tono:** Claro, operativo, directo y orientado a la acción. Redactar en segunda persona del singular (*«Haz clic en…»*, *«Selecciona…»*, *«Verifica…»*).
- **Nombres exactos de interfaz:** Colocar entre comillas latinas `«...»` o en **negrita** los nombres literales de botones, pestañas, estatus y campos tal como aparecen en pantalla (ej. `«Nueva Solicitud»`, `«Por dispersar»`, `«Guardar Revisión»`).
- **Lenguaje de usuario final:** Evitar tecnicismos internos en el cuerpo del manual (no incluir nombres de tablas SQL, nombres de clases PHP, endpoints `/api/...` ni variables Vue). Solo mencionar rutas web útiles (`/dispersionGasolina`, `/oc-gasolina`) en la tabla de accesos.
- **Segmentación por perfil:** Toda sección operativa debe iniciar con un **cintillo de alcance (`Aplica a: ...`)** para que cada rol identifique rápidamente qué le corresponde.
- **Pasos numerados con título corto:** Usar el patrón `Paso N. Acción principal: descripción concreta.` para procedimientos secuenciales.
- **Reglas condicionales destacadas:** Cuando un campo cambie de opcional a obligatorio (por ejemplo, comentarios al rechazar o notas al notificar terceros), resaltarlo en **MAYÚSCULAS o negrita** y, si es crítico, en un recuadro de advertencia (*callout*).
- **FAQ basado en errores reales:** Cada entrada de Preguntas Frecuentes debe derivar de una validación o restricción real del sistema (nunca preguntas genéricas de relleno).

---

## 3. Estructura Estándar del Manual (Esqueleto Reutilizable)

Adapta el número de secciones según la complejidad del módulo (si no existen tareas programadas o exportaciones, se omite esa sección y se renumera):

### Portada
- Barra superior de acento corporativo.
- Logotipo corporativo centrado (`src/assets/logo.png`).
- Etiqueta: `DOCUMENTACIÓN DE SISTEMAS  •  PORTAL CORPORATIVO`.
- Título: **MANUAL DE USUARIO** / **Módulo de [Nombre del Módulo]**.
- Párrafo breve de resumen ejecutivo (3–4 líneas).
- **Tabla de Control del Documento:** Plataforma, Módulo (y rutas), Versión, Fecha de emisión, Público objetivo, Clasificación (`Uso Interno`).

### Índice / Contenido del Manual
- Tabla estructurada con 3 columnas: `Sección | Tema | Perfiles Aplicables`.
- Recuadro informativo **«Cómo utilizar este manual»** indicando qué secciones debe leer cada perfil.

### Sección 1 — Introducción, Objetivo y Vistas de Acceso
- Propósito operativo del módulo.
- **1.1 Vistas de acceso según el perfil:** tabla con columnas `Vista | Ruta en el Menú Lateral | Alcance y Características`.
- Recuadro de advertencia si existe un estado vacío o prerequisito de asignación para entrar.

### Sección 2 — Roles, Permisos, Ciclo de Vida e Indicadores
- **2.1 Matriz de roles y permisos:** tabla comparativa (`Funcionalidad / Acción` vs. cada perfil involucrado).
- **2.2 Ciclo de vida:** diagrama visual horizontal de estados (`1. Estado inicial ➔ 2. Revisión ➔ 3. Aprobación ➔ 4. Cierre`) + notas de rutas alternas (rechazo / flujo automático) + tabla descriptiva (`Estatus | Filtro Rápido Asociado | Significado Operativo`).
- **2.3 Indicadores visuales o semaforización** *(si aplica)*: tabla con `Etiqueta Visual | Color | Interpretación`.

### Sección 3 — Navegación, Filtros, Consulta de Tabla y Bitácora
- **3.1 Barra superior de filtros** (viñetas por cada filtro + botón limpiar).
- **3.2 Filtros rápidos / contadores** (qué muestra cada uno y si altera el ordenamiento).
- **3.3 Lectura de columnas, evidencias y detalles desplegables:** tabla `Columna / Control | Descripción y Uso`, explicando botones de expandir/contraer, visores de archivos y la **Bitácora de Movimientos**.

### Sección 4 — Registro y Edición (Operación Principal)
- **4.1 Prerrequisitos o validaciones bloqueantes previas** *(si aplica)*: diferenciar comportamiento bloqueante vs. aviso informativo según perfil, y pasos para resolverlo.
- **4.2 Llenado del formulario (campo por campo):** tabla con `Campo | Requisito (Obligatorio / Opcional / Condicional / Automático) | Reglas de Validación y Uso`.
- **4.3 Edición de registros existentes** (quién puede editar y en qué estatus).

### Sección 5 — Revisión, Autorización o Aprobación *(si aplica)*
- **5.1 Modalidad individual:** pasos para revisar evidencias/historial, aprobar (con ajustes si existen) o rechazar (con motivo obligatorio).
- **5.2 Modalidad masiva** *(si aplica)*: selección, barra flotante, resumen, ajustes por fila y confirmación.
- **Recuadro de efectos colaterales importantes** (ej. eliminación de archivos temporales, bloqueos posteriores, etc.).

### Sección 6 — Cierre / Acciones Operativas Posteriores *(si aplica)*
- Pasos para el área encargada de ejecutar/cerrar la solicitud una vez autorizada.
- Recuadro verde de resultado del cierre.

### Sección 7 — Procesos Automáticos y Tareas Programadas *(si aplica)*
- Recuadro morado con reglas de ejecución automática (días, horas, estatus inicial, prevención de duplicados y cierres automáticos).
- Pasos para administrar la configuración en pantalla.

### Sección 8 — Reportes y Exportaciones *(si aplica)*
- Indicar si respeta los filtros activos en pantalla.
- Periodos u opciones disponibles.
- Nombre del archivo generado y listado de **columnas exactas**, totales y formato (hipervínculos, autofiltros).

### Sección 9 — Correos Electrónicos y Notificaciones del Sistema
- Explicación breve de canales (Correo institucional y Notificaciones Push).
- **9.1 Matriz de correos electrónicos automáticos:** tabla `Evento | Asunto del Correo | Destinatarios (Para / CC) | Propósito`.
- **9.2 Matriz de notificaciones Push:** tabla `Evento | Destinatarios | Título de la Alerta | Mensaje`.
- Recuadro informativo **«Eventos que NO generan correo ni notificación push»**.

### Sección 10 — Preguntas Frecuentes y Solución de Problemas (FAQ)
- Tabla de 3 columnas: `Situación / Mensaje | Causa Probable | Solución Recomendada` (6 a 10 casos reales).
- Recuadro final de **Soporte y contacto interno** (área operativa responsable vs. departamento de Sistemas).

---

## 4. Especificaciones de Diseño Visual para `.docx` (`python-docx`)

### Configuración de Página
| Propiedad | Valor Estándar |
| :--- | :--- |
| Tamaño de hoja | Carta (`21.59 cm × 27.94 cm`) |
| Márgenes | Superior `2.2 cm`, Inferior `2.0 cm`, Izquierdo `2.0 cm`, Derecho `2.0 cm` (ancho útil `17.59 cm`) |
| Primera página distinta | `different_first_page_header_footer = True` (sin encabezado ni pie en la portada) |
| Encabezado (págs. 2+) | Alineado a la derecha: `ETBSA CORPORATIVO  \|  Manual de Usuario — Módulo de [Nombre]` (`Calibri 8.5 pt`, borde inferior `#D0D7D4`) |
| Pie de página (págs. 2+) | Tabla de 2 columnas sin bordes verticales y con borde superior `#D0D7D4`: izquierda `Uso Interno — Portal Corporativo ETBSA (corporativo.etbsa-online.com.mx)`, derecha `Página [PAGE] de [NUMPAGES]` |

### Tipografía
- **Fuente única:** `Calibri` (compatible con Word, LibreOffice, macOS y Google Docs).
- **Portada:** Título `28 pt` Bold (`#2F3D38`), Subtítulo de módulo `20 pt` Bold (`#5B6D66`), Etiqueta superior `11 pt` Bold (`#5B6D66`), Descripción `11.5 pt` (`#5F6368`).
- **Títulos de sección (H1):** `15 pt` Bold, número en `#5B6D66` + texto en `#2F3D38`, borde inferior de `10` (1.25 pt) en `#5B6D66`, `keep_with_next = True`.
- **Subtítulos (H2):** `12 pt` Bold en `#2F3D38`, `keep_with_next = True`.
- **Cuerpo de texto:** `10.5 pt`, color `#222222`, interlineado `1.15`, espaciado posterior `5 pt`.
- **Listas y pasos:** `10 pt`, prefijo (`Paso N.` / concepto) en negrita.
- **Tablas y recuadros:** `9.5 pt`, interlineado `1.12`.

### Paleta de Colores Corporativa ETBSA
| Uso | Hex | Color de Fondo Asociado |
| :--- | :---: | :---: |
| Primario ETBSA (`$primary`) | `#5B6D66` | `#EEF2F0` |
| Primario Oscuro (títulos / cabecera portada) | `#2F3D38` | — |
| Filas alternas de tablas (zebra) | `#F7F9F8` | — |
| Bordes suaves | `#D0D7D4` | — |
| Texto principal / Texto secundario | `#222222` / `#5F6368` | — |
| Informativo (`info`) | `#1565C0` | `#E8F0FE` |
| Positivo / Autorizado / Excel (`success`) | `#1E8E3E` | `#E6F4EA` |
| Advertencia / Operativo (`warning`) | `#D97706` (texto `#B45309`) | `#FFF8E1` |
| Peligro / Bloqueo / Rechazo (`danger`) | `#C10015` | `#FDECEA` |
| Procesos Automáticos (`purple`) | `#5E35B1` | `#EDE7F6` |

### Componentes Visuales Obligatorios en Word
1. **Cintillo de Rol (`Aplica a:`):** tabla de 1 celda, ancho `17.59 cm`, borde izquierdo grueso (`sz=18`), fondo semántico según el rol y `cantSplit`.
2. **Recuadros destacados (`Callouts`):** tabla de 1 celda, ancho `17.59 cm`, borde izquierdo grueso (`sz=24`), título en color semántico y cuerpo en `#222222`, `cantSplit`.
3. **Tablas estilizadas:** cabecera en `#5B6D66` (o `#2F3D38` en portada) con texto blanco en negrita, propiedad XML `<w:tblHeader/>` en la fila de cabecera (repite encabezados automáticamente si cambia de página), `<w:cantSplit/>` en cada fila, zebra striping `#F7F9F8` y relleno interno cómodo (`top/bottom: 75–90 dxa`, `left/right: 110 dxa`).
4. **Diagrama de flujo nativo:** tabla horizontal de 2 filas (cabeceras de color + descripciones breves) alternando columnas de etapa con columnas angostas centradas con flecha `➔` (celdas combinadas verticalmente), seguido de notas breves de rutas alternas.
5. **Logotipo:** `src/assets/logo.png` insertado en portada con ancho de `8.5 cm`.

---

## 5. Checklist de Verificación antes de Entregar

- [ ] Se revisaron las rutas reales en `src/router/routes.js` y los nombres exactos del menú en `src/layouts/MenuList.vue`.
- [ ] Todas las reglas de validación (obligatorios, condicionales, formatos de archivo, rangos) coinciden con el frontend y el backend.
- [ ] Se documentaron **todos los correos electrónicos** (asuntos y `Para`/`CC` reales) y **todas las notificaciones Push** desde el controlador de `api.etbsa-online.com.mx`.
- [ ] Se verificó `app/Console/Kernel.php` para no omitir tareas programadas (generaciones o cierres automáticos).
- [ ] Si existe exportación a Excel/PDF, las columnas listadas coinciden con la clase en `app/Exports/`.
- [ ] El archivo `.docx` abre correctamente sin errores XML y conserva encabezado, pie de página con numeración dinámica, logotipo y saltos de página limpios.

---

## 6. Prompt Sugerido para Reutilizar en Otros Módulos

Puedes copiar y pegar este prompt cambiando los valores entre corchetes:

```text
Crea el Manual de Usuario en formato .docx para el módulo de [Nombre del Módulo] siguiendo exactamente la estructura, redacción y diseño visual definidos en PLANTILLA_MANUAL_USUARIO.md.

- Frontend: [ruta de la página/componentes en corporativo.etbsa-online.com.mx]
- Backend: api.etbsa-online.com.mx, controlador [NombreController]
- Incluye roles/permisos, flujo de estados, validaciones de formulario, tareas programadas (si existen), reportes/exportaciones, correos electrónicos y notificaciones push, y FAQ.
- Guarda el archivo resultante como Manual_Usuario_[NombreModulo].docx.
```
