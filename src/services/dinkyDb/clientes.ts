import { BRAND_CONFIG } from '../../config/marca';
import { formatNumero } from '../../utils/formatoRegional';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  type DocumentReference,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  calcularConsistenciaValidacion,
  calcularDiagnosticoPiezas,
  type DiagnosticoCalculado,
  normalizarCorreo,
} from '../../engine/archetypeEngine';
import {
  type CatalogoServiciosEstudio,
  CATEGORIAS_SERVICIO_DEFAULT,
  type CategoriaServicioConfig,
  clonarCatalogoServiciosDefault,
  type CondicionesGeneralesServicios,
  construirCategoriaServicioDocId,
  normalizarCategoriaId,
  normalizarFechaVencimientoAIso,
  normalizarSlugServicio,
  type ServicioEstudioItem,
} from '../../data/serviciosEstudio';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  registrarErrorSilencioso,
} from '../../firebase';
import {
  type AccesoAutorizado,
  ARQUETIPOS_PORTAFOLIO_OPCIONES,
  type Artista,
  type BackupExportResult,
  type BloqueoAgenda,
  BLUEPRINT_LIMITS,
  CANAL_CAPTACION_REFERIDO,
  type CapturaInvitado,
  type CategoriaItemInventario,
  CATEGORIAS_ITEM_INVENTARIO,
  CitaPublica,
  Cliente,
  ErrorLogEntry,
  type EstadoArtista,
  type EstadoCapturaInvitado,
  type EstadoLaboralArtista,
  type EstadoTurnoTrabajo,
  ESTADOS_ARTISTA,
  ESTADOS_BOCETO_OPCIONES,
  ESTADOS_LABORALES_ARTISTA,
  type HorarioArtista,
  type TurnoTrabajo,
  ALQUILER_ESPACIO_OPCIONES,
  type AlquilerEspacioTipo,
  ESTADOS_RECORDATORIO_48H,
  ESTADOS_SESION,
  HistorialEstadoItem,
  type InventarioItem,
  MARCA_MIGRACION_PENDIENTE,
  MarcaCalidadRitual,
  type MaterialUsadoItem,
  type ModeloNegocio,
  MODELOS_NEGOCIO,
  type ModoSistema,
  MODOS_SISTEMA,
  type MonedaBaseParametros,
  MONEDAS_BASE_PARAMETROS,
  MONEDAS_SESION_OPCIONES,
  type MovimientoInventario,
  OrigenesRitual,
  PARAMETROS_ESTUDIO_INICIAL,
  type ParametrosEstudio,
  PERFIL_ESTUDIO_INICIAL,
  PerfilEstudio,
  type PerfilInvitacion,
  PiezaSesion,
  type ProveedorInventario,
  type RecetaInventario,
  ResultadoMigracionSesion,
  type RolArtista,
  ROLES_ARTISTA,
  Sesion,
  SesionLogEntry,
  STUDIO_OWNER_EMAIL,
  type TipoBloqueoAgenda,
  type TipoItemInventario,
  type TipoMaquina,
  type TipoMovimientoInventario,
  TIPOS_BLOQUEO_AGENDA,
  TIPOS_ITEM_INVENTARIO,
  TIPOS_MAQUINA,
  TIPOS_MOVIMIENTO_INVENTARIO,
  type UnidadInventario,
  UNIDADES_INVENTARIO,
} from '../../types/dinky';
import {
  CATALOGO_ESTANDAR_ITEMS,
  PLANTILLAS_RECETAS_ESTILO,
} from '../../data/catalogoEstandar';
import {
  analizarPresupuestoCliente,
  extraerYLimpiarPresupuestoDeNotas,
  formatearLineaAnalisisPresupuesto,
} from '../../utils/presupuestoAnalisis';
import {
  extraerYLimpiarPagoDeNotas,
  normalizarTipoMonto,
} from '../../components/MontoAcordadoField';
import {
  actualizarVerbalizacionEnNotas,
  calcularCalidadResultadoRitual,
  calcularSintesisPublica,
  tieneOrigenesRegistrados,
  VERBALIZACION_VACIA,
} from '../../utils/verbalizacion';
import {
  contarRitualesPorClienteId,
  sesionTieneRitualCompletado,
} from '../../utils/panelOperativo';
import { CODIGO_PAIS_POR_DEFECTO } from '../../utils/telefono';
import {
  esCodigoInvitacionValido,
  normalizarCodigoInvitacion,
} from '../../utils/invitacionUrl';

import {
  CLIENTES_COL,
  SESIONES_COL,
  CORREOS_COL,
  CITAS_PUBLICAS_COL,
  SESION_CODIGOS_COL,
  CLIENTES_RECURRENTES_PUBLICOS_COL,
  LIMITES_PUBLICOS_COL,
  ERRORES_COL,
  recortar,
  normalizarCedulaComparacion,
  normalizarTelefonoClave,
  calcularHashClienteRecurrente,
  evaluarLimitePublicoPorCorreo,
  construirResumenClienteRecurrenteData,
  construirClienteRecurrentePublicoDoc,
  crearEntradaHistorialEstado,
  obtenerUsuarioHistorialCreacion,
  generarCodigoCita,
  construirCitaLookupKey,
  esErrorPermisosFirestore,
  construirCitaPublicaDoc,
  reservarSecuencia,
  resolverIdSecuenciaLibre,
  detectarColisionDocExistente,
  sanitizarCliente,
  construirSesionConDiagnostico,
  esStudioOwnerActual,
  assertStudioOwnerAuth,
  incrementarVecesRitualSeguro,
  MAX_OPS_WRITE_BATCH,
  recolectarRefsRelacionadasSesiones,
  RATE_LIMIT_ERROR_MSG,
  RATE_LIMIT_VERIFICACIONES_KEY,
  RATE_LIMIT_ENVIOS_KEY,
  RATE_LIMIT_CONSULTAS_CITA_KEY,
  MAX_VERIFICACIONES_POR_MINUTO,
  VENTANA_VERIFICACION_MS,
  MAX_ENVIOS_POR_HORA,
  VENTANA_ENVIO_MS,
  MAX_CONSULTAS_CITA_POR_MINUTO,
  leerTimestampsVentana,
  guardarTimestampsVentana,
  sanitizarFiltroDemografico,
} from './_core';

export function subscribeClientes(
  onData: (clientes: Cliente[]) => void,
  onError?: (error: Error) => void,
  artistaUidFiltro?: string | null,
): () => void {
  const uid = (artistaUidFiltro ?? '').trim();
  const q = uid
    ? query(
        collection(db, CLIENTES_COL),
        where('Artistas_autorizados', 'array-contains', uid),
        limit(200),
      )
    : query(
        collection(db, CLIENTES_COL),
        orderBy('Fecha_registro', 'desc'),
        limit(200),
      );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as Cliente);
      if (uid) {
        items.sort((a, b) =>
          (b.Fecha_registro || '').localeCompare(a.Fecha_registro || ''),
        );
      }
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, CLIENTES_COL);
      } catch (wrapped) {
        onError?.(wrapped as Error);
      }
    },
  );
}

