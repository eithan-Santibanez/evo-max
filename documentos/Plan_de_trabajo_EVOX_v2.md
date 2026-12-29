# Plan de Trabajo: Plataforma EVOX Training (v2)

**Fecha:** 25 de diciembre de 2026  
**Arquitectura:** Angular (Vercel) + Supabase (PostgreSQL, Auth, Realtime, Storage)  
**Costo de infraestructura (v1):** US$0/mes (Planes gratuitos de Vercel y Supabase)

---

## 1. Objetivo y Estrategia de Entrega

Construir una plataforma para que el entrenador gestione a sus alumnos y asigne entrenamientos, y para que cada alumno registre su progreso, consulte ejercicios y se comunique con el entrenador.

* **Entregable 1 — Web Funcional (Responsive / PWA):** Incluye tanto el **Portal del Entrenador** como el **Portal del Alumno** (adaptado a pantallas móviles para usarse desde el navegador del teléfono).
* **Entregable 2 — Apps Móviles (Android e iOS):** Una vez validada la web con alumnos reales, se empaqueta la misma base de código Angular usando **Ionic + Capacitor** para publicar en Google Play y App Store.

> **Nota sobre pagos:** Los pagos de mensualidades se realizan mediante transferencia directa a la cuenta personal del cliente. No se incluye pasarela de pagos ni cobros dentro de la app; solo un estado manual de alumno (`activo` / `inactivo`) gestionado por el entrenador.

---

## 2. Alcance de la Primera Versión (Web v1)

| Módulo | Alumno (Web móvil / PWA) | Entrenador (Web) |
| :--- | :--- | :--- |
| **Cuenta y acceso** | Registro, inicio de sesión, recuperación de clave, perfil y consentimiento de privacidad | Aprobar, ver, activar/desactivar alumnos |
| **Biblioteca de ejercicios** | Ver video (YouTube no listado) y explicación de cada ejercicio | Crear, editar y organizar ejercicios |
| **Rutinas** | Ver rutina asignada por día (series, repeticiones, carga sugerida, descansos) | Crear, duplicar y asignar rutinas a alumnos |
| **Registro de entrenamientos** | Registrar series, repeticiones y carga real realizada | Ver adherencia y sesiones completadas |
| **Medidas y peso** | Registrar peso y medidas corporales, ver gráfico de evolución | Revisar historial y evolución de cada alumno |
| **Comunicación** | Chat directo con el entrenador (tiempo real) | Bandeja de mensajes con alumnos |
| **Notificaciones (in-app)** | Aviso de nueva rutina o mensaje nuevo | Aviso de mensajes nuevos y entrenamientos completados |

---

## 3. Fases Posteriores

* **Fase 2 — Apps Móviles + Seguimiento Profesional:**
  * Empaquetado Android e iOS con Capacitor + notificaciones push nativas (FCM / APNs).
  * Evaluaciones físicas, fotografías de progreso (Supabase Storage), check-in semanal, volumen por grupo muscular y agenda.
* **Fase 3 — Automatización:**
  * Sugerencias de sobrecarga progresiva, alertas inteligentes, informes automáticos, integración con relojes deportivos y asistente de IA.

---

## 4. Arquitectura Técnica (US$0/mes en v1)

* **Frontend Web:** Angular (desplegado en **Vercel** — Plan Hobby gratuito).
* **Base de datos y Backend:** **Supabase** (Plan Free gratuito):
  * **PostgreSQL:** Almacenamiento relacional de usuarios, ejercicios, rutinas, registros, medidas y mensajes.
  * **Supabase Auth:** Registro, login, recuperación de contraseña y manejo de sesiones JWT.
  * **Row Level Security (RLS):** Seguridad a nivel de fila para que cada alumno solo acceda a sus propios datos.
  * **Supabase Realtime:** Chat en vivo sin necesidad de montar servidores WebSocket propios.
* **Videos de ejercicios:** Enlaces de YouTube en modo *no listado* para evitar costos de almacenamiento y streaming.
* **Futuro Móvil:** Ionic + Capacitor sobre el mismo proyecto Angular.

---

## 5. Cronograma Estimado — Entregable 1 (Web Funcional)

Estimación para 1 desarrollador (~20 horas semanales): **8 a 10 semanas**.

| Semanas | Etapa | Entregable |
| :--- | :--- | :--- |
| **1 y 2** | Diseño de pantallas, configuración de Supabase (tablas + RLS) y proyecto Angular | Estructura base + prototipo navegable |
| **3 y 4** | Autenticación, roles (entrenador/alumno), consentimiento y gestión de alumnos | Alumnos pueden registrarse y el entrenador aprobarlos |
| **5 y 6** | Biblioteca de ejercicios (con YouTube) y constructor/asignación de rutinas | Entrenador crea y asigna rutinas |
| **7 y 8** | Registro de entrenamientos, medidas, peso y gráficos de evolución | Alumno registra sesiones y ve su progreso |
| **9 y 10** | Chat en tiempo real (Supabase Realtime), notificaciones in-app, pruebas con 3–5 alumnos y despliegue final | **Web v1 funcional en producción (Vercel + Supabase)** |

---

## 6. Datos Personales y Seguridad (Ley 21.719)

* Aceptación explícita de política de privacidad y consentimiento al registrarse.
* Aislamiento estricto de datos mediante **RLS** en PostgreSQL.
* Opción de eliminación de cuenta y datos personales.
* Respaldos periódicos desde Supabase.

---

## 7. Insumos que debe entregar el cliente

1. Logo, paleta de colores y nombre definitivo de la marca.
2. Lista inicial de ejercicios con sus enlaces de video (YouTube no listado).
3. Ejemplos de rutinas reales y lista exacta de medidas corporales a registrar.
4. 3 a 5 alumnos de confianza para pruebas finales en la semana 9.

---

## 8. Pendientes y Recordatorios Técnicos

* **Mantener Supabase Free activo:** Configurar un ping automático cada 3 días (por ejemplo con GitHub Actions o cron-job.org) cuando estemos más avanzados, para evitar que el proyecto gratuito se pause tras 7 días sin actividad.
* **SMTP propio para correos (antes de lanzar con alumnos):** Configurar un SMTP gratuito (ej. Resend o Brevo) en Supabase (*Authentication → SMTP Settings*) para evitar el límite de 2 correos/hora del servidor por defecto. *(Hecho con Brevo para pruebas; falta agregar dominio propio si el cliente compra uno).*
* **Aviso de Spam en UI:** Agregar en las pantallas de registro y recuperación de clave el mensaje *"Revisa también tu carpeta de Spam si no encuentras el correo"*. *(Implementado).*
* **Flujo de trabajo (Local primero):** Todos los cambios nuevos se desarrollan y prueban primero en entorno local (`http://127.0.0.1:4200`). Solo se hace `push` a `main` (despliegue en Vercel) cuando el cambio esté validado y aprobado en local.
