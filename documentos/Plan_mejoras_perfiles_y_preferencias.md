# Plan de mejoras: perfiles y preferencias

**Proyecto:** EVOX Training  
**Alcance:** perfil del alumno, ajustes personales y experiencia del entrenador  
**Estado:** propuesta para implementar por etapas

## Objetivo

Hacer más útil y ordenado el perfil del alumno y la vista de alumnos del entrenador, incorporar fotos de perfil y ofrecer preferencias visuales y de cuenta en un lugar fácil de encontrar. La eliminación de cuenta seguirá disponible, pero dentro de ajustes y con una presentación breve y claramente separada de las opciones de uso diario.

## Lo observado en la versión actual

- El perfil del alumno permite editar nombre, teléfono y fecha de nacimiento; el correo aparece como solo lectura.
- La eliminación de cuenta está en la misma pantalla del perfil, dentro de una tarjeta grande con explicación extensa.
- La lista del entrenador muestra nombre, correo, estado, progreso y acciones, pero no muestra foto. En pantallas angostas las acciones pueden saltar de línea sin una jerarquía clara.
- El tema oscuro actual está definido globalmente mediante variables CSS. Esto permite plantear los temas claro e intermedio como conjuntos de variables, en vez de rehacer cada pantalla.
- El modelo de perfil todavía no contempla una dirección de foto.

## Propuesta de navegación

Agregar un acceso de ajustes con icono de engranaje en el encabezado o navegación del usuario. Abrirá una pantalla de configuración con secciones cortas:

1. **Apariencia:** Oscuro, Intermedio y Claro.
2. **Perfil:** foto, nombre y datos personales existentes.
3. **Cuenta y privacidad:** correo, opciones de seguridad disponibles y eliminación de cuenta al final, dentro de una sección de riesgo.
4. **Notificaciones:** preferencias de avisos dentro de la app, si el sistema permite controlarlas de manera fiable.

La pantalla actual de perfil puede conservar sus campos personales, pero la eliminación se traslada a Cuenta y privacidad. En esa sección bastará una explicación breve, el botón para iniciar la eliminación y la confirmación explícita que ya existe.

## Etapas de trabajo

### Etapa 1 — Definir experiencia y alcance

- Acordar qué significa visualmente el tema Intermedio (por ejemplo, fondos gris grafito y contraste menos intenso que el tema oscuro actual).
- Definir ubicación del engranaje y nombres de las secciones.
- Revisar qué opciones de seguridad y notificaciones soporta la versión actual antes de ofrecer controles en la interfaz.
- Hacer un esquema móvil y escritorio para Perfil, Ajustes y Gestión de alumnos.

**Resultado:** flujo de pantallas aprobado antes de tocar datos o estilos.

### Etapa 2 — Fotos de perfil

- Añadir un campo opcional `avatar_url` al perfil y reflejarlo en el modelo de TypeScript.
- Usar Supabase Storage para guardar imágenes, con una ruta por usuario y políticas para que cada persona solo pueda cambiar su propia foto.
- Definir límites de formato y tamaño, y mostrar vista previa, estado de carga, opción de reemplazo y avatar con iniciales cuando no haya foto.
- Mostrar la foto en el perfil propio y junto al nombre en la lista de alumnos del entrenador.

**Resultado:** cada usuario puede cargar y actualizar su foto; la lista del entrenador la presenta sin romperse cuando no hay imagen.

### Etapa 3 — Apariencia y ajustes

- Crear un servicio de preferencias que aplique el tema mediante atributos o clases globales y variables CSS.
- Preparar paletas Oscura, Intermedia y Clara comprobando legibilidad de texto, campos, tarjetas, botones, avisos y estados.
- Guardar la preferencia localmente para que se aplique de inmediato en el mismo dispositivo. Evaluar guardarla también en el perfil si se quiere sincronizar entre dispositivos.
- Crear una pantalla de ajustes accesible desde el engranaje, con secciones diferenciadas para apariencia, perfil y cuenta/privacidad.
- Trasladar allí la eliminación de cuenta y mantener su confirmación; reducir el texto explicativo a una frase directa.