export async function obtenerDatosParaEstadisticas(): Promise<{
  clientes: Cliente[];
  sesiones: Sesion[];
}> {
  try {
    const [clientesSnap, sesionesSnap] = await Promise.all([
      getDocs(collection(db, CLIENTES_COL)),
      getDocs(collection(db, SESIONES_COL)),
    ]);
    return {
      clientes: clientesSnap.docs.map((d) => d.data() as Cliente),
      sesiones: sesionesSnap.docs.map((d) => d.data() as Sesion),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `${CLIENTES_COL},${SESIONES_COL}`);
  }
}

export async function obtenerDatosParaPanelOperativo(opciones?: {
  artistaUidFiltro?: string | null;
  esDueno?: boolean;
}): Promise<{
  clientes: Cliente[];
  sesiones: Sesion[];
  erroresCount: number;
  erroresAproximado: boolean;
}> {
  if (!auth.currentUser?.emailVerified) {
    throw new Error('Acceso restringido al tatuador autenticado.');
  }
  const uid = (opciones?.artistaUidFiltro ?? '').trim();
  const incluirErrores = !uid && opciones?.esDueno !== false;
  try {
    const clientesQuery = uid
      ? query(
          collection(db, CLIENTES_COL),
          where('Artistas_autorizados', 'array-contains', uid),
          limit(500),
        )
      : query(collection(db, CLIENTES_COL), limit(1000));
    const sesionesQuery = uid
      ? query(
          collection(db, SESIONES_COL),
          where('Artista_ID', '==', uid),
          limit(1000),
        )
      : query(collection(db, SESIONES_COL), limit(2000));

    const [clientesSnap, sesionesSnap, erroresRes] = await Promise.all([
      getDocs(clientesQuery),
      getDocs(sesionesQuery),
      incluirErrores
        ? getCountFromServer(collection(db, ERRORES_COL))
            .then((snap) => ({
              count: snap.data().count,
              aproximado: false,
            }))
            .catch(async () => {
              const fallback = await getDocs(
                query(collection(db, ERRORES_COL), limit(100)),
              );
              return {
                count: fallback.size,
                aproximado: fallback.size >= 100,
              };
            })
        : Promise.resolve({ count: 0, aproximado: false }),
    ]);

    return {
      clientes: clientesSnap.docs.map((d) => d.data() as Cliente),
      sesiones: sesionesSnap.docs.map((d) => d.data() as Sesion),
      erroresCount: erroresRes.count,
      erroresAproximado: erroresRes.aproximado,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.LIST,
      `${CLIENTES_COL},${SESIONES_COL}${incluirErrores ? `,${ERRORES_COL}` : ''}`,
    );
  }
}

export async function sincronizarVecesRitualClientes(
  clientes: Cliente[],
  sesiones: Sesion[],
  yaIntentados?: Map<string, number>,
): Promise<number> {
  if (!auth.currentUser?.emailVerified || clientes.length === 0) return 0;

  const conteosSesiones = contarRitualesPorClienteId(clientes, sesiones);
  const pendientes: Array<{ clienteId: string; valor: number }> = [];

  for (const c of clientes) {
    if (!c.ID_cliente || !BLUEPRINT_LIMITS.ID_PATTERN.test(c.ID_cliente)) continue;
    const enSesiones = conteosSesiones.get(c.ID_cliente) ?? 0;
    const tieneCampo =
      typeof c.Veces_ritual === 'number' &&
      Number.isFinite(c.Veces_ritual) &&
      c.Veces_ritual >= 0;
    const actual = tieneCampo ? Math.floor(c.Veces_ritual!) : 0;
    const objetivo = Math.min(10000, Math.max(actual, enSesiones));

    if (tieneCampo && objetivo === actual) continue;
    if (yaIntentados?.get(c.ID_cliente) === objetivo) continue;

    yaIntentados?.set(c.ID_cliente, objetivo);
    pendientes.push({ clienteId: c.ID_cliente, valor: objetivo });
  }

  if (pendientes.length === 0) return 0;

  let actualizados = 0;
  for (let i = 0; i < pendientes.length; i += 80) {
    const lote = pendientes.slice(i, i + 80);
    const batch = writeBatch(db);
    for (const item of lote) {
      batch.update(doc(db, CLIENTES_COL, item.clienteId), {
        Veces_ritual: item.valor,
      });
    }
    try {
      await batch.commit();
      actualizados += lote.length;
    } catch {
      // Si un documento heredado no pasa validación o falla red, no bloquea el panel ni reintenta en bucle.
    }
  }
  return actualizados;
}

export async function sincronizarProyeccionRecurrentePorClienteId(
  clienteId: string,
  clienteOpcional?: Cliente,
  sesionesOpcionales?: Sesion[],
): Promise<void> {
  if (!esStudioOwnerActual() || !clienteId) return;
  if (!BLUEPRINT_LIMITS.ID_PATTERN.test(clienteId)) return;

  let clienteDoc = clienteOpcional;
  if (!clienteDoc) {
    const cliSnap = await getDoc(doc(db, CLIENTES_COL, clienteId)).catch(() => null);
    if (!cliSnap?.exists()) return;
    clienteDoc = { ...(cliSnap.data() as Cliente), ID_cliente: cliSnap.id };
  }

  let sesionesCliente = sesionesOpcionales;
  if (!sesionesCliente) {
    const sesSnap = await getDocs(
      query(collection(db, SESIONES_COL), where('Cliente_ID', '==', clienteId), limit(50)),
    ).catch(() => null);
    sesionesCliente = sesSnap
      ? sesSnap.docs.map((d) => ({ ...(d.data() as Sesion), ID_sesion: d.id }))
      : [];
  }

  const lookupHash = await calcularHashClienteRecurrente(
    clienteDoc.Correo,
    clienteDoc.Nro_cedula,
    clienteDoc.Teléfono,
  );

  const existentesSnap = await getDocs(
    query(
      collection(db, CLIENTES_RECURRENTES_PUBLICOS_COL),
      where('Cliente_ID', '==', clienteId),
    ),
  ).catch(() => null);

  const batch = writeBatch(db);
  let operaciones = 0;

  if (existentesSnap) {
    for (const d of existentesSnap.docs) {
      if (d.id !== lookupHash) {
        batch.delete(d.ref);
        operaciones += 1;
      }
    }
  }

  if (lookupHash) {
    batch.set(
      doc(db, CLIENTES_RECURRENTES_PUBLICOS_COL, lookupHash),
      construirClienteRecurrentePublicoDoc(clienteDoc, sesionesCliente),
    );
    operaciones += 1;
  }

  if (operaciones > 0) {
    await batch.commit();
  }
}

