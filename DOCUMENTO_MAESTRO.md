# Documento Maestro — DINKY Estudio de Tatuajes

Este documento concentra todas las decisiones técnicas, metodológicas, de datos y de negocio cerradas para la aplicación **DINKY Estudio de Tatuajes**. Refleja el estado exacto implementado en el repositorio.

---

## 1. Motor de arquetipos (`src/engine/archetypeEngine.ts`)

El motor es **determinista** y no depende de inteligencia artificial generativa. Se ejecuta en backend (`/api/sesiones/calcular` y `/api/sesiones/calcular-publico`), se reutiliza en utilidades de inconsistencia y su versión pública está replicada en `firestore.rules` para impedir manipulaciones en altas sin autenticación.

### 1.1 Cruce de bloques (Bloque II como eje)
- **Prioridad de evaluación:** `Regla reforzada > Regla secundaria > Base del Bloque II`.
- Si falta cualquiera de los cuatro bloques (`Bloque_I` a `Bloque_IV`), el motor devuelve `Arquetipo: "No definido"` y el resto de salidas vacías (excepto `Consistencia` si ya fue evaluada).
- **Bloque IV** (`IV.A El Peso`, `IV.B El Ritmo`, `IV.C La Ausencia`, `IV.D El Espacio`) es obligatorio para completar el ritual y aporta contexto cualitativo, pero no altera la tabla de cruce.

| Bloque II (Eje) | Base | Regla reforzada | Regla secundaria |
| --- | --- | --- | --- |
| **II.A Umbral** | `Nómada` | `I.C` o `III.C` → `Nómada` | `I.A` o `III.B` → desempate (`Observador` / `Estructuralista`; base `Nómada`, matiz `Muy alta` → `Observador`) |
| **II.B Escudo** | `Centinela` | `III.A` → `Centinela` | `I.D` o `III.B` → `Ancla` |
| **II.C Espejo** | `Observador` | `III.D` → `Observador` *(si además `I.B` o `I.C`: `Alquimista` si figura o consistencia `Muy alta`; `Observador` si consistencia `Baja` o vacía)* | `I.B` o `I.C` → `Alquimista` |
| **II.D Eje** | Desempate (`Ancla` / `Estructuralista`; base `Ancla`, matiz `Muy alta` → `Estructuralista`) | `I.A` o `III.B` → `Estructuralista` | `I.C` o `III.C` → desempate (`Alquimista` / `Nómada`; base `Ancla`, matiz `Muy alta` → `Alquimista`) |

### 1.2 Regla de desempate
1. **Palabras clave en `Nombre_V`:**
   - `Estructuralista`: `orden`, `estructura`
   - `Ancla`: `centro`, `eje`
   - `Alquimista`: `transformacion`, `cambio`
   - `Nómada`: `viaje`, `camino`
2. **Nivel de consistencia:**
   - `Baja` → regresa a `baseBloqueII`.
   - `Muy alta` → aplica `matizSiMuyAlta`.
   - `Media`, `Alta` o vacía (flujo público) → regresa a `baseBloqueII`.

### 1.3 Validación de consistencia (0–6)
Evaluada únicamente por el tatuador en consulta (en el flujo público queda vacía):

| Dimensión | +2 puntos | +1 punto | 0 puntos |
| --- | --- | --- | --- |
| **El Peso** (`Consistencia_peso`) | `Explicó` | `No supo` | `Todas iguales` |
| **El Ritmo** (`Consistencia_ritmo`) | `Natural` | `Un poco forzado` | `Muy forzado` |
| **El Vacío** (`Consistencia_vacio`) | `Cubren` | `Falta algo` | `Falta algo importante` |

- **Conversión a nivel:** `5–6` = `Muy alta` · `3–4` = `Alta` · `2` = `Media` · `0–1` = `Baja`.