**Resultado:** el usuario encuentra sus preferencias en un lugar único, y el tema persiste según la decisión de almacenamiento.

### Etapa 4 — Perfil del entrenador

- Dar al entrenador acceso a su propio perfil y preferencias, con foto, nombre y datos de contacto pertinentes.
- Reutilizar el mismo selector de tema y la misma pantalla de ajustes que usa el alumno.
- Mostrar una vista previa de cómo se verá su foto y permitir reemplazarla.
- Evitar opciones exclusivas de alumnos en la cuenta del entrenador; revisar eliminación y privacidad por separado según las reglas actuales del sistema.

**Resultado:** el entrenador puede personalizar su perfil sin salir de su área de trabajo.

### Etapa 5 — Orden y comodidad en Gestión de alumnos

- Reorganizar cada tarjeta: foto e identidad en primer nivel, estado visible, y acciones en un grupo consistente.
- En móvil, apilar las acciones con ancho cómodo y evitar botones cortados o saltos difíciles de seguir; en escritorio, usar mejor el espacio horizontal.
- Dar prioridad a “Ver progreso” como acción principal y ubicar Activar/Desactivar como acción secundaria claramente identificada.
- Revisar textos largos, espaciado, foco de teclado y estados de carga.
- Considerar búsqueda o filtros por estado cuando el volumen de alumnos lo justifique.

**Resultado:** el entrenador identifica a cada alumno rápidamente y puede ejecutar acciones sin confusión en móvil ni escritorio.

### Etapa 6 — Revisión y cierre

- Revisar manualmente los flujos en tamaños de móvil y escritorio.
- Comprobar carga, reemplazo y ausencia de foto; persistencia del tema; acceso a ajustes en ambos roles; y confirmación de eliminación.
- Revisar políticas de Storage y permisos de perfil para evitar que un usuario modifique la foto o preferencias de otra persona.
- Actualizar documentación y lista de pendientes después de completar cada etapa.

## Criterios de aceptación

- El perfil del alumno tiene foto opcional y presenta un avatar alternativo cuando no se ha cargado una.
- El acceso a ajustes es visible y conduce a opciones ordenadas por tema.
- Los tres temas se leen bien en pantallas principales y la selección permanece al recargar.
- La eliminación de cuenta está en Cuenta y privacidad, con poco texto y confirmación antes de ejecutar.
- El entrenador puede editar su perfil y usar las mismas preferencias visuales.
- Las tarjetas de alumnos muestran foto, identidad, estado y acciones con disposición clara en móvil y escritorio.
- Cada usuario solo puede cambiar sus propios datos y foto, sujeto a las políticas de base de datos y Storage.

## Orden recomendado para avanzar

1. Dibujar y acordar navegación y tema Intermedio.
2. Implementar el campo y almacenamiento seguro de fotos.
3. Construir temas y pantalla de ajustes.
4. Reordenar el perfil del alumno y mover allí la eliminación.
5. Añadir edición de perfil del entrenador.
6. Mejorar las tarjetas y acciones de Gestión de alumnos.
7. Revisar responsive, permisos y persistencia de preferencias.

## Decisiones por confirmar durante el diseño

- Si la preferencia de tema debe sincronizarse entre dispositivos o guardarse solo en cada dispositivo (decisiones de cada dispositivo. la forma default es el punto medio)
- Qué datos de contacto del entrenador serán visibles para alumnos. (foto de perfil, nombre, su rol de entrenador)
- Si “notificaciones” se refiere solo a avisos internos o también a correos; no mostrar interruptores para canales que aún no se puedan controlar. (seran solo para la app)
- Tamaño máximo y formatos permitidos para las fotos. (Recomendación para tu aplicación
Característica	Especificación recomendada
Tamaño ideal	512 × 512 px
Tamaño mínimo	200 × 200 px
Tamaño máximo	1024 × 1024 px
Peso máximo	5 MB
Formatos permitidos	JPG, JPEG, PNG, WebP
Relación de aspecto	1:1 (cuadrada))
