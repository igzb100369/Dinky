import { BRAND_CONFIG, type BrandLegalSection } from '../config/marca';

export type Locale = 'es' | 'en';

export const DEFAULT_LOCALE: Locale = 'es';
export const LOCALE_STORAGE_KEY = 'dinky_lang_v1';

export interface LegalLocalizedContent {
  documentTag: string;
  privacyTitle: string;
  termsTitle: string;
  privacySubtitle: string;
  termsSubtitle: string;
  lastUpdated: string;
  privacySections: BrandLegalSection[];
  termsSections: BrandLegalSection[];
  formConsent: string;
}

const ES_MESSAGES = {
  // Common actions & states
  'common.back': 'Volver',
  'common.backToStudio': 'Volver al estudio',
  'common.backToHome': 'Volver al inicio',
  'common.backToPublic': 'Volver al portal público',
  'common.close': 'Cerrar',
  'common.cancel': 'Cancelar',
  'common.confirm': 'Confirmar',
  'common.save': 'Guardar',
  'common.saving': 'Guardando...',
  'common.saved': 'Guardado.',
  'common.loading': 'Cargando...',
  'common.refresh': 'Actualizar',
  'common.reload': 'Recargar',
  'common.search': 'Buscar',
  'common.copy': 'Copiar',
  'common.copied': 'Copiado',
  'common.delete': 'Eliminar',
  'common.yesDelete': 'Sí, eliminar',
  'common.no': 'No',
  'common.edit': 'Editar',
  'common.new': 'Nuevo',
  'common.yes': 'Sí',
  'common.all': 'Todos',
  'common.allFem': 'Todas',
  'common.active': 'Activa',
  'common.hidden': 'Oculta',
  'common.required': 'Obligatorio',
  'common.optional': 'Opcional',
  'common.email': 'Correo electrónico',
  'common.password': 'Contraseña',
  'common.phone': 'Teléfono',
  'common.name': 'Nombre',
  'common.language': 'Idioma',
  'common.languageEs': 'Español',
  'common.languageEn': 'Inglés',
  'common.selectLanguage': 'Seleccionar idioma',
  'region.title': 'Idioma y formato regional',
  'region.label': 'Formato regional',
  'region.help':
    'Controla cómo se muestran fechas, monedas, números y teléfonos en toda la app. Se guarda en este navegador.',
  'region.activeLocale': 'Activo: {locale}',
  'region.previewDate': 'Fecha',
  'region.previewCurrency': 'Moneda',
  'region.previewNumber': 'Número',

  // Footer
  'footer.legalNavLabel': 'Enlaces legales',
  'footer.privacyPolicy': 'Política de Privacidad',
  'footer.termsOfService': 'Términos de Servicio',
  'footer.slogan': BRAND_CONFIG.eslogan,
  'footer.donationsTitle': 'Donaciones con Binance Pay',
  'footer.donationNoteDefault':
    'Escanea el código QR con tu app de Binance, o haz clic en el botón para donar. El monto es flexible.',
  'footer.donateBinance': 'Donar con Binance Pay',
  'footer.donateBinanceExplain':
    'Escanea el código QR con tu app de Binance, o haz clic en el botón para donar. El monto es flexible.',
  'footer.donateBinanceQrAlt': 'Código QR de Binance Pay para donaciones a DINKY',
  'footer.rightsReserved': '© {year} {studio} · Todos los derechos reservados',

  // Anti-bot donation modal
  'antibot.title': 'Verificación de seguridad requerida',
  'antibot.explanation':
    'Para proteger el sistema de actividad automatizada, solicita una donación única. Una vez confirmada, podrás agendar tu cita.',
  'antibot.amountLabel': 'Elige el monto estándar',
  'antibot.payButton': 'Pagar con Binance Pay',
  'antibot.qrAlt': 'Código QR de Binance Pay para verificación anti-bot de DINKY',
  'antibot.referenceLabel': 'Referencia de verificación',
  'antibot.countdownLabel': 'Expira en',
  'antibot.waiting': 'Esperando confirmación de pago…',
  'antibot.confirmed': 'Pago confirmado. Finalizando tu solicitud de cita…',
  'antibot.expiredTitle': 'La solicitud expiró',
  'antibot.expiredBody':
    'Pasaron 15 minutos sin confirmar el pago. No se creó ninguna cita. Puedes cerrar y volver a intentar.',
  'antibot.checkNow': 'Verificar ahora',
  'antibot.close': 'Cerrar',

  // Local voice & text assistant
  'assistant.openLabel': 'Abrir asistente local del estudio',
  'assistant.title': 'Asistente del estudio',
  'assistant.subtitle': '100 % local · Sin IA externa',
  'assistant.closeLabel': 'Cerrar asistente',
  'assistant.ttsEnable': 'Activar lectura en voz alta',
  'assistant.ttsDisable': 'Silenciar lectura en voz alta',
  'assistant.micStart': 'Hablar comando',
  'assistant.micStop': 'Detener micrófono',
  'assistant.listening': 'Escuchando… di tu comando',
  'assistant.previewLabel': 'Texto reconocido (confirma o edita antes de enviar)',
  'assistant.inputPlaceholder': 'Escribe un comando… ej. recordatorios, inventario',
  'assistant.send': 'Enviar',
  'assistant.sending': 'Procesando…',
  'assistant.unsupportedBrowser':
    'El asistente de voz requiere Chrome o Edge. Puedes usar el modo texto.',
  'assistant.micDenied':
    'El asistente necesita permiso de micrófono. Actívalo en la configuración del navegador.',
  'assistant.historyTitle': 'Historial reciente (últimos 10)',
  'assistant.emptyHistory': 'Aún no enviaste comandos en esta sesión.',
  'assistant.rateRemaining': '{count}/30 min',

  // Top bar
  'topbar.artistAccessShort': 'Acceso',
  'topbar.artistAccess': 'Acceso Tatuador',
  'topbar.homeTooltip': 'Volver al inicio',
  'topbar.faq': 'FAQ',
  'topbar.faqTooltip': 'Preguntas frecuentes',

  // Welcome / Intro overlay
  'intro.eyebrow': 'Estudio · Archivo abierto',
  'intro.skip': 'Omitir bienvenida',
  'intro.headline': 'Tu tatuaje empieza mucho antes de la tinta.',
  'intro.body':
    'Bienvenido al estudio. Aquí puedes tomarte un momento tranquilo para explorar qué te representa mediante cuatro cartas, conocer a tu tatuador o pasar directo a coordinar tu próxima pieza.',
  'intro.note':
    'Sin prisas ni formularios fríos: solo una conversación cuidada desde el primer trazo.',
  'intro.enterStudio': 'Entrar al estudio',
  'intro.imArtist': 'Soy tatuador',
  'intro.figureCaption': 'Mesa de dibujo y lectura de cartas',
  'intro.figureMeta': '4 cartas',
  'intro.deskAlt': 'Mesa de trabajo y bocetos del estudio {brand}',
  'intro.cardBackAlt': 'Reverso del mazo {brand}',
  'intro.cardZeroAlt': 'El Tratado del Trazo',
  'intro.cardMirrorAlt': 'Carta Espejo',

  // Loading & tone messages
  'tone.saved': 'Sellado.',
  'tone.genericError': 'Algo no salió. Intenta de nuevo.',
  'tone.loading': 'Preparando el transfer...',
  'tone.noData': 'El mazo está vacío.',
  'tone.success': 'Listo.',
  'welcome.greeting0': 'Preparando el transfer...',
  'welcome.greeting1': 'Mezclando tintas...',
  'welcome.greeting2': 'Alineando las agujas...',
  'welcome.greeting3': 'Limpiando la mesa...',
  'welcome.greeting4': 'El estudio está listo.',
  'loading.msg0': 'Preparando el transfer...',
  'loading.msg1': 'Mezclando tintas...',
  'loading.msg2': 'Alineando las agujas...',
  'loading.msg3': 'Limpiando la mesa...',
  'loading.msg4': 'Secando la piel...',
  'loading.msg5': 'El mazo está listo.',
  'lazy.loadingView': 'Cargando vista...',
  'lazy.loadingDetail': 'Preparando el módulo solicitado...',
  'lazy.loadingCard': 'Cargando sección...',
  'lazy.loadingForm': 'Cargando portal...',

  // Legal pages
  'legal.backToStudio': 'Volver al estudio',
  'legal.documentTag': 'Documento informativo · {brand}',
  'legal.privacyTitle': 'Política de Privacidad',
  'legal.termsTitle': 'Términos de Servicio',
  'legal.lastUpdated': 'Última actualización: {date}',
  'legal.readTerms': 'Leer Términos de Servicio',
  'legal.readPrivacy': 'Leer Política de Privacidad',
  'legal.viewTerms': 'Ver Términos de Servicio',
  'legal.viewPrivacy': 'Ver Política de Privacidad',

  // Error Boundary
  'errorBoundary.title': 'Ocurrió un error en la aplicación',
  'errorBoundary.unexpected': 'Ha ocurrido un error inesperado.',
  'errorBoundary.operation': 'Operación',
  'errorBoundary.unknown': 'desconocida',
  'errorBoundary.reload': 'Recargar aplicación',

  // Auth Gate
  'auth.privateAccess': 'Acceso privado · Estudio y Tatuadores',
  'auth.studioCardTitle': 'Estudio',
  'auth.studioCardDesc': 'Correo dueño + 2º paso de seguridad opcional.',
  'auth.artistCardTitle': 'Tatuador',
  'auth.artistCardDesc': 'Entra directo a su propia cuenta y agenda aislada.',
  'auth.tabGoogle': 'Google',
  'auth.tabEmail': 'Correo y clave',
  'auth.googleDescPrefix':
    'El sistema verifica tu correo en la base de datos y abre automáticamente tu cuenta de ',
  'auth.googleDescMid': ' o tu cuenta individual de ',
  'auth.signInGoogle': 'Iniciar sesión con Google',
  'auth.connecting': 'Conectando...',
  'auth.emailPlaceholder': 'tatuador@correo.com',
  'auth.passwordPlaceholder': 'Mínimo 6 caracteres',
  'auth.processing': 'Procesando...',
  'auth.signIn': 'Ingresar',
  'auth.createAndVerify': 'Crear y verificar correo',
  'auth.sendResetLink': 'Enviar enlace de recuperación',
  'auth.createAccountLink': 'Crear cuenta con correo',
  'auth.forgotPasswordLink': 'Olvidé mi contraseña',
  'auth.haveAccountLink': 'Ya tengo cuenta · Ingresar',
  'auth.clientNote':
    '¿Eres cliente? No necesitas iniciar sesión aquí: usa el enlace de invitación que te envió tu tatuador.',
  'auth.iVerifiedEmail': 'Ya verifiqué mi correo',
  'auth.resendLink': 'Reenviar enlace',
  'auth.sending': 'Enviando...',
  'auth.useAnotherAccount': 'Usar otra cuenta',
  'auth.unauthorizedHintPrefix':
    'Si eres tatuador del equipo, envía tu correo al dueño para que lo agregue en ',
  'auth.unauthorizedHintRole': 'Artistas y roles',
  'auth.unauthorizedHintSuffix': ' (no hace falta crear otra cuenta):',
  'auth.twoStepTitle': 'Verificación en 2 pasos',
  'auth.twoStepSub': 'Cuenta del Estudio · {email}',
  'auth.twoStepDescPrefix': 'Tu correo está verificado como ',
  'auth.twoStepOwnerRole': 'Dueño del Estudio',
  'auth.twoStepDescSuffix':
    '. Ingresa tu clave de seguridad del estudio para abrir el panel principal.',
  'auth.twoStepLabel': 'Clave de seguridad del estudio',
  'auth.twoStepPlaceholder': 'Ingresa tu clave de segundo paso',
  'auth.twoStepUnlock': 'Desbloquear cuenta del estudio',
  'auth.twoStepVerifying': 'Verificando...',
  'auth.signOutAndSwitch': 'Cerrar sesión y cambiar cuenta',
  'auth.err.invalidCredential': 'Correo o contraseña incorrectos.',
  'auth.err.emailInUse':
    'Ese correo ya tiene una cuenta registrada. Inicia sesión con tu contraseña o con Google.',
  'auth.err.weakPassword': 'La contraseña debe tener al menos 6 caracteres.',
  'auth.err.invalidEmail': 'Ingresa un correo electrónico válido.',
  'auth.err.operationNotAllowed':
    'El acceso con correo y contraseña aún no está activado en Firebase Authentication. Usa Google o actívalo en la consola.',
  'auth.err.tooManyRequests':
    'Demasiados intentos seguidos. Espera un momento e intenta de nuevo.',
  'auth.err.popupClosed':
    'Cerraste la ventana de inicio de sesión antes de completar.',
  'auth.err.generic':
    'No pudimos completar el inicio de sesión. Verifica tus datos o usa tu cuenta de Google autorizada.',
  'auth.err.emailNotVerified':
    'Tu correo electrónico aún no está verificado. Abre el enlace que enviamos a tu bandeja y pulsa "Ya verifiqué mi correo".',
  'auth.err.inactive':
    'Esta cuenta de equipo está desactivada temporalmente. Contacta al dueño del estudio para reactivarla.',
  'auth.err.notAuthorized':
    'Este correo aún no está registrado ni autorizado como cuenta del estudio ni como tatuador.',
  'auth.err.reloadCheckFailed':
    'No pudimos comprobar el estado del correo. Intenta de nuevo.',
  'auth.err.pinRequired': 'Ingresa la clave de seguridad del estudio.',
  'auth.err.pinWrong': 'Clave de seguridad incorrecta.',
  'auth.msg.resetSent':
    'Te enviamos un enlace para restablecer tu contraseña. Revisa tu bandeja o spam.',
  'auth.msg.accountCreated':
    'Cuenta creada. Enviamos un enlace de verificación a tu correo para completar el acceso.',
  'auth.msg.verificationResent':
    'Correo de verificación reenviado. Revisa tu bandeja.',

  // Navigation & views (App.tsx)
  'nav.group.daily': 'Día a día',
  'nav.group.clientsSessions': 'Clientes y sesiones',
  'nav.group.moneyOps': 'Dinero y operación',
  'nav.group.system': 'Sistema',
  'nav.group.essential': 'Esencial',
  'nav.group.more': 'Más',
  'nav.hoy': 'Hoy',
  'nav.agenda': 'Agenda',
  'nav.recordatorios': 'Recordatorios',
  'nav.clientes': 'Clientes',
  'nav.sesiones': 'Sesiones',
  'nav.recurrentes': 'Clientes recurrentes',
  'nav.seguimiento': 'Seguimiento',
  'nav.diagnostico': 'Cédula de Autor',
  'nav.finanzas': 'Finanzas',
  'nav.inventario': 'Inventario',
  'nav.estadisticas': 'Estadísticas',
  'nav.artistas': 'Artistas',
  'nav.integraciones': 'Integraciones',
  'nav.consultas': 'Servicios y consultas',
  'nav.perfil': 'Perfil del estudio',
  'nav.errores': 'Errores',
  'nav.manual': 'Manual',
  'nav.backup': 'Backup',
  'nav.simplifiedMode': 'Modo simplificado',
  'nav.tutorial': 'Tutorial',
  'nav.openMenu': 'Abrir menú',
  'nav.closeMenu': 'Cerrar menú',
  'nav.goDashboard': 'Ir al dashboard principal',
  'nav.viewPublicPortal': 'Ver portal público',
  'nav.signOut': 'Cerrar sesión',

  'viewTitle.hoy': 'Hoy · Dashboard del día',
  'viewTitle.agenda': 'Agenda',
  'viewTitle.recordatorios': 'Recordatorios',
  'viewTitle.clientes': 'Clientes',
  'viewTitle.recurrentes': 'Clientes recurrentes',
  'viewTitle.sesiones': 'Sesiones',
  'viewTitle.seguimiento': 'Seguimiento',
  'viewTitle.finanzas': 'Finanzas',
  'viewTitle.inventario': 'Inventario',
  'viewTitle.diagnostico': 'Diagnóstico · Cédula de Autor',
  'viewTitle.integraciones': 'Integraciones',
  'viewTitle.estadisticas': 'Estadísticas',
  'viewTitle.consultas': 'Servicios y consultas',
  'viewTitle.perfil': 'Perfil del estudio',
  'viewTitle.artistas': 'Artistas y roles',
  'viewTitle.manual': 'Manual de procedimiento',
  'viewTitle.backup': 'Backup de datos',
  'viewTitle.errores': 'Registro de errores',

  // Diagnostico view
  'diagnostico.empty':
    'Aún no hay sesiones registradas para generar una Cédula de Autor.',
  'diagnostico.goToSessions': 'Ir a Sesiones',
  'diagnostico.selectLabel':
    'Selecciona la sesión para visualizar su Cédula de Autor',
  'diagnostico.selectAria': 'Seleccionar sesión para Cédula de Autor',
  'diagnostico.undefinedArchetype': 'No definido',

  // Mi Cita
  'miCita.title': 'Mi cita — Consultar o reagendar',
  'miCita.subtitle':
    'Ingresa el ID de tu sesión y tu código de cita de 6 caracteres para ver tu sesión o cambiar la fecha.',
  'miCita.sessionIdLabel': 'ID de la sesión *',
  'miCita.sessionIdPlaceholder': 'Ej. SES-0001',
  'miCita.sessionIdHelp':
    'Lo encuentras en tu pantalla de confirmación. Si no lo tienes, busca tu confirmación o contacta al estudio.',
  'miCita.codeLabel': 'Código de cita *',
  'miCita.codePlaceholder': 'Ej. A1B2C3',
  'miCita.searchBtn': 'Consultar mi cita',
  'miCita.searching': 'Consultando...',
  'miCita.notFound':
    'No encontramos una cita con esos datos. Verifica tu ID de sesión y tu código de cita.',
  'miCita.errInvalidSessionId': 'Ingresa un ID de sesión válido (ej. SES-0001).',
  'miCita.errInvalidCode':
    'Ingresa tu código de cita de 6 caracteres (mayúsculas y números).',
  'miCita.errPermission':
    'Esta cita requiere revisión del estudio. Contacta al estudio para reagendar.',
  'miCita.cancelModalTitle': '¿Deseas cancelar tu cita?',
  'miCita.cancelBack': 'Volver',
  'miCita.cancelEmailSubject': 'Solicitud de cancelación — {sessionId}',
  'miCita.cancelMessage':
    'Hola {brand}, deseo solicitar la cancelación de mi cita {sessionId} (código {code}, fecha {date}).',
  'miCita.dateTbd': 'por coordinar',

  // Consulta de Servicios (Public)
  'servicios.backToStart': 'Volver al inicio',
  'servicios.title': 'Consulta de servicios',
  'servicios.sendInquiry': 'Enviar consulta',
  'servicios.closeForm': 'Cerrar formulario',
  'servicios.formTitle': 'Enviar consulta al estudio',
  'servicios.errNameRequired': 'Ingresa tu nombre para poder responderte.',
  'servicios.errEmailInvalid': 'Ingresa un correo electrónico válido.',
  'servicios.errMessageRequired':
    'Cuéntanos qué servicio, promoción o idea deseas consultar.',
  'servicios.noServices':
    'Por el momento no hay promociones o servicios activos en esta categoría.',
  'servicios.featuredPromo': 'Oferta destacada',
  'servicios.spotsLeft': 'Quedan {available} de {total} cupos',
  'servicios.spotsLeftSingle': 'Queda {available} cupo disponible',
  'servicios.expiresOn': 'Válida hasta {date}',

  // Revelación — Servicios disponibles (Tarea A)
  'revelacion.servicesTitle': 'Servicios disponibles para ti',
  'revelacion.servicesSubtitle':
    'Promociones y espacios activos del estudio listos para complementar tu arquetipo.',
  'revelacion.servicesViewAll': 'Ver todos los servicios',
  'revelacion.servicesLoading': 'Cargando servicios disponibles...',
  'revelacion.servicesEmpty':
    'Próximamente tendremos servicios disponibles. Vuelve pronto.',
  'revelacion.servicesLoadError':
    'No pudimos cargar los servicios en este momento.',
  'revelacion.servicesSpotsMany': 'Quedan {count} cupos',
  'revelacion.servicesSpotsOne': 'Queda 1 cupo',
  'revelacion.servicesExpiresOn': 'Vence el {date}',
  'revelacion.servicesInterested': 'Me interesa',
  'revelacion.servicesSending': 'Enviando...',
  'revelacion.servicesSentButton': 'Consulta enviada',
  'revelacion.servicesBook': 'Quiero agendar',
  'revelacion.servicesSentMessage':
    'Tu consulta fue enviada. El estudio te contactará pronto.',
  'revelacion.servicesErrorSend':
    'No pudimos enviar tu consulta. Intenta nuevamente.',
  'revelacion.servicesPromptTitle': 'Completa tus datos para enviar tu consulta',
  'revelacion.servicesPromptSubtitle':
    'El estudio te escribirá respecto a {title}.',
  'revelacion.servicesPromptName': 'Tu nombre',
  'revelacion.servicesPromptEmail': 'Tu correo electrónico',
  'revelacion.servicesPromptSubmit': 'Enviar consulta',
  'revelacion.servicesPromptCancel': 'Cancelar',
  'revelacion.servicesPromptErrorName': 'Ingresa tu nombre para poder contactarte.',
  'revelacion.servicesPromptErrorEmail': 'Ingresa un correo electrónico válido.',
  'revelacion.servicesPrefillMessage':
    'Hola, me interesa el servicio {nombre} de {categoria}. Mi arquetipo es {arquetipo}. ¿Podemos coordinar?',

  // Categories panel
  'categorias.title': 'Categorías del estudio',
  'categorias.subtitle':
    'Gestiona la colección categorias_servicio de tu estudio. Las categorías activas aparecen en el portal público y en el editor de servicios.',
  'categorias.activeCount': '{active}/{total} activas',
  'categorias.defaultNotice':
    'Estás viendo las 4 categorías por defecto. Al crear, renombrar, ordenar o activar/desactivar una categoría, se guardarán tus propias categorías en Firestore.',
  'categorias.saveDefaultAsOwn': 'Guardar base como propia',
  'categorias.newLabel': 'Nombre de nueva categoría',
  'categorias.newPlaceholder':
    'Nueva categoría (ej. Flash de temporada, Blackwork, Seminarios...)',
  'categorias.createBtn': 'Crear categoría',
  'categorias.serviceSingle': 'servicio',
  'categorias.servicePlural': 'servicios',
  'categorias.moveUp': 'Subir categoría',
  'categorias.moveDown': 'Bajar categoría',
  'categorias.deleteHint':
    'Solo puedes eliminar una categoría cuando no tenga servicios asociados. Para ocultar temporalmente una categoría con servicios, pulsa Activa / Oculta.',
  'categorias.savedInitial':
    'Tus categorías ya están guardadas en Firestore. Puedes renombrarlas, ordenarlas o crear nuevas.',
  'categorias.created': 'Categoría "{name}" creada en Firestore.',
  'categorias.renamed': 'Categoría renombrada a "{name}".',
  'categorias.orderUpdated': 'Orden de categorías actualizado.',
  'categorias.deleted': 'Categoría "{name}" eliminada.',
  'categorias.errEmpty': 'El nombre de la categoría no puede estar vacío.',
  'categorias.errMax': 'Puedes tener hasta {max} categorías por estudio.',
  'categorias.errMinOne': 'Debe existir al menos una categoría.',
  'categorias.errHasServices':
    'No puedes eliminar "{name}" porque tiene {count} {noun}. Reasígnalos primero en el editor.',

  // Emails & WhatsApp templates
  'email.archetypeSubject': 'Tu arquetipo en {brand}: {archetype}',
  'email.archetypeGreeting': 'Hola {name},',
  'email.archetypeIntro': 'Aquí tienes el resultado de tu ritual en {studio}:',
  'email.archetypeLabel': '• Arquetipo: {value}',
  'email.styleLabel': '• Estilo recomendado: {value}',
  'email.sizeLabel': '• Tamaño sugerido: {value}',
  'email.archetypeClosing':
    'Cuando quieras coordinar tu fecha o conversar tu idea, escríbenos:',
  'email.cedulaSubject': 'Tu Cédula de Autor — {studio}',
  'email.cedulaGreeting': 'Hola {name},',
  'email.cedulaGreetingAnon': 'Hola,',
  'email.cedulaIntro':
    'Te comparto tu Cédula de Autor de {studio} (adjunta en este correo).',
  'email.sessionLabel': '• Sesión: {value}',
  'email.dateLabel': '• Fecha: {value}',
  'email.appointmentLink': 'Puedes consultar los detalles de tu cita aquí: {url}',
  'email.appointmentCode': 'Código de cita: {code}',
  'email.cedulaClosing': 'Quedo atento a cualquier duda o ajuste.',
  'email.schedulePrefix': 'Horario: {hours}',
  'email.inquiryReplySubject': 'Respuesta a tu consulta — {studio}',
  'email.exportSubjectQuote': 'Solicitud de cita {brand}',
  'email.exportSubjectUpdate': 'Actualización de cita {brand}',
  'email.exportSubjectArchetype': 'Arquetipo {brand}',
  'email.notDefined': 'No definido',
  'email.ritualResult': 'Resultado del ritual',
  'email.noPhoneWhatsapp': 'Este cliente no tiene teléfono registrado.',
  'email.teamFallback': 'el equipo',
  'email.clientFallback': 'cliente',
  'email.tbdDate': 'por confirmar',
  'email.tbdTime': 'hora por confirmar',
  'email.tbdZone': 'por definir',
  'email.pendingStatus': 'Pendiente',
  'email.pendingLink': 'enlace pendiente',
  'email.noCode': 'sin código',

  // Public portal main headings / buttons
  'public.studioEyebrow': 'Estudio de tatuajes',
  'public.startRitual': 'Comenzar lectura de cartas',
  'public.exploreServices': 'Consultar servicios y promos',
  'public.checkMyAppointment': 'Consultar mi cita',

  // FAQ (public & artist panel)
  'faq.loading': 'Cargando preguntas frecuentes...',
  'faq.public.title': 'Preguntas frecuentes',
  'faq.public.subtitle':
    'Resuelve tus dudas sobre citas, preparación, cuidados y experiencia antes de tu visita.',
  'faq.public.searchLabel': 'Buscar en preguntas frecuentes',
  'faq.public.searchPlaceholder': 'Buscar por palabra clave (dolor, abono, cuidados...)',
  'faq.public.clearSearch': 'Limpiar búsqueda',
  'faq.public.filterLabel': 'Filtrar por categoría',
  'faq.public.allCategories': 'Todas',
  'faq.public.noResults': 'No encontramos preguntas que coincidan con tu búsqueda.',
  'faq.public.resetFilters': 'Mostrar todas',
  'faq.panel.eyebrow': 'Portal público · Blog / FAQ',
  'faq.panel.title': 'Preguntas frecuentes',
  'faq.panel.subtitle':
    'Administra las dudas visibles en la sección FAQ pública. Puedes ordenarlas, ocultarlas o cargar una plantilla según tu vertical.',
  'faq.panel.newQuestion': 'Nueva pregunta',
  'faq.panel.templateTitle': 'Plantilla rápida por vertical',
  'faq.panel.loadTemplate': 'Cargar plantilla',
  'faq.panel.editTitle': 'Editar pregunta',
  'faq.panel.createTitle': 'Nueva pregunta frecuente',
  'faq.panel.fieldQuestion': 'Pregunta',
  'faq.panel.fieldAnswer': 'Respuesta',
  'faq.panel.fieldCategory': 'Categoría (opcional)',
  'faq.panel.fieldActive': 'Visible en el portal público',
  'faq.panel.placeholderQuestion': 'Ej. ¿Cuánto tarda en cicatrizar un tatuaje?',
  'faq.panel.placeholderAnswer': 'Escribe una respuesta clara y útil para tus clientes...',
  'faq.panel.placeholderCategory': 'Ej. Cuidados, Citas y pagos, Preparación',
  'faq.panel.saveChanges': 'Guardar cambios',
  'faq.panel.createButton': 'Crear pregunta',
  'faq.panel.emptyTitle': 'Aún no has publicado preguntas personalizadas.',
  'faq.panel.emptySubtitle':
    'Crea tu primera pregunta o carga una plantilla base de tu vertical para empezar más rápido.',
  'faq.panel.statusActive': 'Visible',
  'faq.panel.statusHidden': 'Oculta',
  'faq.panel.moveUp': 'Subir',
  'faq.panel.moveDown': 'Bajar',
  'faq.panel.hide': 'Ocultar',
  'faq.panel.show': 'Mostrar',
  'faq.panel.edit': 'Editar',
  'faq.panel.delete': 'Eliminar',
  'faq.panel.deleteConfirmTitle': '¿Eliminar esta pregunta?',
  'faq.panel.created': 'Pregunta creada correctamente.',
  'faq.panel.updated': 'Pregunta actualizada correctamente.',
  'faq.panel.activated': 'Pregunta visible en el portal público.',
  'faq.panel.deactivated': 'Pregunta ocultada del portal público.',
  'faq.panel.reordered': 'Orden actualizado.',
  'faq.panel.deleted': 'Pregunta eliminada.',
  'faq.panel.templateLoaded': 'Plantilla cargada correctamente.',
  'faq.panel.requiredError': 'Completa la pregunta y la respuesta antes de guardar.',
  'faq.panel.loadError': 'No pudimos cargar las preguntas frecuentes.',
  'faq.panel.saveError': 'No pudimos guardar el cambio. Intenta nuevamente.',
  'faq.panel.deleteError': 'No pudimos eliminar la pregunta.',
  'faq.panel.templateError': 'No pudimos cargar la plantilla seleccionada.',

  // Flujo por fases del cliente, modo sesión y merma
  'flujo.resumenTitulo': 'Resumen de flujo',
  'flujo.resumenSubtitulo': 'Próximos pasos sugeridos para avanzar sin saturación.',
  'flujo.resumenCompleto': 'Todo al día con este cliente.',
  'flujo.fasesTitulo': 'Fases del cliente',
  'flujo.fase.ritual': 'Fase de ritual',
  'flujo.fase.diseno': 'Fase de diseño',
  'flujo.fase.consulta': 'Fase de consulta',
  'flujo.fase.sesion': 'Fase de sesión',
  'flujo.estado.completada': 'Completada',
  'flujo.estado.en_proceso': 'En proceso',
  'flujo.estado.pendiente': 'Pendiente',
  'flujo.btn.completar': 'Completar',
  'flujo.btn.revisar': 'Revisar',
  'flujo.btn.empezar': 'Empezar',
  'flujo.btn.abrir': 'Abrir sesión',
  'flujo.sesionesTitulo': 'Sesiones del cliente',
  'flujo.sesionesVacio': 'Este cliente aún no tiene sesiones.',
  'flujo.sesionesMostrar': 'Ver sesiones',
  'flujo.sesionesOcultar': 'Ocultar sesiones',
  'flujo.faltan': 'Falta: {items}',
  'flujo.fichaMostrar': 'Ver ficha completa',
  'flujo.fichaOcultar': 'Ocultar ficha completa',
  'flujo.hoyBanner': 'Hoy tienes la sesión de {nombre}',
  'flujo.btn.empezarSesion': 'Empezar sesión',
  'flujo.btn.continuarSesion': 'Continuar / Cerrar sesión',
  'flujo.modo.titulo': 'Modo sesión',
  'flujo.modo.iniciada': 'Iniciada',
  'flujo.modo.transcurrido': 'Tiempo transcurrido',
  'flujo.modo.cerrarBtn': 'Cerrar sesión',
  'flujo.modo.pasoMateriales': '¿Qué materiales usaste?',
  'flujo.modo.pasoDiseno': '¿Cómo quedó el diseño?',
  'flujo.modo.pasoRetoque': '¿Necesita retoque?',
  'flujo.modo.pasoNota': '¿Alguna nota para el cliente?',
  'flujo.modo.aprobado': 'Aprobado',
  'flujo.modo.pendienteRetoque': 'Pendiente de retoque',
  'flujo.modo.si': 'Sí',
  'flujo.modo.no': 'No',
  'flujo.modo.prellenarReceta': 'Prellenar desde receta',
  'flujo.modo.prellenarPlaneado': 'Usar material planeado',
  'flujo.modo.notaPlaceholder': 'Instrucciones de cuidado, próximo paso o recordatorio...',
  'flujo.modo.confirmarCierre': 'Finalizar y guardar',
  'flujo.modo.guardando': 'Guardando...',
  'flujo.modo.siguiente': 'Siguiente',
  'flujo.modo.atras': 'Atrás',
  'flujo.modo.cerradoOk': 'Sesión finalizada y tu estado volvió a disponible.',
  'flujo.merma.planeadoTitulo': 'Material planeado',
  'flujo.merma.resumen': 'Material planeado: {planeado}, Material usado: {usado}, Merma: {merma}',
  'flujo.merma.colItem': 'Ítem',
  'flujo.merma.colPlaneado': 'Planeado',
  'flujo.merma.colUsado': 'Usado',
  'flujo.merma.colMerma': 'Merma',
  'flujo.merma.vacioPlaneado': 'Aún no has planeado materiales para esta sesión.',
} as const;