### 1.4 Tabla de salida, etapa del proceso, respuesta social y tradición
| Arquetipo | Estilo recomendado | Sesiones | Presupuesto estimado (interno) | Etapa del proceso | Respuesta social | Tradición cultural (`narrativaRitual.ts`) |
| --- | --- | --- | --- | --- | --- | --- |
| **Estructuralista** | Línea fina / Geométrico | 1-2 | $40-$80 | Resolución | Transmite claridad, criterio y firmeza; ordena el espacio sin estridencias. | Tā moko maorí (estructura, jerarquía, identidad) |
| **Alquimista** | Orgánico / Fluido | 1-2 | $40-$70 | Incubación | Evoca profundidad, cambio interno y misterio sereno; invita a mirar más allá de la superficie. | Neotradicional / Acuarela (transformación, color, proceso) |
| **Centinela** | Alto contraste / Saturación | 2-3 | $60-$100 | Impulso / Acción | Proyecta resguardo, determinación y frontera clara frente al exterior. | Blackwork / Tribal (frontera, protección, contraste) |
| **Nómada** | Fluido / Espacios abiertos | 2-3 | $50-$90 | Transición | Sugiere movimiento, apertura y tránsito vital; acompaña etapas de cambio. | Irezumi japonés (narrativa, dirección, recorrido) |
| **Ancla** | Símbolo / Línea fina | 1 | $20-$50 | Anclaje / Mantenimiento | Comunica arraigo, calma y estabilidad; funciona como punto de gravedad personal. | Old School americano (memoria, símbolo, simpleza) |
| **Observador** | Catálogo / Flash | 1 | $20-$40 | Apertura / Reconocimiento | Refleja lucidez, introspección y atención al detalle; genera una presencia contenida y consciente. | Fine Line / Sticker (detalle, catálogo, mirada) |

### 1.5 Tamaño recomendado (Bloque III) y multipieza
- `III.A La Expansión` *(alias heredado: `III.A La Escala - Grande`)* → `15-20 cm` (20 cm máx. para suma).
- `III.B La Contracción` *(alias heredado: `III.B La Escala - Pequeño`)* → `5-10 cm` (10 cm máx.).
- `III.C El Camino` → `10-15 cm` (15 cm máx.).
- `III.D Fragmentado` → `Variable`.
- **Sesiones por suma total de cm (multipieza):** `≤ 20 cm` → `1` · `21–35 cm` → `2` · `> 35 cm` → `3+`.
- **Regla Q.2 (sesión diagnóstica):** Se recomienda si la suma de cm de las piezas es **`> 30 cm`**, o si el estilo incluye `Realismo` o `Blackwork` junto con nivel de detalle alto (`alto`, `alta`, `muy detallado`, `extremo`).

---

## 2. Estructura de datos (`firebase-blueprint.json` / `src/types/dinky.ts`)

### 2.1 Colección `clientes` (18 campos exactos)
1. `ID_cliente` (`string`, máx. 128, `CLI-XXXX`, inmutable)
2. `Nombre` (`string`, 1–160)
3. `Correo` (`string`, 3–180, normalizado a minúsculas)
4. `Teléfono` (`string`, máx. 40)
5. `Nro_cedula` (`string`, máx. 40)
6. `Edad` (`number` 1–130 o `null`)
7. `Género` (`Masculino` | `Femenino` | `Otro` | `Prefiero no decirlo` | `""`)
8. `Canal_captacion` (`string`, máx. 80)
9. `Alergias` (`string`, máx. 500)
10. `Consentimiento` (`boolean`)
11. `Timestamp_consentimiento` (`string`, máx. 64, ISO)
12. `Tipo_cliente` (`Nuevo` | `Recurrente` | `VIP` | `Artista` | `Promocional`)
13. `Notas` (`string`, máx. 2000; incluye bioseguridad, datos de tutor y referencias)
14. `Estilo_deseado` (`string`, máx. 100)
15. `Color_deseado` (`string`, máx. 80)
16. `Nivel_detalle_deseado` (`string`, máx. 80)
17. `Imagen_referencia_url` (`string`, máx. 500)
18. `Fecha_registro` (`string`, máx. 64, ISO, inmutable)

### 2.2 Colección `sesiones`
En `firestore.rules` se exigen **32 campos requeridos** y se permiten **7 opcionales** *(en `firebase-blueprint.json` figuran 34 `required` al incluir `Matiz_III` y `Codigo_cita`)*.

