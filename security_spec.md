# Security Spec — DINKY Estudio de Tatuajes

## 1. Data Invariants
1. Solo el administrador interno verificado del estudio (`IbrahimGomez13@gmail.com` con `email_verified == true` o documento en `/admins/{uid}`) puede leer (`get`/`list`), crear manualmente, o eliminar registros en `/clientes`, `/sesiones` y `/sesion_codigos`.
2. Todo documento en `/clientes/{clienteId}` debe contener exactamente las 18 llaves definidas en `firebase-blueprint.json` sin campos fantasma.
3. Todo documento en `/sesiones/{sesionId}` debe contener únicamente las llaves definidas en `firebase-blueprint.json` (28 campos base + opcionales `Matiz_III`, `Codigo_cita`, `Consistencia_peso`, `Consistencia_ritmo`, `Consistencia_vacio`, `Consistencia_puntaje`), referenciar un `Cliente_ID` existente en `/clientes/{Cliente_ID}`, y mantener inmutables `ID_sesion` y `Cliente_ID` tras la creación.
4. Ningún identificador (`clienteId`, `sesionId`, `ID_cliente`, `ID_sesion`, `Cliente_ID`) puede exceder 128 caracteres ni contener caracteres fuera de `^[a-zA-Z0-9_\-]+$`.
5. Cada campo string tiene límite de longitud explícito (`.size()`) para evitar ataques de agotamiento de almacenamiento.
6. `/citas_publicas/{lookupKey}` (clave `{ID_sesion}_{Codigo_cita}`) nunca almacena PII sensible (sin correo, teléfono, cédula, alergias, notas clínicas, monto ni datos de tutor). `list` está bloqueado para usuarios no autenticados (`isStudioOwner()` únicamente) y `get` exige conocer exactamente tanto `ID_sesion` como el `Codigo_cita` de 6 caracteres.
7. Las actualizaciones públicas sobre `/citas_publicas/{lookupKey}` y `/sesiones/{sesionId}` únicamente permiten modificar `Fecha_sesión` (prohibido modificar `Estado`, `Monto_acordado` u otros campos) cuando la sesión está `Pendiente` o `Confirmada`, exigen coincidencia de `Codigo_cita` y fecha nueva con al menos 48 horas de anticipación, y exigen mutación atómica emparejada con `Actualizado_cliente_at == request.time`.
8. En el alta pública con descubrimiento, `Bloque_III` solo acepta los 4 valores vigentes, `Arquetipo` debe coincidir exactamente con el motor de cruce de Bloque II (prohibido inventar o alterar el arquetipo), `Tamaño_recomendado` con Bloque III, y `Consistencia` permanece vacía (`""`) hasta la validación del tatuador en estudio.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read on `/clientes`**: `request.auth == null`.
2. **Unauthenticated write on `/sesiones` (sin batch con `sesion_codigos` y `citas_publicas`)**: `request.auth == null`.
3. **Unauthorized third-party user (`otro@gmail.com`, `email_verified: true`)**: no es el dueño autorizado del estudio.
4. **Email Spoofing (`IbrahimGomez13@gmail.com`, `email_verified: false`)**: token sin verificación de correo.
5. **Shadow / Ghost Field on Client create**: añadir `"isAdmin": true` o `"extraField": "x"` fuera de las 18 llaves permitidas.
6. **Shadow / Ghost Field on Session update**: añadir `"ghost": 123` fuera de las llaves permitidas.
7. **ID Poisoning on `/clientes/{id}`**: `clienteId` con 1500 caracteres o caracteres inválidos (`../admin`).
8. **Orphaned Session Create**: crear sesión cuyo `Cliente_ID` no existe en `/clientes`.
9. **Type Poisoning on `Consentimiento`**: enviar `"Consentimiento": "true"` (string en vez de booleano).
10. **Type Poisoning on `Edad`**: enviar `"Edad": "25"` (string en vez de número) o edad negativa.
11. **Oversized Payload Attack**: `Notas_sesión` > 4000 caracteres o `Notas` > 2000 caracteres.
12. **Immutable ID Tampering on Update**: intentar cambiar `ID_sesion` o `Cliente_ID` en un `update` de `/sesiones/{sesionId}`.
13. **Public `list` on `/citas_publicas` o `/sesiones`**: consulta de colección sin autenticación.
14. **Public read on `/sesion_codigos` o `/sesiones/{id}`**: intentar leer PII o códigos desde cliente no autenticado.
15. **Forged, Short-Notice (<48h), or Multi-Field Update**: intentar modificar `Estado`, `Monto_acordado` o `Codigo_cita` sin autenticación, actualizar `/sesiones/{id}` sin coincidencia de `Codigo_cita`, o reagendar a una fecha dentro de las próximas 48 horas.

## 3. Riesgo aceptado temporalmente (`correos_unicos`, `contadores`, `citas_publicas`)
- **Estado**: Riesgo aceptado temporalmente en el plan Starter Tier (Spark) sin acceso IAM para `firebase-admin` en servidor.
- **Mitigación activa**:
  - `list` bloqueado en `correos_unicos`, `contadores`, `sesiones`, `sesion_codigos` y `citas_publicas` para no autenticados.
  - Acceso en `citas_publicas` por clave compuesta `{ID_sesion}_{Codigo_cita}` (`[A-Z0-9]{6}`, >2.1 mil millones de combinaciones por sesión) sin PII.
  - Rate limiting en el cliente para verificaciones/envíos y consultas en `"Mi cita"`.
- **Acción futura obligatoria**: Si el proyecto se migra a un plan estándar con IAM en Google Cloud, mover el flujo público al servidor (`server.ts`) y restringir las colecciones en `firestore.rules` únicamente a `isStudioOwner()`.