export type TranslationKey = keyof typeof ES_MESSAGES;

const EN_MESSAGES: Record<TranslationKey, string> = {
  // Common actions & states
  'common.back': 'Back',
  'common.backToStudio': 'Back to studio',
  'common.backToHome': 'Back to home',
  'common.backToPublic': 'Back to public portal',
  'common.close': 'Close',
  'common.cancel': 'Cancel',
  'common.confirm': 'Confirm',
  'common.save': 'Save',
  'common.saving': 'Saving...',
  'common.saved': 'Saved.',
  'common.loading': 'Loading...',
  'common.refresh': 'Refresh',
  'common.reload': 'Reload',
  'common.search': 'Search',
  'common.copy': 'Copy',
  'common.copied': 'Copied',
  'common.delete': 'Delete',
  'common.yesDelete': 'Yes, delete',
  'common.no': 'No',
  'common.edit': 'Edit',
  'common.new': 'New',
  'common.yes': 'Yes',
  'common.all': 'All',
  'common.allFem': 'All',
  'common.active': 'Active',
  'common.hidden': 'Hidden',
  'common.required': 'Required',
  'common.optional': 'Optional',
  'common.email': 'Email address',
  'common.password': 'Password',
  'common.phone': 'Phone',
  'common.name': 'Name',
  'common.language': 'Language',
  'common.languageEs': 'Spanish',
  'common.languageEn': 'English',
  'common.selectLanguage': 'Select language',
  'region.title': 'Language & regional format',
  'region.label': 'Regional format',
  'region.help':
    'Controls how dates, currencies, numbers, and phone numbers are displayed across the app. Saved in this browser.',
  'region.activeLocale': 'Active: {locale}',
  'region.previewDate': 'Date',
  'region.previewCurrency': 'Currency',
  'region.previewNumber': 'Number',

  // Footer
  'footer.legalNavLabel': 'Legal links',
  'footer.privacyPolicy': 'Privacy Policy',
  'footer.termsOfService': 'Terms of Service',
  'footer.slogan':
    'No rush. An informative space to accompany your next piece.',
  'footer.donationsTitle': 'Donations with Binance Pay',
  'footer.donationNoteDefault':
    'Scan the QR code with your Binance app, or click the button to donate. Any amount is welcome.',
  'footer.donateBinance': 'Donate with Binance Pay',
  'footer.donateBinanceExplain':
    'Scan the QR code with your Binance app, or click the button to donate. Any amount is welcome.',
  'footer.donateBinanceQrAlt': 'Binance Pay QR code for donations to DINKY',
  'footer.rightsReserved': '© {year} {studio} · All rights reserved',

  // Anti-bot donation modal
  'antibot.title': 'Security verification required',
  'antibot.explanation':
    'To protect the system from automated activity, a one-time donation is required. Once confirmed, you can book your appointment.',
  'antibot.amountLabel': 'Choose a standard amount',
  'antibot.payButton': 'Pay with Binance Pay',
  'antibot.qrAlt': 'Binance Pay QR code for DINKY anti-bot verification',
  'antibot.referenceLabel': 'Verification reference',
  'antibot.countdownLabel': 'Expires in',
  'antibot.waiting': 'Waiting for payment confirmation…',
  'antibot.confirmed': 'Payment confirmed. Completing your booking request…',
  'antibot.expiredTitle': 'Request expired',
  'antibot.expiredBody':
    '15 minutes passed without payment confirmation. No appointment was created. You can close and try again.',
  'antibot.checkNow': 'Check now',
  'antibot.close': 'Close',

  // Local voice & text assistant
  'assistant.openLabel': 'Open local studio assistant',
  'assistant.title': 'Studio Assistant',
  'assistant.subtitle': '100% local · No external AI',
  'assistant.closeLabel': 'Close assistant',
  'assistant.ttsEnable': 'Enable read aloud',
  'assistant.ttsDisable': 'Mute read aloud',
  'assistant.micStart': 'Speak command',
  'assistant.micStop': 'Stop microphone',
  'assistant.listening': 'Listening… speak your command',
  'assistant.previewLabel': 'Recognized text (confirm or edit before sending)',
  'assistant.inputPlaceholder': 'Type a command… e.g. reminders, inventory',
  'assistant.send': 'Send',
  'assistant.sending': 'Processing…',
  'assistant.unsupportedBrowser':
    'Voice assistant requires Chrome or Edge. You can use text mode.',
  'assistant.micDenied':
    'The assistant needs microphone permission. Enable it in your browser settings.',
  'assistant.historyTitle': 'Recent history (last 10)',
  'assistant.emptyHistory': 'You have not sent any commands this session.',
  'assistant.rateRemaining': '{count}/30 min',

  // Top bar
  'topbar.artistAccessShort': 'Sign in',
  'topbar.artistAccess': 'Artist Access',
  'topbar.homeTooltip': 'Back to home',
  'topbar.faq': 'FAQ',
  'topbar.faqTooltip': 'Frequently asked questions',

  // Welcome / Intro overlay
  'intro.eyebrow': 'Studio · Open archive',
  'intro.skip': 'Skip welcome',
  'intro.headline': 'Your tattoo begins long before the ink.',
  'intro.body':
    'Welcome to the studio. Take a quiet moment here to explore what represents you through four cards, meet your artist, or go straight to coordinating your next piece.',
  'intro.note':
    'No rush and no cold forms: just a thoughtful conversation from the very first line.',
  'intro.enterStudio': 'Enter studio',
  'intro.imArtist': 'I am an artist',
  'intro.figureCaption': 'Drawing desk & card reading',
  'intro.figureMeta': '4 cards',
  'intro.deskAlt': 'Work desk and sketches at {brand} studio',
  'intro.cardBackAlt': 'Back of the {brand} deck',
  'intro.cardZeroAlt': 'The Treatise of the Line',
  'intro.cardMirrorAlt': 'Mirror Card',

  // Loading & tone messages
  'tone.saved': 'Sealed.',
  'tone.genericError': 'Something went wrong. Please try again.',
  'tone.loading': 'Preparing the stencil...',
  'tone.noData': 'The deck is empty.',
  'tone.success': 'Done.',
  'welcome.greeting0': 'Preparing the stencil...',
  'welcome.greeting1': 'Mixing inks...',
  'welcome.greeting2': 'Aligning needles...',
  'welcome.greeting3': 'Cleaning the desk...',
  'welcome.greeting4': 'The studio is ready.',
  'loading.msg0': 'Preparing the stencil...',
  'loading.msg1': 'Mixing inks...',
  'loading.msg2': 'Aligning needles...',
  'loading.msg3': 'Cleaning the desk...',
  'loading.msg4': 'Prepping the skin...',
  'loading.msg5': 'The deck is ready.',
  'lazy.loadingView': 'Loading view...',
  'lazy.loadingDetail': 'Preparing the requested module...',
  'lazy.loadingCard': 'Loading section...',
  'lazy.loadingForm': 'Loading portal...',

  // Legal pages
  'legal.backToStudio': 'Back to studio',
  'legal.documentTag': 'Informational document · {brand}',
  'legal.privacyTitle': 'Privacy Policy',
  'legal.termsTitle': 'Terms of Service',
  'legal.lastUpdated': 'Last updated: {date}',
  'legal.readTerms': 'Read Terms of Service',
  'legal.readPrivacy': 'Read Privacy Policy',
  'legal.viewTerms': 'View Terms of Service',
  'legal.viewPrivacy': 'View Privacy Policy',

  // Error Boundary
  'errorBoundary.title': 'An error occurred in the application',
  'errorBoundary.unexpected': 'An unexpected error has occurred.',
  'errorBoundary.operation': 'Operation',
  'errorBoundary.unknown': 'unknown',
  'errorBoundary.reload': 'Reload application',

  // Auth Gate
  'auth.privateAccess': 'Private access · Studio & Artists',
  'auth.studioCardTitle': 'Studio',
  'auth.studioCardDesc': 'Owner email + optional 2-step verification.',
  'auth.artistCardTitle': 'Artist',
  'auth.artistCardDesc': 'Direct access to your own isolated schedule.',
  'auth.tabGoogle': 'Google',
  'auth.tabEmail': 'Email & password',
  'auth.googleDescPrefix':
    'The system checks your email in the database and automatically opens your ',
  'auth.googleDescMid': ' account or your individual ',
  'auth.signInGoogle': 'Sign in with Google',
  'auth.connecting': 'Connecting...',
  'auth.emailPlaceholder': 'artist@email.com',
  'auth.passwordPlaceholder': 'At least 6 characters',
  'auth.processing': 'Processing...',
  'auth.signIn': 'Sign in',
  'auth.createAndVerify': 'Create & verify email',
  'auth.sendResetLink': 'Send password reset link',
  'auth.createAccountLink': 'Create account with email',
  'auth.forgotPasswordLink': 'Forgot password',
  'auth.haveAccountLink': 'I have an account · Sign in',
  'auth.clientNote':
    'Are you a client? You do not need to sign in here: use the invitation link sent by your artist.',
  'auth.iVerifiedEmail': 'I verified my email',
  'auth.resendLink': 'Resend link',
  'auth.sending': 'Sending...',
  'auth.useAnotherAccount': 'Use another account',
  'auth.unauthorizedHintPrefix':
    'If you are a studio artist, send your email to the owner so they can add you under ',
  'auth.unauthorizedHintRole': 'Artists & roles',
  'auth.unauthorizedHintSuffix': ' (no need to create another account):',
  'auth.twoStepTitle': '2-step verification',
  'auth.twoStepSub': 'Studio Account · {email}',
  'auth.twoStepDescPrefix': 'Your email is verified as ',
  'auth.twoStepOwnerRole': 'Studio Owner',
  'auth.twoStepDescSuffix':
    '. Enter your studio security PIN to open the main dashboard.',
  'auth.twoStepLabel': 'Studio security PIN',
  'auth.twoStepPlaceholder': 'Enter your 2-step security PIN',
  'auth.twoStepUnlock': 'Unlock studio account',
  'auth.twoStepVerifying': 'Verifying...',
  'auth.signOutAndSwitch': 'Sign out and switch account',
  'auth.err.invalidCredential': 'Incorrect email or password.',
  'auth.err.emailInUse':
    'That email already has an account. Sign in with your password or with Google.',
  'auth.err.weakPassword': 'Password must be at least 6 characters.',
  'auth.err.invalidEmail': 'Please enter a valid email address.',
  'auth.err.operationNotAllowed':
    'Email/password sign-in is not yet enabled in Firebase Authentication. Use Google or enable it in the console.',
  'auth.err.tooManyRequests':
    'Too many consecutive attempts. Please wait a moment and try again.',
  'auth.err.popupClosed':
    'You closed the sign-in window before completing authentication.',
  'auth.err.generic':
    'We could not complete sign-in. Check your details or use your authorized Google account.',
  'auth.err.emailNotVerified':
    'Your email address is not verified yet. Open the link we sent to your inbox and click "I verified my email".',
  'auth.err.inactive':
    'This team account is temporarily deactivated. Contact the studio owner to reactivate it.',
  'auth.err.notAuthorized':
    'This email is not yet registered or authorized as a studio or artist account.',
  'auth.err.reloadCheckFailed':
    'We could not check your email verification status. Please try again.',
  'auth.err.pinRequired': 'Enter the studio security PIN.',
  'auth.err.pinWrong': 'Incorrect security PIN.',
  'auth.msg.resetSent':
    'We sent a password reset link. Check your inbox or spam folder.',
  'auth.msg.accountCreated':
    'Account created. We sent a verification link to your email to finish setup.',
  'auth.msg.verificationResent':
    'Verification email resent. Please check your inbox.',

  // Navigation & views (App.tsx)
  'nav.group.daily': 'Day to day',
  'nav.group.clientsSessions': 'Clients & sessions',
  'nav.group.moneyOps': 'Finance & operations',
  'nav.group.system': 'System',
  'nav.group.essential': 'Essential',
  'nav.group.more': 'More',
  'nav.hoy': 'Today',
  'nav.agenda': 'Schedule',
  'nav.recordatorios': 'Reminders',
  'nav.clientes': 'Clients',
  'nav.sesiones': 'Sessions',
  'nav.recurrentes': 'Returning clients',
  'nav.seguimiento': 'Follow-up',
  'nav.diagnostico': 'Author Card',
  'nav.finanzas': 'Finances',
  'nav.inventario': 'Inventory',
  'nav.estadisticas': 'Analytics',
  'nav.artistas': 'Artists',
  'nav.integraciones': 'Integrations',
  'nav.consultas': 'Services & inquiries',
  'nav.perfil': 'Studio profile',
  'nav.errores': 'Error log',
  'nav.manual': 'Manual',
  'nav.backup': 'Backup',
  'nav.simplifiedMode': 'Simplified mode',
  'nav.tutorial': 'Tutorial',
  'nav.openMenu': 'Open menu',
  'nav.closeMenu': 'Close menu',
  'nav.goDashboard': 'Go to main dashboard',
  'nav.viewPublicPortal': 'View public portal',
  'nav.signOut': 'Sign out',

  'viewTitle.hoy': 'Today · Daily dashboard',
  'viewTitle.agenda': 'Schedule',
  'viewTitle.recordatorios': 'Reminders',
  'viewTitle.clientes': 'Clients',
  'viewTitle.recurrentes': 'Returning clients',
  'viewTitle.sesiones': 'Sessions',
  'viewTitle.seguimiento': 'Follow-up',
  'viewTitle.finanzas': 'Finances',
  'viewTitle.inventario': 'Inventory',
  'viewTitle.diagnostico': 'Diagnosis · Author Card',
  'viewTitle.integraciones': 'Integrations',
  'viewTitle.estadisticas': 'Analytics',
  'viewTitle.consultas': 'Services & inquiries',
  'viewTitle.perfil': 'Studio profile',
  'viewTitle.artistas': 'Artists & roles',
  'viewTitle.manual': 'Procedure manual',
  'viewTitle.backup': 'Data backup',
  'viewTitle.errores': 'Error log',

  // Diagnostico view
  'diagnostico.empty':
    'There are no sessions yet to generate an Author Card.',
  'diagnostico.goToSessions': 'Go to Sessions',
  'diagnostico.selectLabel': 'Select a session to view its Author Card',
  'diagnostico.selectAria': 'Select session for Author Card',
  'diagnostico.undefinedArchetype': 'Undefined',

  // Mi Cita
  'miCita.title': 'My appointment — View or reschedule',
  'miCita.subtitle':
    'Enter your session ID and your 6-character appointment code to view your booking or change the date.',
  'miCita.sessionIdLabel': 'Session ID *',
  'miCita.sessionIdPlaceholder': 'e.g. SES-0001',
  'miCita.sessionIdHelp':
    'You can find it on your confirmation screen. If you do not have it, check your confirmation or contact the studio.',
  'miCita.codeLabel': 'Appointment code *',
  'miCita.codePlaceholder': 'e.g. A1B2C3',
  'miCita.searchBtn': 'Look up my appointment',
  'miCita.searching': 'Searching...',
  'miCita.notFound':
    'We could not find an appointment with those details. Please check your session ID and appointment code.',
  'miCita.errInvalidSessionId':
    'Enter a valid session ID (e.g. SES-0001).',
  'miCita.errInvalidCode':
    'Enter your 6-character appointment code (uppercase letters and numbers).',
  'miCita.errPermission':
    'This appointment requires studio review. Please contact the studio to reschedule.',
  'miCita.cancelModalTitle': 'Do you want to cancel your appointment?',
  'miCita.cancelBack': 'Go back',
  'miCita.cancelEmailSubject': 'Cancellation request — {sessionId}',
  'miCita.cancelMessage':
    'Hello {brand}, I would like to request the cancellation of my appointment {sessionId} (code {code}, date {date}).',
  'miCita.dateTbd': 'to be scheduled',

  // Consulta de Servicios (Public)
  'servicios.backToStart': 'Back to home',
  'servicios.title': 'Browse services',
  'servicios.sendInquiry': 'Send inquiry',
  'servicios.closeForm': 'Close form',
  'servicios.formTitle': 'Send an inquiry to the studio',
  'servicios.errNameRequired': 'Please enter your name so we can reply.',
  'servicios.errEmailInvalid': 'Please enter a valid email address.',
  'servicios.errMessageRequired':
    'Tell us which service, promo, or tattoo idea you want to ask about.',
  'servicios.noServices':
    'There are currently no active promotions or services in this category.',
  'servicios.featuredPromo': 'Featured offer',
  'servicios.spotsLeft': '{available} of {total} spots left',
  'servicios.spotsLeftSingle': '{available} spot left',
  'servicios.expiresOn': 'Valid until {date}',

  // Revelation — Available services (Task A)
  'revelacion.servicesTitle': 'Services available for you',
  'revelacion.servicesSubtitle':
    'Active studio promotions and openings ready to complement your archetype.',
  'revelacion.servicesViewAll': 'View all services',
  'revelacion.servicesLoading': 'Loading available services...',
  'revelacion.servicesEmpty':
    'We will have services available soon. Please check back.',
  'revelacion.servicesLoadError':
    'We could not load services right now.',
  'revelacion.servicesSpotsMany': '{count} spots left',
  'revelacion.servicesSpotsOne': '1 spot left',
  'revelacion.servicesExpiresOn': 'Expires on {date}',
  'revelacion.servicesInterested': 'I’m interested',
  'revelacion.servicesSending': 'Sending...',
  'revelacion.servicesSentButton': 'Inquiry sent',
  'revelacion.servicesBook': 'I want to book',
  'revelacion.servicesSentMessage':
    'Your inquiry has been sent. The studio will contact you soon.',
  'revelacion.servicesErrorSend':
    'We could not send your inquiry. Please try again.',
  'revelacion.servicesPromptTitle': 'Enter your details to send your inquiry',
  'revelacion.servicesPromptSubtitle':
    'The studio will reach out about {title}.',
  'revelacion.servicesPromptName': 'Your name',
  'revelacion.servicesPromptEmail': 'Your email address',
  'revelacion.servicesPromptSubmit': 'Send inquiry',
  'revelacion.servicesPromptCancel': 'Cancel',
  'revelacion.servicesPromptErrorName': 'Please enter your name so we can reach you.',
  'revelacion.servicesPromptErrorEmail': 'Please enter a valid email address.',
  'revelacion.servicesPrefillMessage':
    'Hi, I am interested in the {nombre} service ({categoria}). My archetype is {arquetipo}. Can we coordinate?',

  // Categories panel
  'categorias.title': 'Studio categories',
  'categorias.subtitle':
    'Manage your studio’s categorias_servicio collection. Active categories appear on the public portal and in the service editor.',
  'categorias.activeCount': '{active}/{total} active',
  'categorias.defaultNotice':
    'You are viewing the 4 default categories. When you create, rename, reorder, or toggle a category, your own categories will be saved to Firestore.',
  'categorias.saveDefaultAsOwn': 'Save defaults as my own',
  'categorias.newLabel': 'New category name',
  'categorias.newPlaceholder':
    'New category (e.g. Seasonal flash, Blackwork, Workshops...)',
  'categorias.createBtn': 'Create category',
  'categorias.serviceSingle': 'service',
  'categorias.servicePlural': 'services',
  'categorias.moveUp': 'Move category up',
  'categorias.moveDown': 'Move category down',
  'categorias.deleteHint':
    'You can only delete a category when it has no associated services. To temporarily hide a category with services, toggle Active / Hidden.',
  'categorias.savedInitial':
    'Your categories are now saved in Firestore. You can rename, reorder, or add new ones.',
  'categorias.created': 'Category "{name}" created in Firestore.',
  'categorias.renamed': 'Category renamed to "{name}".',
  'categorias.orderUpdated': 'Category order updated.',
  'categorias.deleted': 'Category "{name}" deleted.',
  'categorias.errEmpty': 'Category name cannot be empty.',
  'categorias.errMax': 'You can have up to {max} categories per studio.',
  'categorias.errMinOne': 'At least one category must exist.',
  'categorias.errHasServices':
    'You cannot delete "{name}" because it has {count} {noun}. Reassign them first in the editor.',

  // Emails & WhatsApp templates
  'email.archetypeSubject': 'Your archetype at {brand}: {archetype}',
  'email.archetypeGreeting': 'Hello {name},',
  'email.archetypeIntro': 'Here is the result of your reading at {studio}:',
  'email.archetypeLabel': '• Archetype: {value}',
  'email.styleLabel': '• Recommended style: {value}',
  'email.sizeLabel': '• Suggested size: {value}',
  'email.archetypeClosing':
    'Whenever you are ready to schedule your date or talk through your idea, reach out to us:',
  'email.cedulaSubject': 'Your Author Card — {studio}',
  'email.cedulaGreeting': 'Hello {name},',
  'email.cedulaGreetingAnon': 'Hello,',
  'email.cedulaIntro':
    'I am sharing your Author Card from {studio} (attached to this email).',
  'email.sessionLabel': '• Session: {value}',
  'email.dateLabel': '• Date: {value}',
  'email.appointmentLink': 'You can check your appointment details here: {url}',
  'email.appointmentCode': 'Appointment code: {code}',
  'email.cedulaClosing': 'Feel free to reply with any questions or adjustments.',
  'email.schedulePrefix': 'Hours: {hours}',
  'email.inquiryReplySubject': 'Reply to your inquiry — {studio}',
  'email.exportSubjectQuote': 'Appointment request {brand}',
  'email.exportSubjectUpdate': 'Appointment update {brand}',
  'email.exportSubjectArchetype': 'Archetype {brand}',
  'email.notDefined': 'Undefined',
  'email.ritualResult': 'Reading result',
  'email.noPhoneWhatsapp': 'This client does not have a phone number on file.',
  'email.teamFallback': 'the team',
  'email.clientFallback': 'client',
  'email.tbdDate': 'to be confirmed',
  'email.tbdTime': 'time to be confirmed',
  'email.tbdZone': 'to be defined',
  'email.pendingStatus': 'Pending',
  'email.pendingLink': 'link pending',
  'email.noCode': 'no code',

  // Public portal main headings / buttons
  'public.studioEyebrow': 'Tattoo studio',
  'public.startRitual': 'Start card reading',
  'public.exploreServices': 'Browse services & promos',
  'public.checkMyAppointment': 'Check my appointment',

  // FAQ (public & artist panel)
  'faq.loading': 'Loading frequently asked questions...',
  'faq.public.title': 'Frequently asked questions',
  'faq.public.subtitle':
    'Find clear answers about booking, preparation, aftercare, and your studio experience.',
  'faq.public.searchLabel': 'Search frequently asked questions',
  'faq.public.searchPlaceholder': 'Search by keyword (pain, deposit, aftercare...)',
  'faq.public.clearSearch': 'Clear search',
  'faq.public.filterLabel': 'Filter by category',
  'faq.public.allCategories': 'All',
  'faq.public.noResults': 'No questions matched your search.',
  'faq.public.resetFilters': 'Show all',
  'faq.panel.eyebrow': 'Public portal · Blog / FAQ',
  'faq.panel.title': 'Frequently asked questions',
  'faq.panel.subtitle':
    'Manage questions shown on the public FAQ page. Reorder, hide, or load a starter template for your vertical.',
  'faq.panel.newQuestion': 'New question',
  'faq.panel.templateTitle': 'Quick template by vertical',
  'faq.panel.loadTemplate': 'Load template',
  'faq.panel.editTitle': 'Edit question',
  'faq.panel.createTitle': 'New FAQ entry',
  'faq.panel.fieldQuestion': 'Question',
  'faq.panel.fieldAnswer': 'Answer',
  'faq.panel.fieldCategory': 'Category (optional)',
  'faq.panel.fieldActive': 'Visible on public portal',
  'faq.panel.placeholderQuestion': 'E.g. How long does a tattoo take to heal?',
  'faq.panel.placeholderAnswer': 'Write a clear, helpful answer for your clients...',
  'faq.panel.placeholderCategory': 'E.g. Aftercare, Booking & payments, Preparation',
  'faq.panel.saveChanges': 'Save changes',
  'faq.panel.createButton': 'Create question',
  'faq.panel.emptyTitle': 'No custom questions published yet.',
  'faq.panel.emptySubtitle':
    'Create your first question or load a starter template for your vertical to get started quickly.',
  'faq.panel.statusActive': 'Visible',
  'faq.panel.statusHidden': 'Hidden',
  'faq.panel.moveUp': 'Move up',
  'faq.panel.moveDown': 'Move down',
  'faq.panel.hide': 'Hide',
  'faq.panel.show': 'Show',
  'faq.panel.edit': 'Edit',
  'faq.panel.delete': 'Delete',
  'faq.panel.deleteConfirmTitle': 'Delete this question?',
  'faq.panel.created': 'Question created.',
  'faq.panel.updated': 'Question updated.',
  'faq.panel.activated': 'Question is now visible publicly.',
  'faq.panel.deactivated': 'Question hidden from public portal.',
  'faq.panel.reordered': 'Order updated.',
  'faq.panel.deleted': 'Question deleted.',
  'faq.panel.templateLoaded': 'Template loaded.',
  'faq.panel.requiredError': 'Please fill in both the question and answer.',
  'faq.panel.loadError': 'Could not load frequently asked questions.',
  'faq.panel.saveError': 'Could not save changes. Please try again.',
  'faq.panel.deleteError': 'Could not delete this question.',
  'faq.panel.templateError': 'Could not load the selected template.',

  // Client flow phases, session mode & material variance
  'flujo.resumenTitulo': 'Flow summary',
  'flujo.resumenSubtitulo': 'Suggested next steps without clutter.',
  'flujo.resumenCompleto': 'Everything is up to date for this client.',
  'flujo.fasesTitulo': 'Client phases',
  'flujo.fase.ritual': 'Ritual phase',
  'flujo.fase.diseno': 'Design phase',
  'flujo.fase.consulta': 'Consultation phase',
  'flujo.fase.sesion': 'Session phase',
  'flujo.estado.completada': 'Completed',
  'flujo.estado.en_proceso': 'In progress',
  'flujo.estado.pendiente': 'Pending',
  'flujo.btn.completar': 'Complete',
  'flujo.btn.revisar': 'Review',
  'flujo.btn.empezar': 'Start',
  'flujo.btn.abrir': 'Open session',
  'flujo.sesionesTitulo': 'Client sessions',
  'flujo.sesionesVacio': 'This client has no sessions yet.',
  'flujo.sesionesMostrar': 'Show sessions',
  'flujo.sesionesOcultar': 'Hide sessions',
  'flujo.faltan': 'Missing: {items}',
  'flujo.fichaMostrar': 'Show full profile',
  'flujo.fichaOcultar': 'Hide full profile',
  'flujo.hoyBanner': 'Today you have {nombre}’s session',
  'flujo.btn.empezarSesion': 'Start session',
  'flujo.btn.continuarSesion': 'Continue / Close session',
  'flujo.modo.titulo': 'Session mode',
  'flujo.modo.iniciada': 'Started',
  'flujo.modo.transcurrido': 'Elapsed time',
  'flujo.modo.cerrarBtn': 'Close session',
  'flujo.modo.pasoMateriales': 'Which materials did you use?',
  'flujo.modo.pasoDiseno': 'How did the design turn out?',
  'flujo.modo.pasoRetoque': 'Does it need a touch-up?',
  'flujo.modo.pasoNota': 'Any note for the client?',
  'flujo.modo.aprobado': 'Approved',
  'flujo.modo.pendienteRetoque': 'Pending touch-up',
  'flujo.modo.si': 'Yes',
  'flujo.modo.no': 'No',
  'flujo.modo.prellenarReceta': 'Prefill from recipe',
  'flujo.modo.prellenarPlaneado': 'Use planned materials',
  'flujo.modo.notaPlaceholder': 'Aftercare instructions, next step, or reminder...',
  'flujo.modo.confirmarCierre': 'Finish and save',
  'flujo.modo.guardando': 'Saving...',
  'flujo.modo.siguiente': 'Next',
  'flujo.modo.atras': 'Back',
  'flujo.modo.cerradoOk': 'Session finished and your status returned to available.',
  'flujo.merma.planeadoTitulo': 'Planned materials',
  'flujo.merma.resumen': 'Planned materials: {planeado}, Used materials: {usado}, Variance: {merma}',
  'flujo.merma.colItem': 'Item',
  'flujo.merma.colPlaneado': 'Planned',
  'flujo.merma.colUsado': 'Used',
  'flujo.merma.colMerma': 'Variance',
  'flujo.merma.vacioPlaneado': 'No planned materials yet for this session.',
};