export async function asegurarProyeccionesRecurrentesPublicas(
  clientes: Cliente[],
  sesiones: Sesion[],
): Promise<number> {
  if (!esStudioOwnerActual() || clientes.length === 0) return 0;

  const sesionesPorCliente = new Map<string, Sesion[]>();
  for (const s of sesiones) {
    if (!s.Cliente_ID) continue;
    const lista = sesionesPorCliente.get(s.Cliente_ID) ?? [];
    lista.push(s);
    sesionesPorCliente.set(s.Cliente_ID, lista);
  }

  const existentesSnap = await getDocs(
    collection(db, CLIENTES_RECURRENTES_PUBLICOS_COL),
  ).catch(() => null);

  const existentesPorHash = new Map<string, Record<string, unknown>>();
  const hashesPorClienteId = new Map<string, string[]>();
  if (existentesSnap) {
    for (const d of existentesSnap.docs) {
      const data = d.data() as Record<string, unknown>;
      existentesPorHash.set(d.id, data);
      const cid = typeof data.Cliente_ID === 'string' ? data.Cliente_ID : '';
      if (cid) {
        const arr = hashesPorClienteId.get(cid) ?? [];
        arr.push(d.id);
        hashesPorClienteId.set(cid, arr);
      }
    }
  }

  const ops: Array<
    | { tipo: 'set'; hash: string; payload: ReturnType<typeof construirClienteRecurrentePublicoDoc> }
    | { tipo: 'delete'; hash: string }
  > = [];

  for (const cliente of clientes) {
    if (!cliente.ID_cliente || !BLUEPRINT_LIMITS.ID_PATTERN.test(cliente.ID_cliente)) {
      continue;
    }
    const lookupHash = await calcularHashClienteRecurrente(
      cliente.Correo,
      cliente.Nro_cedula,
      cliente.Teléfono,
    );

    const hashesPrevios = hashesPorClienteId.get(cliente.ID_cliente) ?? [];
    for (const h of hashesPrevios) {
      if (h !== lookupHash) {
        ops.push({ tipo: 'delete', hash: h });
      }
    }

    if (!lookupHash) continue;

    const sesionesCli = sesionesPorCliente.get(cliente.ID_cliente) ?? [];
    const esperado = construirResumenClienteRecurrenteData(cliente, sesionesCli);
    const actual = existentesPorHash.get(lookupHash);

    const igual =
      actual &&
      actual.Cliente_ID === esperado.Cliente_ID &&
      actual.Nombre === esperado.Nombre &&
      actual.Correo === esperado.Correo &&
      actual.Ultimo_arquetipo === esperado.Ultimo_arquetipo &&
      actual.Fecha_ultima_sesion === esperado.Fecha_ultima_sesion &&
      JSON.stringify(actual.Citas_pendientes ?? []) ===
        JSON.stringify(esperado.Citas_pendientes);

    if (!igual) {
      ops.push({
        tipo: 'set',
        hash: lookupHash,
        payload: {
          ...esperado,
          Actualizado_at: serverTimestamp(),
        },
      });
    }
  }

  if (ops.length === 0) return 0;

  for (let i = 0; i < ops.length; i += 350) {
    const lote = ops.slice(i, i + 350);
    const batch = writeBatch(db);
    for (const op of lote) {
      const ref = doc(db, CLIENTES_RECURRENTES_PUBLICOS_COL, op.hash);
      if (op.tipo === 'delete') {
        batch.delete(ref);
      } else {
        batch.set(ref, op.payload);
      }
    }
    await batch.commit();
  }

  return ops.length;
}

