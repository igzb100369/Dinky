# Backup Local de Firestore a SQLite (`dinky-backup.db`)

Este script respalda de forma **incremental** las colecciones de Firestore de **DINKY Estudio de Tatuajes** (`clientes`, `sesiones`, `correos_unicos`, `contadores`, `perfil_estudio`, `clientes_recurrentes_publico`, `citas_publicas`, `sesion_codigos`, `errores`) en una base de datos SQLite local (`./dinky-backup.db`), guardando además un historial en la tabla `backup_logs` y en `./dinky-backup.log`.

---

## Requisitos previos

1. **Node.js 22 o superior** (usa el módulo nativo `node:sqlite` incluido en Node 22).
2. **Credenciales de Firebase Admin (Service Account)**:
   - Ve a **Firebase Console → Configuración del proyecto → Cuentas de servicio** (o Google Cloud Console → IAM y administración → Cuentas de servicio).
   - Genera/descarga una clave JSON con permiso de lectura de Firestore (`roles/datastore.viewer`).
   - **Nunca subas ese archivo JSON ni `dinky-backup.db` al repositorio** (ya están ignorados en `.gitignore`).

> **Nota importante sobre proyectos Google-hosted (Starter Tier):**
> Si tu proyecto de Firebase fue creado en modo Starter Tier sin cuenta de facturación ni IAM gestionable en Google Cloud, primero debes actualizar el proyecto ("Upgrade") en Google Cloud Console para poder generar llaves de Service Account o asignar `roles/datastore.viewer`.

---

## Ejecución manual

En Linux/macOS:

```bash
export FIREBASE_SERVICE_ACCOUNT_PATH="/ruta/segura/dinky-service-account.json"
npm run backup:sqlite
```

En Windows (PowerShell):

```powershell
$env:FIREBASE_SERVICE_ACCOUNT_PATH="C:\ruta\segura\dinky-service-account.json"
npm run backup:sqlite
```

### Opciones útiles

- **Respaldo completo** (reprocesa todos los documentos sin importar la fecha del último sync):
  ```bash
  node scripts/backup-firestore-sqlite.mjs --full
  ```
- **Consultar estadísticas e historial local** (sin conectarse a Firebase):
  ```bash
  node scripts/backup-firestore-sqlite.mjs --stats
  ```
- **Ruta personalizada de SQLite o llave**:
  ```bash
  node scripts/backup-firestore-sqlite.mjs --db=./respaldos/dinky.db --service-account=/ruta/clave.json
  ```

---

## Programar respaldo semanal automático

### Opción A — Linux / macOS (`cron`)

1. Abre tu crontab:
   ```bash
   crontab -e
   ```
2. Agrega una línea para ejecutar todos los **domingos a las 03:00 AM**:
   ```cron
   0 3 * * 0 FIREBASE_SERVICE_ACCOUNT_PATH=/ruta/segura/dinky-service-account.json /usr/bin/node /ruta/al/proyecto/scripts/backup-firestore-sqlite.mjs >> /ruta/al/proyecto/dinky-backup-cron.log 2>&1
   ```

### Opción B — Windows (Programador de tareas / `schtasks`)

Ejecuta en PowerShell (como administrador o usuario actual) para programar todos los **domingos a las 03:00 AM**:

```powershell
$action = New-ScheduledTaskAction -Execute "cmd.exe" -Argument '/c set FIREBASE_SERVICE_ACCOUNT_PATH=C:\ruta\segura\dinky-service-account.json && node C:\ruta\al\proyecto\scripts\backup-firestore-sqlite.mjs' -WorkingDirectory "C:\ruta\al\proyecto"
$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Sunday -At 3:00AM
Register-ScheduledTask -TaskName "DinkyBackupFirestoreSQLite" -Action $action -Trigger $trigger -Description "Backup semanal de Firestore a SQLite local"
```

---

## Cómo consultar o restaurar un backup

### 1. Inspeccionar registros desde SQLite

Puedes abrir `dinky-backup.db` con cualquier visor SQLite (por ejemplo **DB Browser for SQLite** o CLI `sqlite3`):

```sql
-- Ver últimos clientes respaldados
SELECT id_cliente, nombre, correo, telefono, fecha_registro FROM clientes ORDER BY fecha_registro DESC LIMIT 20;

-- Ver sesiones de un cliente
SELECT id_sesion, fecha_sesion, estado, arquetipo, monto_acordado FROM sesiones WHERE cliente_id = 'CLI-0001';

-- Ver log de respaldos ejecutados
SELECT fecha, coleccion, documentos_leidos, documentos_actualizados, documentos_omitidos, estado FROM backup_logs ORDER BY id DESC LIMIT 20;
```

### 2. Restaurar un documento puntual a Firestore desde `raw_json`

Cada fila en `clientes`, `sesiones` y `colecciones_auxiliares` conserva el JSON completo original en la columna `raw_json`. Para restaurar una colección o documento puntual usando Node + `firebase-admin`:

```js
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const config = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const serviceAccount = JSON.parse(fs.readFileSync(process.env.FIREBASE_SERVICE_ACCOUNT_PATH, 'utf8'));
const app = initializeApp({ credential: cert(serviceAccount), projectId: config.projectId });
const db = getFirestore(app, config.firestoreDatabaseId);

const sqlite = new DatabaseSync('./dinky-backup.db');
const row = sqlite.prepare('SELECT id, raw_json FROM sesiones WHERE id = ?').get('SES-0001');
if (row) {
  await db.collection('sesiones').doc(row.id).set(JSON.parse(row.raw_json), { merge: true });
  console.log('Sesión restaurada:', row.id);
}
sqlite.close();
```