export const translations: Record<Locale, Record<TranslationKey, string>> = {
  es: ES_MESSAGES,
  en: EN_MESSAGES,
};

export function getLegalContent(locale: Locale): LegalLocalizedContent {
  if (locale === 'en') {
    const short = BRAND_CONFIG.nombreCorto;
    const full = BRAND_CONFIG.nombreCompleto;
    const studio = BRAND_CONFIG.nombreEstudio;
    const contact = BRAND_CONFIG.correoContacto;
    return {
      documentTag: `Informational document · ${short}`,
      privacyTitle: 'Privacy Policy',
      termsTitle: 'Terms of Service',
      privacySubtitle:
        'Unrushed and transparent: here we explain what data this app handles, how it is protected, and how you stay in control.',
      termsSubtitle: `A simple and transparent agreement governing the use of this informational tool from ${full}.`,
      lastUpdated: 'December 2026',
      privacySections: [
        {
          titulo: '1. What data the app collects',
          parrafos: [
            'You can explore the four-card reading and check your archetype without creating an account or signing in. Depending on how you use the app, the only data that may be recorded is:',
          ],
          lista: [
            {
              etiqueta: 'Local history and preferences:',
              detalle:
                'reading progress, four-card results, and interface preferences stored only in your browser via localStorage.',
            },
            {
              etiqueta: 'Optional email or contact details:',
              detalle:
                'only if you choose to provide them to validate a request or coordinate an appointment with the studio.',
            },
            {
              etiqueta: 'Inquiry or tattoo piece details:',
              detalle:
                'body placement, rough idea, or tentative date voluntarily shared to prepare your session.',
            },
          ],
        },
        {
          titulo: '2. How this data is used',
          parrafos: [
            `Information is used exclusively to keep the experience calm and seamless: displaying your archetype result, allowing you to download your Author Card image, remembering your progress on your own device, and—when expressly requested—helping coordinate your appointment with ${short}.`,
          ],
        },
        {
          titulo: '3. We do not share your data with third parties',
          parrafos: [
            `${short} does not sell, rent, or transfer your email address, local history, or inquiry details to third parties for commercial, profiling, or advertising purposes. Links to social networks or messaging apps (such as WhatsApp or Instagram) open only when you choose to click them.`,
          ],
        },
        {
          titulo: '4. Control and deletion of your data',
          parrafos: [
            'You can clear your local history and preferences at any time by deleting site data from your browser settings. If you ever submitted your email for a request and want it updated or deleted, you may contact the studio owner directly.',
          ],
        },
        {
          titulo: '5. Data controller contact',
          parrafos: [],
          contactoCorreo: {
            prefijo: `For questions about privacy, data handling, or deletion requests, please email the controller of ${full} at: `,
            asunto: `Privacy - ${short} Studio`,
          },
        },
      ],
      termsSections: [
        {
          titulo: '1. Purpose of the application',
          parrafos: [
            `${full} provides this web application as a management, creative guidance, and preparation tool for people interested in getting tattooed. It is not a social network and its core experience can be used without creating an account.`,
          ],
        },
        {
          titulo: '2. Use at your own responsibility',
          parrafos: [
            'By browsing the app, completing the four-card reading, downloading cards, or submitting a contact request, you agree to do so at your own discretion and to provide accurate information whenever you choose to share it.',
          ],
        },
        {
          titulo: '3. Strictly informational content',
          parrafos: [
            'All content shown on the platform—including archetype results, suggested styles, estimated size or session ranges, literary quotes, and cultural references—is purely informational and orientative. It does not constitute psychological diagnosis, medical or dermatological advice, or a final price quote.',
          ],
        },
        {
          titulo: '4. Appointment scheduling and conditions',
          parrafos: [
            `Tentative dates, ideas, and estimates recorded in the app remain subject to direct confirmation with the artist or ${short} studio. Final terms for design, biosafety, deposit, and rescheduling are agreed directly between both parties prior to the tattoo session.`,
          ],
        },
        {
          titulo: '5. Identity and intellectual property',
          parrafos: [
            `The name ${short}, its emblem, the four-card deck, illustrations, and platform copy belong to the studio. You may freely save and share your personal archetype card crediting the studio, but reproducing or reselling the system commercially without permission is not allowed.`,
          ],
        },
        {
          titulo: '6. Changes and contact',
          parrafos: [],
          contactoCorreo: {
            prefijo:
              'These terms may be updated over time to reflect service improvements. If you have any questions about their scope, please email ',
            asunto: `Terms - ${short} Studio`,
          },
        },
      ],
      formConsent: `I authorize ${studio} to collect and process my personal data (name, email, phone, ID number, age, gender, biosafety information, and tattoo references) solely to manage my appointment, track the project, and keep a historical session record. Data is stored in a secure database with access restricted to studio staff and is not shared with third parties without my express consent. I may request access, correction, or deletion of my data at any time by writing to ${contact}. By checking this box, I confirm that I have read and accept this policy.`,
    };
  }

  return {
    documentTag: `Documento informativo · ${BRAND_CONFIG.nombreCorto}`,
    privacyTitle: 'Política de Privacidad',
    termsTitle: 'Términos de Servicio',
    privacySubtitle: BRAND_CONFIG.legal.privacidadSubtitulo,
    termsSubtitle: BRAND_CONFIG.legal.terminosSubtitulo,
    lastUpdated: BRAND_CONFIG.legal.fechaActualizacion,
    privacySections: BRAND_CONFIG.legal.privacidadSecciones,
    termsSections: BRAND_CONFIG.legal.terminosSecciones,
    formConsent: BRAND_CONFIG.legal.consentimientoFormulario,
  };
}

export function getLoadingMessages(locale: Locale): readonly string[] {
  if (locale === 'en') {
    return [
      EN_MESSAGES['loading.msg0'],
      EN_MESSAGES['loading.msg1'],
      EN_MESSAGES['loading.msg2'],
      EN_MESSAGES['loading.msg3'],
      EN_MESSAGES['loading.msg4'],
      EN_MESSAGES['loading.msg5'],
    ];
  }
  return BRAND_CONFIG.bienvenida.mensajesCarga;
}

export function getWelcomeGreetings(locale: Locale): readonly string[] {
  if (locale === 'en') {
    return [
      EN_MESSAGES['welcome.greeting0'],
      EN_MESSAGES['welcome.greeting1'],
      EN_MESSAGES['welcome.greeting2'],
      EN_MESSAGES['welcome.greeting3'],
      EN_MESSAGES['welcome.greeting4'],
    ];
  }
  return BRAND_CONFIG.bienvenida.saludos;
}

export function formatTemplate(
  template: string,
  vars?: Record<string, string | number>,
): string {
  if (!vars) return template;
  let result = template;
  for (const [key, value] of Object.entries(vars)) {
    result = result.split(`{${key}}`).join(String(value));
  }
  return result;
}