export async function eliminarClienteYSesiones(cliente: Cliente): Promise<{
  sesionesEliminadas: number;
  sesionIds: string[];
}> {
  assertStudioOwnerAuth();

  if (!cliente.ID_cliente || !BLUEPRINT_LIMITS.ID_PATTERN.test(cliente.ID_cliente)) {
    throw new Error('ID de cliente inválido.');
  }

  const correoNorm = normalizarCorreo(cliente.Correo || '');
  const path = `${CLIENTES_COL}/${cliente.ID_cliente}`;

  try {
    const [porIdSnap, porCorreoSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, SESIONES_COL),
          where('Cliente_ID', '==', cliente.ID_cliente),
        ),
      ),
      correoNorm
        ? getDocs(
            query(
              collection(db, SESIONES_COL),
              where('Correo_cliente', '==', correoNorm),
            ),
          )
        : Promise.resolve(null),
    ]);

    const mapaSesiones = new Map<string, Sesion>();
    for (const d of porIdSnap.docs) {
      const ses = d.data() as Sesion;
      mapaSesiones.set(ses.ID_sesion || d.id, {
        ...ses,
        ID_sesion: ses.ID_sesion || d.id,
      });
    }
    if (porCorreoSnap) {
      for (const d of porCorreoSnap.docs) {
        const ses = d.data() as Sesion;
        mapaSesiones.set(ses.ID_sesion || d.id, {
          ...ses,
          ID_sesion: ses.ID_sesion || d.id,
        });
      }
    }

    const sesionesCliente = Array.from(mapaSesiones.values());
    const refs = await recolectarRefsRelacionadasSesiones(sesionesCliente, true);
    refs.push(doc(db, CLIENTES_COL, cliente.ID_cliente));

    if (correoNorm) {
      const correoRef = doc(db, CORREOS_COL, correoNorm);
      const correoSnap = await getDoc(correoRef);
      if (correoSnap.exists()) {
        const ownerId = (correoSnap.data() as { clienteId?: string }).clienteId;
        if (!ownerId || ownerId === cliente.ID_cliente) {
          refs.push(correoRef);
        }
      }
    }

    const proyeccionesSnap = await getDocs(
      query(
        collection(db, CLIENTES_RECURRENTES_PUBLICOS_COL),
        where('Cliente_ID', '==', cliente.ID_cliente),
      ),
    );
    for (const d of proyeccionesSnap.docs) {
      refs.push(d.ref);
    }

    const refsUnicasMapa = new Map<string, DocumentReference>();
    for (const ref of refs) {
      refsUnicasMapa.set(ref.path, ref);
    }
    const refsUnicas = Array.from(refsUnicasMapa.values());
    if (refsUnicas.length > MAX_OPS_WRITE_BATCH) {
      throw new Error(
        `El borrado requiere ${refsUnicas.length} operaciones y supera el límite atómico de ${MAX_OPS_WRITE_BATCH} de Firestore.`,
      );
    }

    const batch = writeBatch(db);
    for (const ref of refsUnicas) {
      batch.delete(ref);
    }
    await batch.commit();

    return {
      sesionesEliminadas: sesionesCliente.length,
      sesionIds: sesionesCliente.map((s) => s.ID_sesion),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function crearCliente(
  datos: Omit<Cliente, 'ID_cliente' | 'Fecha_registro' | 'Timestamp_consentimiento'> & {
    ID_cliente?: string;
    Fecha_registro?: string;
    Timestamp_consentimiento?: string;
  },
): Promise<Cliente> {
  const correoNorm = normalizarCorreo(datos.Correo);
  if (!correoNorm) {
    throw new Error('El correo electrónico es obligatorio.');
  }

  // Verificar duplicado antes de reservar secuencia
  const idxRef = doc(db, CORREOS_COL, correoNorm);
  try {
    const idxSnap = await getDoc(idxRef);
    if (idxSnap.exists()) {
      throw new Error('Ya existe un cliente registrado con ese correo electrónico.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Ya existe')) {
      throw err;
    }
    // Si no existía o falla lectura, el writeBatch validará en reglas
  }

  const ahora = new Date().toISOString();
  let id =
    datos.ID_cliente && BLUEPRINT_LIMITS.ID_PATTERN.test(datos.ID_cliente)
      ? datos.ID_cliente
      : (await reservarSecuencia({ cliente: true })).clienteId!;

  if (!datos.ID_cliente) {
    id = await resolverIdSecuenciaLibre(CLIENTES_COL, 'cliente', id);
  }

  const artistaCreadorUid =
    auth.currentUser?.emailVerified &&
    !esStudioOwnerActual() &&
    !datos.Artistas_autorizados
      ? auth.currentUser.uid
      : null;

  const cliente = sanitizarCliente({
    ...datos,
    ID_cliente: id,
    Correo: correoNorm,
    Timestamp_consentimiento: datos.Consentimiento
      ? datos.Timestamp_consentimiento || ahora
      : '',
    Fecha_registro: datos.Fecha_registro || ahora,
    Veces_ritual: datos.Veces_ritual ?? 0,
    ...(artistaCreadorUid ? { Artistas_autorizados: [artistaCreadorUid] } : {}),
  });

  const path = `${CLIENTES_COL}/${cliente.ID_cliente}`;
  const lookupHash = esStudioOwnerActual()
    ? await calcularHashClienteRecurrente(
        cliente.Correo,
        cliente.Nro_cedula,
        cliente.Teléfono,
      )
    : null;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, CORREOS_COL, cliente.Correo), {
      clienteId: cliente.ID_cliente,
    });
    batch.set(doc(db, CLIENTES_COL, cliente.ID_cliente), cliente);
    if (lookupHash) {
      batch.set(
        doc(db, CLIENTES_RECURRENTES_PUBLICOS_COL, lookupHash),
        construirClienteRecurrentePublicoDoc(cliente, []),
      );
    }
    await batch.commit();
    return cliente;
  } catch (error) {
    const existingIdx = await getDoc(idxRef).catch(() => null);
    if (existingIdx?.exists()) {
      throw new Error('Ya existe un cliente registrado con ese correo electrónico.');
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function actualizarCliente(
  cliente: Cliente,
  correoAnterior?: string,
): Promise<Cliente> {
  const limpio = sanitizarCliente(cliente);
  const path = `${CLIENTES_COL}/${limpio.ID_cliente}`;
  const anteriorNorm = correoAnterior ? normalizarCorreo(correoAnterior) : limpio.Correo;

  if (anteriorNorm !== limpio.Correo) {
    const nuevoIdx = await getDoc(doc(db, CORREOS_COL, limpio.Correo));
    if (nuevoIdx.exists() && nuevoIdx.data()?.clienteId !== limpio.ID_cliente) {
      throw new Error('Ya existe otro cliente con ese correo electrónico.');
    }
  }

  try {
    await updateDoc(doc(db, CLIENTES_COL, limpio.ID_cliente), {
      Nombre: limpio.Nombre,
      Correo: limpio.Correo,
      Teléfono: limpio.Teléfono,
      Nro_cedula: limpio.Nro_cedula,
      Edad: limpio.Edad,
      Género: limpio.Género,
      Canal_captacion: limpio.Canal_captacion,
      Alergias: limpio.Alergias,
      Consentimiento: limpio.Consentimiento,
      Timestamp_consentimiento: limpio.Timestamp_consentimiento,
      Tipo_cliente: limpio.Tipo_cliente,
      Notas: limpio.Notas,
      Estilo_deseado: limpio.Estilo_deseado,
      Color_deseado: limpio.Color_deseado,
      Nivel_detalle_deseado: limpio.Nivel_detalle_deseado,
      Imagen_referencia_url: limpio.Imagen_referencia_url,
      ...(limpio.Foto_cedula_frontal !== undefined
        ? { Foto_cedula_frontal: limpio.Foto_cedula_frontal }
        : {}),
      ...(limpio.Foto_cedula_trasera !== undefined
        ? { Foto_cedula_trasera: limpio.Foto_cedula_trasera }
        : {}),
      ...(limpio.Ya_tatuado !== undefined
        ? { Ya_tatuado: limpio.Ya_tatuado }
        : {}),
      ...(limpio.Cantidad_tatuajes !== undefined
        ? { Cantidad_tatuajes: limpio.Cantidad_tatuajes }
        : {}),
      ...(limpio.Modificaciones !== undefined
        ? { Modificaciones: limpio.Modificaciones }
        : {}),
      ...(limpio.Estilo_interes !== undefined
        ? { Estilo_interes: limpio.Estilo_interes }
        : {}),
      ...(limpio.Estilo_interes_otro !== undefined
        ? { Estilo_interes_otro: limpio.Estilo_interes_otro }
        : {}),
      ...(limpio.Tamano_ideal !== undefined
        ? { Tamano_ideal: limpio.Tamano_ideal }
        : {}),
    });

    if (anteriorNorm !== limpio.Correo) {
      await setDoc(doc(db, CORREOS_COL, limpio.Correo), {
        clienteId: limpio.ID_cliente,
      });
      if (anteriorNorm) {
        await deleteDoc(doc(db, CORREOS_COL, anteriorNorm)).catch(() => {});
      }
    }

    await sincronizarProyeccionRecurrentePorClienteId(
      limpio.ID_cliente,
      limpio,
    ).catch(() => {});

    return limpio;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function guardarFotoCedulaCliente(
  clienteId: string,
  lado: 'frontal' | 'trasera',
  fotoDataUrl: string,
): Promise<void> {
  if (fotoDataUrl.length > BLUEPRINT_LIMITS.cliente.Foto_cedula_frontal) {
    throw new Error('La foto de la cédula supera el tamaño máximo permitido.');
  }
  const campo =
    lado === 'frontal' ? 'Foto_cedula_frontal' : 'Foto_cedula_trasera';
  try {
    await updateDoc(doc(db, CLIENTES_COL, clienteId), {
      [campo]: fotoDataUrl,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${CLIENTES_COL}/${clienteId}`);
  }
}

export interface CitaPendienteResumen {
  ID_sesion: string;
  Fecha_sesión: string;
  Zona: string;
  Arquetipo: string;
  Estado: string;
  Codigo_cita?: string;
}

export interface ResumenClienteRecurrente {
  clienteId: string;
  nombre: string;
  correo: string;
  ultimoArquetipo: string;
  fechaUltimaSesion: string;
  citasPendientes: CitaPendienteResumen[];
  clienteCompleto?: Cliente;
}

export interface ResultadoVerificacionCorreoPublico {
  correoNormalizado: string;
  existe: boolean;
  clienteId?: string;
}

export type ResultadoVerificacionClienteRecurrente =
  | {
      estado: 'verificado';
      resumen: ResumenClienteRecurrente;
    }
  | {
      estado: 'identidad_invalida';
      motivoPermisoReglas?: boolean;
      mensaje: string;
    };

export async function verificarCorreoRegistradoPublico(
  correoInput: string,
): Promise<ResultadoVerificacionCorreoPublico> {
  const ahoraMs = Date.now();
  const consultasRecientes = leerTimestampsVentana(
    RATE_LIMIT_CONSULTAS_CITA_KEY,
    VENTANA_VERIFICACION_MS,
  );
  if (consultasRecientes.length >= MAX_CONSULTAS_CITA_POR_MINUTO) {
    throw new Error(RATE_LIMIT_ERROR_MSG);
  }
  guardarTimestampsVentana(RATE_LIMIT_CONSULTAS_CITA_KEY, [
    ...consultasRecientes,
    ahoraMs,
  ]);

  const correoNormalizado = normalizarCorreo(
    recortar(correoInput, BLUEPRINT_LIMITS.cliente.Correo),
  );
  if (
    !correoNormalizado ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoNormalizado)
  ) {
    throw new Error('Ingresa un correo electrónico válido.');
  }

  const path = `${CORREOS_COL}/${correoNormalizado}`;
  try {
    const snap = await getDoc(doc(db, CORREOS_COL, correoNormalizado));
    if (!snap.exists()) {
      return { correoNormalizado, existe: false };
    }
    const data = snap.data() as { clienteId?: string };
    return {
      correoNormalizado,
      existe: true,
      clienteId: data.clienteId,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function verificarIdentidadClienteRecurrentePublico(input: {
  correo: string;
  cedula: string;
  telefono: string;
}): Promise<ResultadoVerificacionClienteRecurrente> {
  const ahoraMs = Date.now();
  const consultasRecientes = leerTimestampsVentana(
    RATE_LIMIT_CONSULTAS_CITA_KEY,
    VENTANA_VERIFICACION_MS,
  );
  if (consultasRecientes.length >= MAX_CONSULTAS_CITA_POR_MINUTO) {
    throw new Error(RATE_LIMIT_ERROR_MSG);
  }
  guardarTimestampsVentana(RATE_LIMIT_CONSULTAS_CITA_KEY, [
    ...consultasRecientes,
    ahoraMs,
  ]);

  const MENSAJE_NO_VERIFICADO =
    'No pudimos verificar tu identidad. Si crees que es un error, contacta al estudio.';

  const correoNormalizado = normalizarCorreo(
    recortar(input.correo, BLUEPRINT_LIMITS.cliente.Correo),
  );
  const cedulaNorm = normalizarCedulaComparacion(input.cedula);
  const telClave = normalizarTelefonoClave(input.telefono);

  if (
    !correoNormalizado ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoNormalizado) ||
    cedulaNorm.length < 4 ||
    telClave.length < 6
  ) {
    return {
      estado: 'identidad_invalida',
      mensaje: MENSAJE_NO_VERIFICADO,
    };
  }

  // 1) Validación pública controlada vía endpoint del servidor (sin privilegios Admin; obedece firestore.rules)
  try {
    const resp = await fetch('/api/clientes/validar-recurrente', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        correo: correoNormalizado,
        cedula: input.cedula,
        telefono: input.telefono,
      }),
    });

    if (resp.status === 429) {
      throw new Error(RATE_LIMIT_ERROR_MSG);
    }

    if (resp.status === 401 || resp.status === 400) {
      const errBody = (await resp.json().catch(() => ({}))) as { error?: string };
      return {
        estado: 'identidad_invalida',
        mensaje: errBody.error || MENSAJE_NO_VERIFICADO,
      };
    }

    if (resp.ok) {
      const data = (await resp.json()) as {
        Cliente_ID?: string;
        Nombre?: string;
        Correo?: string;
        Ultimo_arquetipo?: string;
        Fecha_ultima_sesion?: string;
        Citas_pendientes?: CitaPendienteResumen[];
      };
      if (data.Nombre && data.Correo) {
        return {
          estado: 'verificado',
          resumen: {
            clienteId: data.Cliente_ID || '',
            nombre: data.Nombre,
            correo: data.Correo,
            ultimoArquetipo: data.Ultimo_arquetipo || 'Por definir',
            fechaUltimaSesion: data.Fecha_ultima_sesion || '',
            citasPendientes: Array.isArray(data.Citas_pendientes)
              ? data.Citas_pendientes
              : [],
          },
        };
      }
    }
    if (resp.status >= 500) {
      void registrarErrorSilencioso({
        error: new Error(`HTTP ${resp.status} en /api/clientes/validar-recurrente`),
        contexto: 'verificarIdentidadClienteRecurrentePublico (servidor)',
        usuario: correoNormalizado || 'público',
      });
    }
  } catch (err) {
    if (err instanceof Error && err.message === RATE_LIMIT_ERROR_MSG) {
      throw err;
    }
    void registrarErrorSilencioso({
      error: err,
      contexto: 'verificarIdentidadClienteRecurrentePublico (red/endpoint)',
      usuario: correoNormalizado || 'público',
    });
    // Fallback a lectura directa de la proyección controlada por hash SHA-256 si el endpoint no responde
  }

  // 2) Fallback directo contra proyección controlada /clientes_recurrentes_publico/{lookupHash}
  const lookupHash = await calcularHashClienteRecurrente(
    correoNormalizado,
    input.cedula,
    input.telefono,
  );
  if (!lookupHash) {
    return {
      estado: 'identidad_invalida',
      mensaje: MENSAJE_NO_VERIFICADO,
    };
  }

  try {
    const snap = await getDoc(
      doc(db, CLIENTES_RECURRENTES_PUBLICOS_COL, lookupHash),
    );
    if (snap.exists()) {
      const data = snap.data() as {
        Cliente_ID?: string;
        Nombre?: string;
        Correo?: string;
        Ultimo_arquetipo?: string;
        Fecha_ultima_sesion?: string;
        Citas_pendientes?: CitaPendienteResumen[];
      };
      if (normalizarCorreo(data.Correo ?? '') === correoNormalizado) {
        return {
          estado: 'verificado',
          resumen: {
            clienteId: data.Cliente_ID || '',
            nombre: data.Nombre || '',
            correo: normalizarCorreo(data.Correo || correoNormalizado),
            ultimoArquetipo: data.Ultimo_arquetipo || 'Por definir',
            fechaUltimaSesion: data.Fecha_ultima_sesion || '',
            citasPendientes: Array.isArray(data.Citas_pendientes)
              ? data.Citas_pendientes
              : [],
          },
        };
      }
    }
  } catch (error) {
    if (esErrorPermisosFirestore(error)) {
      return {
        estado: 'identidad_invalida',
        motivoPermisoReglas: true,
        mensaje: MENSAJE_NO_VERIFICADO,
      };
    }
  }

  return {
    estado: 'identidad_invalida',
    mensaje: MENSAJE_NO_VERIFICADO,
  };
}

export async function actualizarDatosClienteRecurrentePublico(input: {
  clienteId?: string;
  nombre: string;
  telefono: string;
  alergias: string;
}): Promise<{
  actualizadoEnBase: boolean;
  nombre: string;
  telefono: string;
  alergias: string;
}> {
  const nombreLimpio = recortar(input.nombre, BLUEPRINT_LIMITS.cliente.Nombre);
  const telefonoLimpio = recortar(input.telefono, BLUEPRINT_LIMITS.cliente.Teléfono);
  const alergiasLimpias = recortar(input.alergias, BLUEPRINT_LIMITS.cliente.Alergias);

  // Solo el tatuador autenticado puede modificar documentos de clientes en Firestore.
  if (
    !esStudioOwnerActual() ||
    !input.clienteId ||
    !BLUEPRINT_LIMITS.ID_PATTERN.test(input.clienteId)
  ) {
    return {
      actualizadoEnBase: false,
      nombre: nombreLimpio,
      telefono: telefonoLimpio,
      alergias: alergiasLimpias,
    };
  }

  try {
    await updateDoc(doc(db, CLIENTES_COL, input.clienteId), {
      Nombre: nombreLimpio,
      Teléfono: telefonoLimpio,
      Alergias: alergiasLimpias,
    });
    await sincronizarProyeccionRecurrentePorClienteId(input.clienteId).catch(
      () => {},
    );
    return {
      actualizadoEnBase: true,
      nombre: nombreLimpio,
      telefono: telefonoLimpio,
      alergias: alergiasLimpias,
    };
  } catch (error) {
    if (esErrorPermisosFirestore(error)) {
      return {
        actualizadoEnBase: false,
        nombre: nombreLimpio,
        telefono: telefonoLimpio,
        alergias: alergiasLimpias,
      };
    }
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `${CLIENTES_COL}/${input.clienteId}`,
    );
  }
}

export async function guardarArquetipoPendienteSinCita(input: {
  correo: string;
  nombre?: string;
  telefono?: string;
  bloqueI: string;
  bloqueII: string;
  bloqueIII: string;
  bloqueIV: string;
  rangoPresupuesto?: string;
  diagnostico: DiagnosticoCalculado;
  intento1?: string;
  intento2?: string;
  categoriaVerbalizacion?: string;
  sintesisFigura?: string;
  origenesRitual?: OrigenesRitual;
  calidadResultado?: MarcaCalidadRitual | '';
  permitirSinContacto?: boolean;
  soloDescubrimiento?: boolean;
  invitacionCodigo?: string;
  artistaId?: string;
  yaTatuado?: string;
  cantidadTatuajes?: string;
  modificaciones?: string;
  estiloInteres?: string;
  estiloInteresOtro?: string;
  tamanoIdeal?: string;
}): Promise<{
  correo: string;
  clienteId: string;
  sesionId: string;
  codigoCita: string;
  clienteExistente: boolean;
}> {
  const ahoraMs = Date.now();
  const verificacionesRecientes = leerTimestampsVentana(
    RATE_LIMIT_VERIFICACIONES_KEY,
    VENTANA_VERIFICACION_MS,
  );
  const enviosRecientes = leerTimestampsVentana(
    RATE_LIMIT_ENVIOS_KEY,
    VENTANA_ENVIO_MS,
  );

  if (
    !esStudioOwnerActual() &&
    (verificacionesRecientes.length >= MAX_VERIFICACIONES_POR_MINUTO ||
      enviosRecientes.length >= MAX_ENVIOS_POR_HORA)
  ) {
    throw new Error(RATE_LIMIT_ERROR_MSG);
  }

  guardarTimestampsVentana(RATE_LIMIT_VERIFICACIONES_KEY, [
    ...verificacionesRecientes,
    ahoraMs,
  ]);

  const correoIngresado = normalizarCorreo(
    recortar(input.correo, BLUEPRINT_LIMITS.cliente.Correo),
  );
  const esSinContacto = Boolean(input.permitirSinContacto && !correoIngresado);
  if (
    !esSinContacto &&
    (!correoIngresado || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoIngresado))
  ) {
    throw new Error('Ingresa un correo electrónico válido.');
  }

  const correoNormalizado = esSinContacto
    ? `sin-correo-${ahoraMs.toString(36)}-${generarCodigoCita().toLowerCase()}${generarCodigoCita().toLowerCase()}@ritual.local`
    : correoIngresado;
  const limitePublico = await evaluarLimitePublicoPorCorreo(correoNormalizado);

  const nombreBase =
    (input.nombre ?? '').trim() ||
    (esSinContacto
      ? 'Visitante anónimo (ritual)'
      : correoNormalizado.split('@')[0]?.slice(0, 60) || 'Cliente Ritual');
  const telefonoLimpio = recortar(
    (input.telefono ?? '').trim(),
    BLUEPRINT_LIMITS.cliente.Teléfono,
  );
  const ahora = new Date().toISOString();

  let clienteExistenteId: string | null = null;
  if (!esSinContacto) {
    try {
      const idxSnap = await getDoc(doc(db, CORREOS_COL, correoNormalizado));
      if (idxSnap.exists()) {
        const data = idxSnap.data() as { clienteId?: string };
        if (data.clienteId) {
          clienteExistenteId = data.clienteId;
        }
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.GET,
        `${CORREOS_COL}/${correoNormalizado}`,
      );
    }
  }

  const presupuestoClienteLimpio = (input.rangoPresupuesto ?? '').trim();
  const analisisPresupuesto = presupuestoClienteLimpio
    ? analizarPresupuestoCliente(presupuestoClienteLimpio, input.diagnostico)
    : null;
  const lineaPresupuesto = analisisPresupuesto
    ? formatearLineaAnalisisPresupuesto(analisisPresupuesto)
    : presupuestoClienteLimpio
      ? `Presupuesto del cliente: ${presupuestoClienteLimpio}`
      : '';

  const origenesSinCita: OrigenesRitual =
    input.origenesRitual && tieneOrigenesRegistrados(input.origenesRitual)
      ? input.origenesRitual
      : {
          Bloque_I: input.bloqueI ? 'Original' : '',
          Bloque_II: input.bloqueII ? 'Original' : '',
          Bloque_III: input.bloqueIII ? 'Original' : '',
          Bloque_IV: input.bloqueIV ? 'Original' : '',
          Intento_1: (input.intento1 ?? '').trim() ? 'Original' : '',
          Intento_2: (input.intento2 ?? '').trim() ? 'Original' : '',
          Categoria: (input.categoriaVerbalizacion ?? '').trim()
            ? 'Categoría'
            : '',
        };

  const calidadSinCita: MarcaCalidadRitual =
    input.calidadResultado ||
    calcularCalidadResultadoRitual({
      origenes: origenesSinCita,
      intento1: input.intento1 ?? '',
      intento2: input.intento2 ?? '',
      categoria: input.categoriaVerbalizacion ?? '',
    });

  const verbalizacion = {
    ...VERBALIZACION_VACIA,
    Intento_1: (input.intento1 ?? '').trim(),
    Intento_2: (input.intento2 ?? '').trim(),
    Categoria: (input.categoriaVerbalizacion ?? '').trim(),
    Sintesis_figura:
      (input.sintesisFigura ?? '').trim() ||
      calcularSintesisPublica({
        intento1: input.intento1 ?? '',
        intento2: input.intento2 ?? '',
      }),
    Origenes: origenesSinCita,
    Calidad_resultado: calidadSinCita,
  };

  const contactoRitualLinea = esSinContacto
    ? 'Sin nombre, correo ni WhatsApp proporcionados por el cliente.'
    : [
        nombreBase ? `Nombre del cliente: ${nombreBase}` : '',
        telefonoLimpio ? `WhatsApp: ${telefonoLimpio}` : '',
      ]
        .filter(Boolean)
        .join(' | ');

  const notasBase = [
    input.soloDescubrimiento || esSinContacto
      ? 'Cliente eligió "Solo quería descubrir mi arquetipo" (sesión pendiente sin fecha agendada).'
      : 'Solicitud de envío de arquetipo por correo (sesión sin fecha agendada).',
    contactoRitualLinea,
  ]
    .filter(Boolean)
    .join('\n');
  const notasConVerbalizacion = actualizarVerbalizacionEnNotas(
    notasBase,
    verbalizacion,
  );

  const invitacionCodigoLimpio =
    input.invitacionCodigo && esCodigoInvitacionValido(input.invitacionCodigo)
      ? input.invitacionCodigo.trim()
      : '';
  const artistaIdInvitacion =
    invitacionCodigoLimpio &&
    input.artistaId &&
    BLUEPRINT_LIMITS.ID_PATTERN.test(input.artistaId.trim())
      ? input.artistaId.trim()
      : '';
  const filtroSinCita = sanitizarFiltroDemografico({
    yaTatuado: input.yaTatuado ?? '',
    cantidadTatuajes: input.cantidadTatuajes ?? '',
    modificaciones: input.modificaciones ?? '',
    estiloInteres: input.estiloInteres ?? '',
    estiloInteresOtro: input.estiloInteresOtro ?? '',
    tamanoIdeal: input.tamanoIdeal ?? '',
  });
  const tieneFiltroSinCita = Boolean(
    filtroSinCita.Ya_tatuado ||
      filtroSinCita.Cantidad_tatuajes ||
      filtroSinCita.Modificaciones ||
      filtroSinCita.Estilo_interes ||
      filtroSinCita.Estilo_interes_otro ||
      filtroSinCita.Tamano_ideal,
  );

  if (clienteExistenteId) {
    let { sesionId } = await reservarSecuencia({
      cliente: false,
      sesion: true,
    });
    if (auth.currentUser) {
      sesionId = await resolverIdSecuenciaLibre(SESIONES_COL, 'sesion', sesionId!);
    }

    const ejecutarBatchExistente = async (idSesionFinal: string) => {
      const codigoCita = generarCodigoCita();
      const sesionPendiente: Sesion = construirSesionConDiagnostico(
        {
          ID_sesion: idSesionFinal,
          Cliente_ID: clienteExistenteId!,
          Correo_cliente: correoNormalizado,
          Fecha_sesión: '',
          Bloque_I: input.bloqueI,
          Bloque_II: input.bloqueII,
          Bloque_III: input.bloqueIII,
          Bloque_IV: input.bloqueIV,
          Detalle_V: '',
          Origen_V: '',
          Transformación_V: '',
          Nombre_V: '',
          Notas_sesión: notasConVerbalizacion,
          Estilo: '',
          Tamaño: '',
          Zona: 'Por definir',
          Sesiones_estimadas: '',
          Nivel_detalle: '',
          Cover_up: '',
          Monto_acordado: '',
          Tipo_monto: '',
          Notas_pago: '',
          Presupuesto_cliente: presupuestoClienteLimpio,
          Analisis_presupuesto: lineaPresupuesto,
          Estado: 'Pendiente',
          Pendiente_consulta: true,
          ...(invitacionCodigoLimpio
            ? { Invitacion_codigo: invitacionCodigoLimpio }
            : {}),
          ...(artistaIdInvitacion ? { Artista_ID: artistaIdInvitacion } : {}),
          Matiz_III: '',
          Codigo_cita: codigoCita,
          Historial_estados: [
            crearEntradaHistorialEstado(
              'Pendiente',
              obtenerUsuarioHistorialCreacion(true),
            ),
          ],
        },
        input.diagnostico,
      );
      const batch = writeBatch(db);
      batch.set(doc(db, SESIONES_COL, sesionPendiente.ID_sesion), sesionPendiente);
      batch.set(doc(db, SESION_CODIGOS_COL, sesionPendiente.ID_sesion), {
        Sesion_ID: sesionPendiente.ID_sesion,
        Codigo_cita: codigoCita,
      });
      batch.set(
        doc(
          db,
          CITAS_PUBLICAS_COL,
          construirCitaLookupKey(sesionPendiente.ID_sesion, codigoCita),
        ),
        construirCitaPublicaDoc(sesionPendiente, codigoCita),
      );
      if (limitePublico) {
        batch.set(doc(db, LIMITES_PUBLICOS_COL, limitePublico.correoHash), {
          Ultimo_envio_at: serverTimestamp(),
          Envios_ventana: limitePublico.nuevoContador,
          Ultima_sesion_id: sesionPendiente.ID_sesion,
        });
      }
      await batch.commit();
      if (esStudioOwnerActual()) {
        await incrementarVecesRitualSeguro(clienteExistenteId!);
        if (!esSinContacto && (nombreBase || telefonoLimpio)) {
          const patchContacto: Record<string, string> = {};
          if (nombreBase) {
            patchContacto.Nombre = recortar(nombreBase, BLUEPRINT_LIMITS.cliente.Nombre);
          }
          if (telefonoLimpio) {
            patchContacto['Teléfono'] = telefonoLimpio;
          }
          await updateDoc(doc(db, CLIENTES_COL, clienteExistenteId!), patchContacto).catch(
            () => {},
          );
        }
      }
      return { sesionId: sesionPendiente.ID_sesion, codigoCita };
    };

    const path = `${SESIONES_COL}/${sesionId!}`;
    try {
      let resultado: { sesionId: string; codigoCita: string };
      try {
        resultado = await ejecutarBatchExistente(sesionId!);
      } catch (firstErr) {
        if (esErrorPermisosFirestore(firstErr)) {
          const sesionColision = auth.currentUser
            ? (await detectarColisionDocExistente(SESIONES_COL, sesionId!)) ||
              (await detectarColisionDocExistente(SESION_CODIGOS_COL, sesionId!))
            : true;
          if (sesionColision) {
            resultado = await ejecutarBatchExistente(`${sesionId!}-${generarCodigoCita()}`);
          } else {
            throw firstErr;
          }
        } else {
          throw firstErr;
        }
      }
      guardarTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, [
        ...leerTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, VENTANA_ENVIO_MS),
        Date.now(),
      ]);
      return {
        correo: correoNormalizado,
        clienteId: clienteExistenteId,
        sesionId: resultado.sesionId,
        codigoCita: resultado.codigoCita,
        clienteExistente: true,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  let { clienteId, sesionId } = await reservarSecuencia({
    cliente: true,
    sesion: true,
  });
  if (auth.currentUser) {
    clienteId = await resolverIdSecuenciaLibre(CLIENTES_COL, 'cliente', clienteId!);
    sesionId = await resolverIdSecuenciaLibre(SESIONES_COL, 'sesion', sesionId!);
  }

  const ejecutarBatchNuevoSinCita = async (
    idClienteFinal: string,
    idSesionFinal: string,
  ) => {
    const cliente = sanitizarCliente({
      ID_cliente: idClienteFinal,
      Nombre: nombreBase,
      Correo: correoNormalizado,
      Teléfono: telefonoLimpio,
      Nro_cedula: '',
      Edad: null,
      Género: '',
      Canal_captacion: '',
      Alergias: '',
      Consentimiento: true,
      Timestamp_consentimiento: ahora,
      Tipo_cliente: 'Nuevo',
      Notas: esSinContacto
        ? 'Registro automático desde "Solo quería descubrir mi arquetipo" sin datos de contacto (nombre y correo temporales requeridos por las reglas actuales).'
        : 'Registro rápido desde revelación de arquetipo (pendiente de agendar cita).',
      Estilo_deseado: input.diagnostico.Estilo_recomendado || '',
      Color_deseado: '',
      Nivel_detalle_deseado: '',
      Imagen_referencia_url: '',
      Fecha_registro: ahora,
      Veces_ritual: 1,
      ...(tieneFiltroSinCita ? filtroSinCita : {}),
      ...(invitacionCodigoLimpio
        ? { Invitacion_codigo: invitacionCodigoLimpio }
        : {}),
      ...(artistaIdInvitacion
        ? { Artistas_autorizados: [artistaIdInvitacion] }
        : {}),
    });

    const codigoCita = generarCodigoCita();
    const sesionPendiente: Sesion = construirSesionConDiagnostico(
      {
        ID_sesion: idSesionFinal,
        Cliente_ID: cliente.ID_cliente,
        Correo_cliente: correoNormalizado,
        Fecha_sesión: '',
        Bloque_I: input.bloqueI,
        Bloque_II: input.bloqueII,
        Bloque_III: input.bloqueIII,
        Bloque_IV: input.bloqueIV,
        Detalle_V: '',
        Origen_V: '',
        Transformación_V: '',
        Nombre_V: '',
        Notas_sesión: notasConVerbalizacion,
        Estilo: '',
        Tamaño: '',
        Zona: 'Por definir',
        Sesiones_estimadas: '',
        Nivel_detalle: '',
        Cover_up: '',
        Monto_acordado: '',
        Tipo_monto: '',
        Notas_pago: '',
        Presupuesto_cliente: presupuestoClienteLimpio,
        Analisis_presupuesto: lineaPresupuesto,
        Estado: 'Pendiente',
        ...(invitacionCodigoLimpio
          ? { Invitacion_codigo: invitacionCodigoLimpio }
          : {}),
        ...(artistaIdInvitacion ? { Artista_ID: artistaIdInvitacion } : {}),
        Matiz_III: '',
        Codigo_cita: codigoCita,
        Historial_estados: [
          crearEntradaHistorialEstado(
            'Pendiente',
            obtenerUsuarioHistorialCreacion(true),
          ),
        ],
      },
      input.diagnostico,
    );
    const batch = writeBatch(db);
    batch.set(doc(db, CORREOS_COL, correoNormalizado), {
      clienteId: cliente.ID_cliente,
    });
    batch.set(doc(db, CLIENTES_COL, cliente.ID_cliente), cliente);
    batch.set(doc(db, SESIONES_COL, sesionPendiente.ID_sesion), sesionPendiente);
    batch.set(doc(db, SESION_CODIGOS_COL, sesionPendiente.ID_sesion), {
      Sesion_ID: sesionPendiente.ID_sesion,
      Codigo_cita: codigoCita,
    });
    batch.set(
      doc(
        db,
        CITAS_PUBLICAS_COL,
        construirCitaLookupKey(sesionPendiente.ID_sesion, codigoCita),
      ),
      construirCitaPublicaDoc(sesionPendiente, codigoCita),
    );
    if (limitePublico) {
      batch.set(doc(db, LIMITES_PUBLICOS_COL, limitePublico.correoHash), {
        Ultimo_envio_at: serverTimestamp(),
        Envios_ventana: limitePublico.nuevoContador,
        Ultima_sesion_id: sesionPendiente.ID_sesion,
      });
    }
    await batch.commit();
    return {
      clienteId: cliente.ID_cliente,
      sesionId: sesionPendiente.ID_sesion,
      codigoCita,
    };
  };

  try {
    let resultado: { clienteId: string; sesionId: string; codigoCita: string };
    try {
      resultado = await ejecutarBatchNuevoSinCita(clienteId!, sesionId!);
    } catch (firstErr) {
      if (esErrorPermisosFirestore(firstErr)) {
        const idxConcurrente = await getDoc(doc(db, CORREOS_COL, correoNormalizado)).catch(() => null);
        if (idxConcurrente?.exists()) {
          throw new Error(
            'Ya existe un registro con este correo. Intenta enviar nuevamente para asociar tu resultado.',
          );
        }
        const hayColisionId = auth.currentUser
          ? (await detectarColisionDocExistente(CLIENTES_COL, clienteId!)) ||
            (await detectarColisionDocExistente(SESIONES_COL, sesionId!)) ||
            (await detectarColisionDocExistente(SESION_CODIGOS_COL, sesionId!))
          : true;
        if (hayColisionId) {
          const sufijo = generarCodigoCita();
          resultado = await ejecutarBatchNuevoSinCita(
            `${clienteId!}-${sufijo}`,
            `${sesionId!}-${sufijo}`,
          );
        } else {
          throw firstErr;
        }
      } else {
        throw firstErr;
      }
    }
    guardarTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, [
      ...leerTimestampsVentana(RATE_LIMIT_ENVIOS_KEY, VENTANA_ENVIO_MS),
      Date.now(),
    ]);
    return {
      correo: correoNormalizado,
      clienteId: resultado.clienteId,
      sesionId: resultado.sesionId,
      codigoCita: resultado.codigoCita,
      clienteExistente: false,
    };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('Ya existe un registro con este correo')
    ) {
      throw error;
    }
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `${CLIENTES_COL}/${clienteId!} (batch: ${SESIONES_COL}/${sesionId!}, ${CORREOS_COL}/${correoNormalizado})`,
    );
  }
}

export async function guardarFiltroDemograficoCliente(params: {
  clienteId: string;
  yaTatuado: string;
  cantidadTatuajes: string;
  modificaciones: string;
  estiloInteres: string;
  estiloInteresOtro?: string;
  tamanoIdeal?: string;
}): Promise<{ persistidoEnFirestore: boolean }> {
  const id = recortar(params.clienteId, BLUEPRINT_LIMITS.cliente.ID_cliente);
  if (!id || !BLUEPRINT_LIMITS.ID_PATTERN.test(id) || !auth.currentUser) {
    return { persistidoEnFirestore: false };
  }
  const limpio = sanitizarFiltroDemografico(params);

  const path = `${CLIENTES_COL}/${id}`;
  try {
    await updateDoc(doc(db, CLIENTES_COL, id), limpio);
    return { persistidoEnFirestore: true };
  } catch (error) {
    if (esErrorPermisosFirestore(error)) {
      return { persistidoEnFirestore: false };
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function buscarClienteIdPorCorreo(correoRaw: string): Promise<string | null> {
  const correoNorm = normalizarCorreo(correoRaw);
  if (!correoNorm) return null;
  try {
    const snap = await getDoc(doc(db, CORREOS_COL, correoNorm));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return typeof data.clienteId === 'string' && data.clienteId.trim()
      ? data.clienteId.trim()
      : null;
  } catch {
    return null;
  }
}