- **28 campos base:** `ID_sesion`, `Cliente_ID`, `Correo_cliente`, `Fecha_sesión`, `Bloque_I`, `Bloque_II`, `Bloque_III`, `Bloque_IV`, `Detalle_V`, `Origen_V`, `Transformación_V`, `Nombre_V`, `Notas_sesión` (máx. 4000), `Estilo`, `Tamaño`, `Zona`, `Sesiones_estimadas`, `Nivel_detalle`, `Cover_up`, `Monto_acordado`, `Estado` (`Pendiente`, `Confirmada`, `En proceso`, `Finalizada`, `Cancelada`), `Arquetipo`, `Consistencia`, `Estilo_recomendado`, `Tamaño_recomendado`, `Sesiones_recomendadas`, `Presupuesto_estimado`, `Frase_autor`.
- **4 campos limpios (Prompt Maestro 5, requeridos):**
  - `Tipo_monto` (`""`, `Fijo`, `Por sesión`, `A convenir`, `Permuta`, `Seña + saldo`)
  - `Notas_pago` (máx. 500)
  - `Presupuesto_cliente` (máx. 80)
  - `Analisis_presupuesto` (máx. 1000)
- **7 campos opcionales:**
  - `Matiz_III` (máx. 40; campo heredado, vacío en sesiones nuevas)
  - `Codigo_cita` (`^[A-Z0-9]{6}$`; obligatorio en alta pública)
  - `Consistencia_peso`, `Consistencia_ritmo`, `Consistencia_vacio`, `Consistencia_puntaje` (`0–6` o `null`)
  - `Piezas` (arreglo de **1 a 8** objetos con: `Bloque_I`, `Bloque_II`, `Bloque_III`, `Bloque_IV`, `Zona`, `Tamaño`, `Arquetipo`, `Presupuesto_estimado`, `Sesiones_recomendadas`)
- **Verbalización y calidad del ritual (V.7) en `Notas_sesión`:**
  Para no modificar el esquema cerrado de `sesiones`, se almacena en la etiqueta `[Verbalizacion]{JSON}[/Verbalizacion]` dentro de `Notas_sesión` con claves compactas:
  - `i1` (`Intento_1`), `i2` (`Intento_2`), `cat` (`Categoria`), `i3` (`Intento_3`), `i3c` (`Intento_3_confirmacion`), `sin` (`Sintesis_figura`), `conf` (`Confirmacion_cliente`), `obs` (`Observaciones_verbalizacion`).
  - `orig` (`b1`, `b2`, `b3`, `b4`, `i1`, `i2`, `cat`): valores `Original` | `Guiada` | `Recomendada` | `Categoría` | `Azar`.
  - `cal` (`Calidad_resultado`): `Resultado sólido` | `Resultado con apoyo` | `Resultado a validar en consulta`.
  - Marca textual `[Migración pendiente]` (MIG.1) si una sesión antigua no tenía datos extraíbles de pago/presupuesto; se retira automáticamente al guardar datos limpios.

### 2.3 Colecciones auxiliares
- `correos_unicos/{correoKey}`: `{ clienteId }` (índice de unicidad).
- `contadores/dinky`: `{ nextClienteSeq, nextSesionSeq }`.
- `citas_publicas/{ID_sesion}_{Codigo_cita}`: proyección sin PII (`Codigo_cita`, `Sesion_ID`, `Fecha_sesión`, `Zona`, `Arquetipo`, `Estado`, `Actualizado_cliente_at`).
- `sesion_codigos/{sesionId}`: `{ Sesion_ID, Codigo_cita }` (mapa privado del tatuador).
- `perfil_estudio/{perfilId}`: datos públicos de contacto del estudio.
- `clientes_recurrentes_publico/{sha256}`: proyección controlada (`Cliente_ID`, `Nombre`, `Correo`, `Ultimo_arquetipo`, `Fecha_ultima_sesion`, `Citas_pendientes` máx. 10, `Actualizado_at`).
- `errores/{errorId}`: `{ Timestamp, Mensaje, Contexto, Usuario, Stack? }`.

---

## 3. Flujo del cliente (`FormularioPublicoView.tsx`)

