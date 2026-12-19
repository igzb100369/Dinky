#!/usr/bin/env node
/**
 * Script de respaldo incremental de Firestore a SQLite local (BK.1)
 * Uso:
 *   node scripts/backup-firestore-sqlite.mjs [--full] [--stats] [--db=./dinky-backup.db] [--service-account=./ruta.json]
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import {
  applicationDefault,
  cert,
  getApp,
  getApps,
  initializeApp,
} from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const DEFAULT_DB_PATH =
  process.env.BACKUP_SQLITE_PATH || path.join(ROOT_DIR, 'dinky-backup.db');
const DEFAULT_LOG_PATH =
  process.env.BACKUP_LOG_PATH || path.join(ROOT_DIR, 'dinky-backup.log');

const COLECCIONES_AUXILIARES = [
  'correos_unicos',
  'contadores',
  'perfil_estudio',
  'clientes_recurrentes_publico',
  'citas_publicas',
  'sesion_codigos',
  'errores',
];

function parseArgs(argv) {
  const opts = {
    full: false,
    stats: false,
    help: false,
    dbPath: DEFAULT_DB_PATH,
    serviceAccountPath:
      process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      '',
  };

  for (const arg of argv) {
    if (arg === '--full') opts.full = true;
    else if (arg === '--stats') opts.stats = true;
    else if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg.startsWith('--db=')) {
      opts.dbPath = path.resolve(arg.slice('--db='.length));
    } else if (arg.startsWith('--service-account=')) {
      opts.serviceAccountPath = path.resolve(
        arg.slice('--service-account='.length),
      );
    }
  }
  return opts;
}

function imprimirAyuda() {
  console.log(`
DINKY Studio · Backup de Firestore a SQLite local

Uso:
  node scripts/backup-firestore-sqlite.mjs [opciones]

Opciones:
  --full                     Fuerza respaldo completo ignorando el último punto incremental
  --stats                    Muestra estadísticas e historial del archivo SQLite local (sin conectar a Firebase)
  --db=<ruta>                Ruta del archivo SQLite (por defecto: ./dinky-backup.db)
  --service-account=<ruta>   Ruta al JSON de Service Account de Firebase
  --help, -h                 Muestra esta ayuda

Variables de entorno admitidas:
  FIREBASE_SERVICE_ACCOUNT_PATH   Ruta al archivo JSON de Service Account
  FIREBASE_SERVICE_ACCOUNT_JSON   Contenido JSON de Service Account (opcional)
  GOOGLE_APPLICATION_CREDENTIALS  Ruta estándar de Application Default Credentials
  BACKUP_SQLITE_PATH              Ruta destino del archivo SQLite
  BACKUP_LOG_PATH                 Ruta del archivo de log en texto plano
`);
}

function leerConfigFirebase() {
  const configPath = path.join(ROOT_DIR, 'firebase-applet-config.json');
  if (!fs.existsSync(configPath)) {
    throw new Error(
      `No se encontró firebase-applet-config.json en ${configPath}`,
    );
  }
  const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  if (!parsed.projectId || parsed.projectId === 'remixed-project-id') {
    throw new Error(
      'firebase-applet-config.json no tiene un projectId válido configurado.',
    );
  }
  return parsed;
}

function inicializarFirestoreAdmin(config, serviceAccountPath) {
  let credential;
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const jsonObj = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    credential = cert(jsonObj);
  } else if (serviceAccountPath) {
    const resolved = path.resolve(serviceAccountPath);
    if (!fs.existsSync(resolved)) {
      throw new Error(
        `No se encontró el archivo de Service Account en: ${resolved}`,
      );
    }
    const jsonObj = JSON.parse(fs.readFileSync(resolved, 'utf8'));
    credential = cert(jsonObj);
  } else {
    credential = applicationDefault();
  }

  const app = getApps().length
    ? getApp()
    : initializeApp({
        credential,
        projectId: config.projectId,
      });

  if (
    config.firestoreDatabaseId &&
    config.firestoreDatabaseId !== '(default)'
  ) {
    return getFirestore(app, config.firestoreDatabaseId);
  }
  return getFirestore(app);
}

function inicializarEsquemaSqlite(sqlite) {
  sqlite.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS clientes (
      id TEXT PRIMARY KEY,
      id_cliente TEXT,
      nombre TEXT,
      correo TEXT,
      telefono TEXT,
      nro_cedula TEXT,
      edad INTEGER,
      genero TEXT,
      canal_captacion TEXT,
      alergias TEXT,
      consentimiento INTEGER,
      tipo_cliente TEXT,
      fecha_registro TEXT,
      updated_at_ms INTEGER NOT NULL,
      backup_synced_at TEXT NOT NULL,
      raw_json TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_clientes_correo ON clientes(correo);

    CREATE TABLE IF NOT EXISTS sesiones (
      id TEXT PRIMARY KEY,
      id_sesion TEXT,
      cliente_id TEXT,
      correo_cliente TEXT,
      fecha_sesion TEXT,
      estado TEXT,
      arquetipo TEXT,
      estilo TEXT,
      tamano TEXT,
      zona TEXT,
      monto_acordado TEXT,
      tipo_monto TEXT,
      presupuesto_cliente TEXT,
      codigo_cita TEXT,
      updated_at_ms INTEGER NOT NULL,
      backup_synced_at TEXT NOT NULL,
      raw_json TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sesiones_cliente_id ON sesiones(cliente_id);
    CREATE INDEX IF NOT EXISTS idx_sesiones_fecha ON sesiones(fecha_sesion);

    CREATE TABLE IF NOT EXISTS colecciones_auxiliares (
      collection_name TEXT NOT NULL,
      doc_id TEXT NOT NULL,
      updated_at_ms INTEGER NOT NULL,
      backup_synced_at TEXT NOT NULL,
      raw_json TEXT NOT NULL,
      PRIMARY KEY (collection_name, doc_id)
    );

    CREATE TABLE IF NOT EXISTS backup_state (
      collection_name TEXT PRIMARY KEY,
      last_sync_ms INTEGER NOT NULL,
      last_sync_iso TEXT NOT NULL,
      total_docs INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS backup_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fecha TEXT NOT NULL,
      coleccion TEXT NOT NULL,
      documentos_leidos INTEGER NOT NULL,
      documentos_actualizados INTEGER NOT NULL,
      documentos_omitidos INTEGER NOT NULL,
      modo TEXT NOT NULL,
      estado TEXT NOT NULL,
      detalle TEXT
    );
  `);
}

function serializarValorFirestore(val) {
  if (val === null || val === undefined) return val;
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (Array.isArray(val)) {
    return val.map(serializarValorFirestore);
  }
  if (typeof val === 'object') {
    if (typeof val.toDate === 'function') {
      try {
        return val.toDate().toISOString();
      } catch {
        return String(val);
      }
    }
    const salida = {};
    for (const [k, v] of Object.entries(val)) {
      salida[k] = serializarValorFirestore(v);
    }
    return salida;
  }
  return val;
}

function obtenerUpdateTimeMs(docSnap, dataSerializada) {
  const firestoreUpdateMs =
    docSnap.updateTime && typeof docSnap.updateTime.toMillis === 'function'
      ? docSnap.updateTime.toMillis()
      : Date.now();

  const candidato =
    dataSerializada?.Fecha_actualizacion ||
    dataSerializada?.Actualizado_at ||
    dataSerializada?.Actualizado_cliente_at ||
    dataSerializada?.actualizadoEn;

  if (typeof candidato === 'string' && candidato) {
    const parsed = Date.parse(candidato);
    if (Number.isFinite(parsed) && parsed > firestoreUpdateMs) {
      return parsed;
    }
  }
  return firestoreUpdateMs;
}

function imprimirEstadisticas(sqlite, dbPath) {
  console.log(`\nEstadísticas del respaldo SQLite: ${dbPath}`);
  const conteos = {
    clientes: sqlite.prepare('SELECT COUNT(*) AS n FROM clientes').get().n,
    sesiones: sqlite.prepare('SELECT COUNT(*) AS n FROM sesiones').get().n,
    auxiliares: sqlite
      .prepare('SELECT COUNT(*) AS n FROM colecciones_auxiliares')
      .get().n,
  };
  console.log(
    `  Clientes: ${conteos.clientes} | Sesiones: ${conteos.sesiones} | Docs auxiliares: ${conteos.auxiliares}`,
  );

  const estados = sqlite
    .prepare(
      'SELECT collection_name, last_sync_iso, total_docs FROM backup_state ORDER BY collection_name',
    )
    .all();
  if (estados.length > 0) {
    console.log('\nÚltima sincronización por colección:');
    for (const e of estados) {
      console.log(
        `  - ${e.collection_name}: ${e.total_docs} docs (último sync: ${e.last_sync_iso})`,
      );
    }
  }

  const logs = sqlite
    .prepare(
      'SELECT fecha, coleccion, documentos_leidos, documentos_actualizados, documentos_omitidos, modo, estado FROM backup_logs ORDER BY id DESC LIMIT 12',
    )
    .all();
  if (logs.length > 0) {
    console.log('\nÚltimos registros de backup_logs:');
    for (const l of logs) {
      console.log(
        `  [${l.fecha}] ${l.coleccion} (${l.modo}/${l.estado}) -> leídos: ${l.documentos_leidos}, actualizados: ${l.documentos_actualizados}, omitidos: ${l.documentos_omitidos}`,
      );
    }
  } else {
    console.log('\nAún no hay registros en backup_logs.');
  }
}

function registrarLogArchivo(lineas) {
  try {
    fs.appendFileSync(DEFAULT_LOG_PATH, `${lineas.join('\n')}\n`, 'utf8');
  } catch {
    // El log en SQLite sigue siendo la fuente principal
  }
}

async function respaldarColeccion({
  db,
  sqlite,
  coleccion,
  full,
  upsertRow,
  existsRow,
}) {
  const ahoraIso = new Date().toISOString();
  const state = sqlite
    .prepare('SELECT last_sync_ms FROM backup_state WHERE collection_name = ?')
    .get(coleccion);
  const lastSyncMs = !full && state ? Number(state.last_sync_ms) : 0;

  const snap = await db.collection(coleccion).get();
  let actualizados = 0;
  let omitidos = 0;
  let maxUpdateMs = lastSyncMs;

  sqlite.exec('BEGIN');
  try {
    for (const docSnap of snap.docs) {
      const dataSerializada = serializarValorFirestore(docSnap.data());
      const docUpdateMs = obtenerUpdateTimeMs(docSnap, dataSerializada);
      if (docUpdateMs > maxUpdateMs) {
        maxUpdateMs = docUpdateMs;
      }

      if (!full && lastSyncMs > 0 && docUpdateMs <= lastSyncMs) {
        const yaExiste = existsRow(docSnap.id);
        if (yaExiste) {
          omitidos += 1;
          continue;
        }
      }

      upsertRow(
        docSnap.id,
        dataSerializada,
        docUpdateMs,
        ahoraIso,
        JSON.stringify(dataSerializada),
      );
      actualizados += 1;
    }

    sqlite
      .prepare(
        `INSERT INTO backup_state (collection_name, last_sync_ms, last_sync_iso, total_docs)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(collection_name) DO UPDATE SET
           last_sync_ms = excluded.last_sync_ms,
           last_sync_iso = excluded.last_sync_iso,
           total_docs = excluded.total_docs`,
      )
      .run(coleccion, maxUpdateMs || Date.now(), ahoraIso, snap.size);

    sqlite
      .prepare(
        `INSERT INTO backup_logs (fecha, coleccion, documentos_leidos, documentos_actualizados, documentos_omitidos, modo, estado, detalle)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        ahoraIso,
        coleccion,
        snap.size,
        actualizados,
        omitidos,
        full ? 'completo' : 'incremental',
        'ok',
        `Sincronización ${full ? 'completa' : 'incremental'} finalizada.`,
      );

    sqlite.exec('COMMIT');
  } catch (err) {
    sqlite.exec('ROLLBACK');
    sqlite
      .prepare(
        `INSERT INTO backup_logs (fecha, coleccion, documentos_leidos, documentos_actualizados, documentos_omitidos, modo, estado, detalle)
         VALUES (?, ?, 0, 0, 0, ?, 'error', ?)`,
      )
      .run(
        ahoraIso,
        coleccion,
        full ? 'completo' : 'incremental',
        err instanceof Error ? err.message : String(err),
      );
    throw err;
  }

  return {
    coleccion,
    leidos: snap.size,
    actualizados,
    omitidos,
    ahoraIso,
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    imprimirAyuda();
    return;
  }

  fs.mkdirSync(path.dirname(opts.dbPath), { recursive: true });
  const sqlite = new DatabaseSync(opts.dbPath);
  try {
    inicializarEsquemaSqlite(sqlite);

    if (opts.stats) {
      imprimirEstadisticas(sqlite, opts.dbPath);
      return;
    }

    const config = leerConfigFirebase();
    const db = inicializarFirestoreAdmin(config, opts.serviceAccountPath);

    const existsClienteStmt = sqlite.prepare(
      'SELECT 1 AS ok FROM clientes WHERE id = ?',
    );
    const upsertClienteStmt = sqlite.prepare(`
      INSERT INTO clientes (
        id, id_cliente, nombre, correo, telefono, nro_cedula, edad, genero,
        canal_captacion, alergias, consentimiento, tipo_cliente, fecha_registro,
        updated_at_ms, backup_synced_at, raw_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        id_cliente = excluded.id_cliente,
        nombre = excluded.nombre,
        correo = excluded.correo,
        telefono = excluded.telefono,
        nro_cedula = excluded.nro_cedula,
        edad = excluded.edad,
        genero = excluded.genero,
        canal_captacion = excluded.canal_captacion,
        alergias = excluded.alergias,
        consentimiento = excluded.consentimiento,
        tipo_cliente = excluded.tipo_cliente,
        fecha_registro = excluded.fecha_registro,
        updated_at_ms = excluded.updated_at_ms,
        backup_synced_at = excluded.backup_synced_at,
        raw_json = excluded.raw_json
    `);

    const existsSesionStmt = sqlite.prepare(
      'SELECT 1 AS ok FROM sesiones WHERE id = ?',
    );
    const upsertSesionStmt = sqlite.prepare(`
      INSERT INTO sesiones (
        id, id_sesion, cliente_id, correo_cliente, fecha_sesion, estado,
        arquetipo, estilo, tamano, zona, monto_acordado, tipo_monto,
        presupuesto_cliente, codigo_cita, updated_at_ms, backup_synced_at, raw_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        id_sesion = excluded.id_sesion,
        cliente_id = excluded.cliente_id,
        correo_cliente = excluded.correo_cliente,
        fecha_sesion = excluded.fecha_sesion,
        estado = excluded.estado,
        arquetipo = excluded.arquetipo,
        estilo = excluded.estilo,
        tamano = excluded.tamano,
        zona = excluded.zona,
        monto_acordado = excluded.monto_acordado,
        tipo_monto = excluded.tipo_monto,
        presupuesto_cliente = excluded.presupuesto_cliente,
        codigo_cita = excluded.codigo_cita,
        updated_at_ms = excluded.updated_at_ms,
        backup_synced_at = excluded.backup_synced_at,
        raw_json = excluded.raw_json
    `);

    const existsAuxStmt = sqlite.prepare(
      'SELECT 1 AS ok FROM colecciones_auxiliares WHERE collection_name = ? AND doc_id = ?',
    );
    const upsertAuxStmt = sqlite.prepare(`
      INSERT INTO colecciones_auxiliares (
        collection_name, doc_id, updated_at_ms, backup_synced_at, raw_json
      ) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(collection_name, doc_id) DO UPDATE SET
        updated_at_ms = excluded.updated_at_ms,
        backup_synced_at = excluded.backup_synced_at,
        raw_json = excluded.raw_json
    `);

    const resumenes = [];

    resumenes.push(
      await respaldarColeccion({
        db,
        sqlite,
        coleccion: 'clientes',
        full: opts.full,
        existsRow: (id) => Boolean(existsClienteStmt.get(id)),
        upsertRow: (id, data, updatedMs, syncedAt, rawJson) => {
          upsertClienteStmt.run(
            id,
            String(data.ID_cliente ?? id),
            String(data.Nombre ?? ''),
            String(data.Correo ?? ''),
            String(data['Teléfono'] ?? ''),
            String(data.Nro_cedula ?? ''),
            typeof data.Edad === 'number' ? data.Edad : null,
            String(data['Género'] ?? ''),
            String(data.Canal_captacion ?? ''),
            String(data.Alergias ?? ''),
            data.Consentimiento ? 1 : 0,
            String(data.Tipo_cliente ?? ''),
            String(data.Fecha_registro ?? ''),
            updatedMs,
            syncedAt,
            rawJson,
          );
        },
      }),
    );

    resumenes.push(
      await respaldarColeccion({
        db,
        sqlite,
        coleccion: 'sesiones',
        full: opts.full,
        existsRow: (id) => Boolean(existsSesionStmt.get(id)),
        upsertRow: (id, data, updatedMs, syncedAt, rawJson) => {
          upsertSesionStmt.run(
            id,
            String(data.ID_sesion ?? id),
            String(data.Cliente_ID ?? ''),
            String(data.Correo_cliente ?? ''),
            String(data['Fecha_sesión'] ?? ''),
            String(data.Estado ?? ''),
            String(data.Arquetipo ?? ''),
            String(data.Estilo ?? ''),
            String(data['Tamaño'] ?? ''),
            String(data.Zona ?? ''),
            String(data.Monto_acordado ?? ''),
            String(data.Tipo_monto ?? ''),
            String(data.Presupuesto_cliente ?? ''),
            String(data.Codigo_cita ?? ''),
            updatedMs,
            syncedAt,
            rawJson,
          );
        },
      }),
    );

    for (const colAux of COLECCIONES_AUXILIARES) {
      resumenes.push(
        await respaldarColeccion({
          db,
          sqlite,
          coleccion: colAux,
          full: opts.full,
          existsRow: (id) => Boolean(existsAuxStmt.get(colAux, id)),
          upsertRow: (id, _data, updatedMs, syncedAt, rawJson) => {
            upsertAuxStmt.run(colAux, id, updatedMs, syncedAt, rawJson);
          },
        }),
      );
    }

    const logLines = resumenes.map(
      (r) =>
        `[${r.ahoraIso}] ${r.coleccion}: ${r.leidos} docs leídos (${r.actualizados} guardados/actualizados, ${r.omitidos} sin cambios)`,
    );
    registrarLogArchivo(logLines);

    console.log(`\nRespaldo completado en ${opts.dbPath}:`);
    for (const line of logLines) {
      console.log(`  ${line}`);
    }
  } finally {
    sqlite.close();
  }
}

main().catch((err) => {
  const msg = err instanceof Error ? err.message : String(err);
  console.error('\nError al ejecutar el backup de Firestore -> SQLite:');
  console.error(`  ${msg}`);
  if (
    msg.includes('Could not load the default credentials') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('Service Account')
  ) {
    console.error(`
Verifica tus credenciales de Service Account (consulta scripts/BACKUP_SQLITE.md):
  1. Descarga una clave JSON de Service Account con rol roles/datastore.viewer (proyecto propio con facturación/IAM habilitado).
  2. Exporta FIREBASE_SERVICE_ACCOUNT_PATH=/ruta/a/tu-clave.json (o pasa --service-account=/ruta/a/tu-clave.json).
`);
  }
  process.exitCode = 1;
});
