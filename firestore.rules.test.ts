/**
 * Verification specification for DINKY Estudio de Tatuajes Firestore rules.
 * Covers the Dirty Dozen adversarial payloads against /clientes and /sesiones.
 */

export const DIRTY_DOZEN_CASES = [
  { name: '01. Unauthenticated read on /clientes', collection: 'clientes', auth: null, op: 'get', expected: 'PERMISSION_DENIED' },
  { name: '02. Unauthenticated write on /sesiones', collection: 'sesiones', auth: null, op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '03. Non-owner Google user read on /clientes', collection: 'clientes', auth: { email: 'intruder@gmail.com', email_verified: true }, op: 'list', expected: 'PERMISSION_DENIED' },
  { name: '04. Unverified email spoofing owner', collection: 'clientes', auth: { email: 'IbrahimGomez13@gmail.com', email_verified: false }, op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '05. Shadow field injection on Cliente create', collection: 'clientes', payload: { extraGhost: true }, op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '06. Shadow field injection on Sesion update', collection: 'sesiones', payload: { ghostField: 'hack' }, op: 'update', expected: 'PERMISSION_DENIED' },
  { name: '07. ID poisoning (>128 chars or invalid chars)', collection: 'clientes', docId: '../admin', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '08. Orphaned Sesion without existing Cliente_ID', collection: 'sesiones', payload: { Cliente_ID: 'NON_EXISTENT' }, op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '09. Type poisoning on Consentimiento (string instead of bool)', collection: 'clientes', payload: { Consentimiento: 'true' }, op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '10. Type poisoning on Edad (string or negative)', collection: 'clientes', payload: { Edad: -5 }, op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '11. Oversized Notas_sesión (>4000 chars)', collection: 'sesiones', payload: { Notas_sesión_len: 4500 }, op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '12. Immutable ID tampering on Sesion update', collection: 'sesiones', payload: { Cliente_ID: 'OTHER_CLIENT' }, op: 'update', expected: 'PERMISSION_DENIED' },
  { name: '13. Unauthenticated list on /citas_publicas', collection: 'citas_publicas', auth: null, op: 'list', expected: 'PERMISSION_DENIED' },
  { name: '14. Unauthenticated get on /sesion_codigos', collection: 'sesion_codigos', auth: null, op: 'get', expected: 'PERMISSION_DENIED' },
  { name: '15. Invalid Codigo_cita format (not 6 uppercase alphanumeric chars)', collection: 'citas_publicas', docId: 'SES-0001_bad', op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '16. Client update on /sesiones modifying Estado or Monto_acordado', collection: 'sesiones', auth: null, payload: { Estado: 'Cancelada', Monto_acordado: '$1' }, op: 'update', expected: 'PERMISSION_DENIED' },
  { name: '17. Client reschedule with <48h notice or on Cancelada session', collection: 'citas_publicas', auth: null, existing: { Estado: 'Confirmada' }, payload: { Fecha_sesión: '2026-12-13' }, op: 'update', expected: 'PERMISSION_DENIED' },
  { name: '18. Public intake forging Arquetipo not matching Block II cross-table', collection: 'sesiones', auth: null, payload: { Bloque_I: 'I.C Núcleo Orgánico', Bloque_II: 'II.A Umbral', Bloque_III: 'III.C El Camino', Bloque_IV: 'IV.A El Peso', Arquetipo: 'Centinela' }, op: 'create', expected: 'PERMISSION_DENIED' },
  { name: '19. Out-of-range Consistencia_puntaje (>6) on Sesion write', collection: 'sesiones', payload: { Consistencia_puntaje: 9 }, op: 'update', expected: 'PERMISSION_DENIED' },
] as const;