1. **Portada:** Presentación, acceso a **Descubre tu arquetipo**, agendado directo y verificación de **cliente recurrente** por correo.
2. **Carta 0 (`El Tratado del Trazo`):** Marco ritual antes de elegir.
3. **Bloques I–IV (cuadrícula 2×2):**
   - Bloque I: *¿Desde dónde miras el mundo?* (`Línea Recta`, `Mancha`, `Núcleo Orgánico`, `Vacío`).
   - Bloque II: *¿Cómo te relacionas con lo que te rodea?* (`Umbral`, `Escudo`, `Espejo`, `Eje`).
   - Bloque III: *¿Cómo construyes lo que construyes?* (`La Expansión`, `La Contracción`, `El Camino`, `Fragmentado`).
   - Bloque IV: *¿Qué te mueve y qué te sostiene?* (`El Peso`, `El Ritmo`, `La Ausencia`, `El Espacio`).
4. **Verbalización paso a paso:**
   - Pantalla 0: introducción (*"Una imagen que te represente"*).
   - Pantalla 1 (Intento 1): pregunta base + 6 conectores narrativos + botón **"Sorpréndeme"** (pool de 30 ideas seguras).
   - Pantalla 2 (Intento 2): primer apoyo con las tres primeras cartas + 5 conectores de escena + **"Sorpréndeme"**.
   - Pantalla 3 (Categoría): 6 categorías (`Animal`, `Planta`, `Objeto`, `Símbolo`, `Paisaje`, `Abstracto`).
5. **Datos del ritual:** Captura de **nombre completo** y **WhatsApp** antes de revelar el arquetipo.
6. **Presupuesto:** Se captura en el paso 5 del agendado (`$20-$40`, `$40-$70`, `$70-$100`, `$100-$150`, `$150+`) y se compara con el arquetipo (`Alineado`, `Bajo`, `Alto`, `Atípico` cuando la desviación relativa supera el 50%).
7. **Revelación:**
   - Arquetipo, frase de autor y nota sobre arquetipos como *"fotografías del momento"* si el cliente repite el ritual.
   - Sección **"¿Qué significa esto para tu tatuaje?"** (S.1): 5 bloques cualitativos (qué SÍ te va a representar, qué NO, por qué, frase para recordar, paso siguiente).
   - Marca de calidad del resultado (V.7) y aviso Q.2 si requiere sesión diagnóstica.
   - Sección **"Lo que te recomendamos"** (REC.2): 4 párrafos narrativos (incertidumbre, dirección concreta + tradición, conexión con la figura, paso concreto hacia sesión diagnóstica).
   - El `Presupuesto_estimado` interno no se muestra al cliente.
8. **Agendado en 6 secciones:**
   1. **Datos personales** (incluye modal de tutor legal si es menor de edad).
   2. **Bioseguridad** (alergias, anticoagulantes, piel, enfermedades sanguíneas, medicamentos, embarazo/lactancia, diabetes, epilepsia).
   3. **Consentimiento** (aceptación explícita con marca temporal ISO).
   4. **Pre-cita y piezas** (fecha tentativa, 1 a 8 piezas, zona, tamaño, estilo/color/detalle deseado, imagen de referencia).
   5. **Presupuesto** (rango seleccionado por el cliente y feedback de alineación).
   6. **Observaciones y resumen** (revisión final, condiciones de abono y envío).

---

## 4. Panel del tatuador (`src/App.tsx`)

Protegido por `AuthGate.tsx` (Google Auth verificado + verificación de correo dueño o `/admins/{uid}`). Vistas:

- **Clientes:** CRUD de clientes, búsqueda, ficha completa e historial/evolución de arquetipos por sesión.
- **Sesiones:** Listado, filtros por estado y alta de nuevas sesiones.
- **Detalle de Sesión:** Edición de campos, verbalización paso a paso (5 pantallas: Intento 1, Intento 2, Intento 3 del tatuador, síntesis, observaciones), modal de Bloque V, consistencia (0–6), alertas de inconsistencia doble/triple, calidad V.7, recomendación de consulta, alerta Q.2 con botón para agendar sesión diagnóstica, QR de cita, correo de confirmación (SendGrid) y migración automática al abrir (MIG.1).
- **Cédula de Autor:** Vista imprimible y descarga PNG con narrativa resumida (párrafos 1, 2 y 4) sin repetir etiquetas redundantes.
- **Estadísticas:** Conteos generales, distribución de arquetipos, estilos más pedidos, zonas más tatuadas y presupuesto promedio vs. monto acordado.
- **Consultas:** Bandeja de consultas de servicios enviadas por visitantes.
- **Perfil del estudio:** Edición de nombre, teléfono, correo, Instagram, WhatsApp, dirección y horarios.
- **Backup:** Exportación manual JSON (`dinky-backup-YYYY-MM-DD.json`) desde el navegador sin Service Account (BK.2).
- **Errores:** Últimos 50 registros silenciosos con filtros por origen, búsqueda, stack desplegable y descarte (ERR.1).

---

## 5. Reglas de Firestore (`firestore.rules`)

- **Bloqueo por defecto** en toda ruta no declarada.
- **Solo lectura/listado del tatuador** en `clientes`, `sesiones`, `sesion_codigos`, `errores` y listados de `citas_publicas`, `perfil_estudio` y `clientes_recurrentes_publico`.
- **Altas públicas atómicas:** Exigen escritura simultánea coherente (`correos_unicos` + `clientes` + `sesiones` + `citas_publicas` + `sesion_codigos`) y validación exacta del motor de cruce de arquetipos.
- **Reagendado público limitado:** Solo permite modificar `Fecha_sesión` (en `sesiones` y `citas_publicas` en el mismo batch) si el estado es `Pendiente` o `Confirmada`, coincide `Codigo_cita`, y tanto la fecha actual como la nueva están a más de 48 horas.
- **Registro de errores:** Creación pública permitida solo con esquema exacto y `Timestamp == request.time`; sin `update`, y `get`/`list`/`delete` exclusivos del tatuador.

---

## 6. Decisiones de negocio

### 6.1 Condiciones de abono (`CONDICIONES_ABONO_TEXTO`)
- **Abono del 50%** del total para reservar:
  - **30% reserva de espacio:** no reembolsable, no transferible.
  - **20% material:** queda a favor del cliente si cancela, aplicable a una nueva cita pagando nuevamente el 30% de reserva de espacio.
- **50% restante:** se paga el día de la cita.
- **Reagendado:** 1 vez, con al menos **48 horas** de anticipación (mantiene el abono). Fuera de ventana o inasistencia: se pierde el 30% y queda el 20% a favor.
- **Vigencia del abono:** **45 días** desde el pago.
- **Moneda:** Precios en **USD referencial**. Pago en **Bs a tasa BCV** del día. Saldo en USD.

### 6.2 Código de cita y QR
- Cada sesión recibe un `Codigo_cita` aleatorio de 6 caracteres (alfabeto sin caracteres ambiguos `23456789ABCDEFGHJKMNPQRSTUVWXYZ`, validado como `[A-Z0-9]{6}`).
- `CitaQrCard.tsx` genera un QR que apunta a `?vista=mi_cita&sesion={ID_sesion}&codigo={Codigo_cita}` para consulta y reagendado sin iniciar sesión ni exponer PII.

### 6.3 Cliente recurrente con doble validación (Q.3 / Q.3.1)
1. El visitante ingresa su correo en la portada (`correos_unicos/{correo}`).
2. Si existe, **no se muestran datos**; se solicita cédula y teléfono.
3. El backend (`POST /api/clientes/validar-recurrente`, con fallback al SDK cliente) calcula el hash `SHA-256(correo_norm|cedula_norm|tel_clave)` y consulta `clientes_recurrentes_publico/{hash}` bajo `firestore.rules`.
4. Si coincide, muestra únicamente nombre, correo, último arquetipo, fecha de última sesión y citas pendientes. No permite listar ni modificar el documento real de `clientes`.

---

## 7. Limitaciones conocidas y deuda técnica

1. **Dependencia del plan Starter Tier (Spark):** `firebase-admin` no puede leer/escribir Firestore desde `server.ts` sin Cloud Billing/IAM. Si se migra a Blaze, conviene mover las altas públicas al servidor y activar el backup SQLite automático (`BK.1`).
2. **Consultas de servicios (`/api/consultas-servicios`):** Sin acceso IAM en Firestore, persisten en `/tmp` (almacenamiento efímero) y dependen de SendGrid para respaldo por correo.
3. **Diferencia menor blueprint vs. reglas:** `firebase-blueprint.json` marca `Matiz_III` y `Codigo_cita` como `required` (34 campos), mientras `firestore.rules` los mantiene opcionales en `isValidSesion` (32 requeridos + 7 opcionales) por compatibilidad con sesiones antiguas.
4. **Sesiones antiguas en "Mi cita" (MIG.1):** Los visitantes sin sesión no pueden migrar `/sesiones/{id}`; el tatuador debe abrirlas una vez desde el panel.
5. **Restauración y alcance de `correos_unicos` en BK.2:** El backup JSON es manual, no cuenta con pantalla de importación/restauración y no puede listar documentos huérfanos de `correos_unicos` sin cliente/sesión asociada (por `allow list: if false`).
6. **Almacenamiento embebido en `Notas_sesión`:** Verbalización, orígenes, calidad (V.7) y marcas `[Migración pendiente]` conviven en `Notas_sesión` (límite 4000 caracteres).
7. **Límite de suscripciones en vivo:** `subscribeClientes` limita a 200, `subscribeSesiones` a 300 y `subscribeErrores` a 50 registros; `EstadisticasView` y `BackupView` hacen lecturas `getDocs` completas (cuidado con la cuota diaria de Spark al escalar).
8. **Componente heredado:** `BloqueIICarrusel.tsx` permanece en `src/components/` aunque la UI actual usa cuadrícula 2×2 en los cuatro bloques.
9. **Conteo de reagendados:** La regla de *"1 vez"* está documentada en los avisos legales, pero `firestore.rules` valida la ventana de 48 horas y no lleva un contador de número de reagendados.

---

## 8. Prompts aplicados y orden cronológico

| Orden | Identificador / Bloque | Resumen de lo aplicado |
| --- | --- | --- |
| 1 | Base del sistema y Prompt Maestro 5 | Arquitectura cliente/tatuador, motor de arquetipos, `firestore.rules` endurecidas, migración a 4 campos limpios de pago y presupuesto (`Tipo_monto`, `Notas_pago`, `Presupuesto_cliente`, `Analisis_presupuesto`). |
| 2 | Bloque coordinado (Cambios 1–10) | Renombre de `III.A La Expansión` y `III.B La Contracción`, verbalización del tatuador paso a paso y ajustes del flujo/panel. |
| 3 | Unificación 2×2 + evolución + guía | Cuadrícula 2×2 en bloques I–IV, evolución de arquetipos en detalle de cliente y aviso de repetición en revelación. |
| 4 | **CAMBIO V.7** | Registro del origen de cada respuesta (`Original`, `Guiada`, `Recomendada`, `Categoría`, `Azar`) y marca de calidad (`Resultado sólido`, `Resultado con apoyo`, `Resultado a validar en consulta`). |
| 5 | **CAMBIO S.1** | Sección cualitativa *"¿Qué significa esto para tu tatuaje?"* en 5 bloques con tabla de cualidades SÍ/NO por arquetipo. |
| 6 | **CAMBIO REC.1** | Recomendaciones basadas en arquetipo y tradición cultural en revelación, Cédula de Autor y panel. |
| 7 | **CAMBIOS Q.2 y Q.3** | Regla de sesión diagnóstica (`> 30 cm` o Realismo/Blackwork con detalle alto) y flujo de cliente recurrente con doble validación. |
| 8 | **CAMBIO Q.3.1** | Proyección pública `clientes_recurrentes_publico` con hash SHA-256, endpoint `POST /api/clientes/validar-recurrente` y ocultamiento de `Presupuesto_estimado` al cliente. |
| 9 | **CAMBIO REC.2** | Reescritura de recomendaciones como narrativa en 4 párrafos (*"Lo que te recomendamos"*) en revelación, versión breve en Cédula de Autor y nota en panel. |
| 10 | **CAMBIOS MIG.1, BK.1 y ERR.1** | Migración por sesión al leer (`migrarSesionAlLeer`), script de backup local a SQLite (`firebase-admin` + `node:sqlite`) y registro silencioso de errores + vista **Errores**. |
| 11 | **CAMBIO BK.2** | Backup manual JSON desde la app (`BackupView`) usando SDK cliente autenticado, compatible con Spark sin Service Account. |
| 12 | **CAMBIO DOC.1** *(y docs maestros)* | Creación de `README.md`, `DOCUMENTO_MAESTRO.md` y `METODO_DINKY.md` sin modificar código. |
