import type { AuditoriaCase } from './types'

/* CENTRO DE ESTUDIOS DE POSGRADO · F63 · CID 176567 — 30 nov 2026
   ───────────────────────────────────────────────────────────────────────
   El reporte entregado analiza llamadas y está bien medido: sus cifras se
   reconstruyen de su propia rejilla (`scripts/concilia-auditoria-posgrado.py`,
   10 roturas probadas). Lo que el reporte NO podía ver es el estado
   comercial, y es lo que cambia la conversación: el GRC trae la cuenta en
   «Churn confirmado» con MRR final $0.

   ESO NO LA DA DE BAJA, y este expediente no la da. `verificacion` dice
   «sigue_viva» y `cuentas.estado` es `en_riesgo`, no `hibernacion`. Un
   expediente documenta un riesgo; una baja la autoriza dirección y se hace
   pasando a Dormida. [[polak-grupo-no-es-churn]]

   EL ORDEN DE `hallazgos` ES UNA DECISIÓN, NO ESTILO: Atlas recibe los
   CUATRO primeros recortados a 180 caracteres y la actividad del asesor los
   TRES primeros enteros. Por eso el estado comercial va primero: es lo que
   Dan tiene que saber antes de marcar. */

export const CENTRO_ESTUDIOS_POSGRADO: AuditoriaCase = {
  id:     'centro-estudios-posgrado',
  asesor: 'Dan',

  nombre:               'Centro de Estudios de Posgrado',
  sector:               'Educación · Universidad a distancia (giro de fuentes públicas, no de la ficha)',
  fecha_periodo:        '2 ene – 17 nov 2026',
  fecha_auditoria:      'Nov 2026',
  tipo_cliente:         'AAA · CID 176567 · F63 · MRR institucional $0 (GRC: Churn confirmado) · ficha $7,417',
  descripcion_contexto: 'Auditoría de llamadas · 434 entrantes y 8,533 salientes en tres números (CDMX, Puebla, Cancún) · 22.8% de atención · el GRC la trae en Churn confirmado',
  estado:               'en_riesgo',
  clasificacion:        'CONFIDENCIAL',
  version:              '1.0',

  /* ── KPIs ─────────────────────────────────────────────────────── */
  kpis: [
    { label: 'Entrantes atendidas',          value: '22.8%',   color: '#ef4444' },
    { label: 'No llegó a una persona',       value: '77%',     color: '#f59e0b' },
    { label: 'Caída de salientes ene→oct',   value: '−98%',    color: '#6366f1' },
    { label: 'Uso pico del plan (enero)',    value: '25%',     color: '#22c55e' },
  ],

  /* ── Resumen ejecutivo ────────────────────────────────────────── */
  resumen_ejecutivo: 'Centro de Estudios de Posgrado (CID 176567, F63), cliente desde el 18 de junio de 2021. El análisis de llamadas del 2 de enero al 17 de noviembre de 2026 —434 entrantes y 8,533 salientes en tres números: CDMX, Puebla y Cancún— encuentra que de cada diez llamadas que le entran, casi ocho no las atiende nadie: 99 atendidas de 434, el 22.8%. Y siete de cada diez de quienes llaman son números a los que su propio equipo ya había marcado antes: son prospectos devolviendo la llamada, no desconocidos.\n\nEl reporte de llamadas está bien medido y sus cifras se reconstruyen una a una de su propia rejilla. Pero hay algo que ese reporte no podía ver, y es lo que cambia la conversación: en el corte vigente del Gross Revenue esta cuenta aparece con MRR inicial $8,875 y MRR final $0, movimiento «Churn confirmado», con 11 facturas en 12 meses. El propio reporte lo rozó sin resolverlo —anotó «Factura mensual $0» como un dato por confirmar—; ese $0 no era un dato faltante, era el dato.\n\nLa cuenta NO está dada de baja: la verificación de cartera dice «sigue viva» y su estado es «en riesgo», no «dormida». Pero cualquier propuesta de ajuste de plan parte de ahí y no de los $7,417 que muestra la ficha.\n\nA eso se suma lo que la ficha venía diciendo desde octubre y el reporte no menciona: cinco alertas abiertas desde el 6 de octubre, una de ellas crítica por «nunca contactada» —cero contactos por un canal real en toda la relación—, y una actividad asignada que venció el 9 de octubre sin cerrarse.',

  resultado_positivo: 'Hay una ventana que demuestra que el canal sí funciona cuando se trabaja: en enero el equipo marcó 3,345 llamadas con siete usuarios y la línea sostuvo el volumen sin problema técnico. El pico de demanda entrante existe y está fechado —las semanas del 16 y 23 de marzo trajeron 135 llamadas—, lo que significa que la demanda no es el problema. Y la estructura de la pérdida es diagnosticable, no difusa: el 55% del abandono en horario hábil ocurre en el menú, y el 74% de lo que entra fuera de horario se pierde sin buzón. Las dos cosas son de configuración, y las dos se arreglan sin comprar nada.',

  hallazgos: [
    'El GRC trae esta cuenta en «Churn confirmado» con MRR final $0. No está dada de baja —cartera la verificó «sigue viva»— pero nada se propone partiendo de los $7,417 de la ficha.',
    'De cada diez llamadas que le entran, casi ocho no las atiende nadie: 99 de 434 (22.8%). Y siete de cada diez vienen de números que su propio equipo ya había marcado.',
    'Nunca se registró un seguimiento ni una reunión. Cinco alertas abiertas desde el 6 de octubre, una crítica por «nunca contactada», y una actividad que venció el 9 de octubre.',
    'El 35% de las entrantes llega fuera de horario y el 74% de esas se pierde sin buzón. Entre las 18 y las 21 h entraron 94 llamadas y ninguna fue atendida.',
    'El menú es la fuga principal en horario hábil: de las 283 llamadas que entraron de lunes a viernes entre 9 y 18 h, 157 se quedaron en el menú, 95 se atendieron y 31 se perdieron. No falta gente contestando: la llamada no llega a una extensión.',
    'Puebla es el número más roto: 191 entrantes y 19 atendidas, el 10%. 116 de esas llamadas vienen de números a los que nadie de la cuenta había marcado —demanda nueva que no se captura— y un solo número llamó 23 veces entre el 17 y el 24 de marzo sin que nadie lo atendiera ni lo devolviera.',
    'La devolución existe pero llega tarde y a pocos: de 335 entrantes no atendidas, 121 recibieron después una llamada al mismo número (36%) y solo 60 dentro de las primeras 24 horas (18%). La mediana va de 21 horas tras un abandono en menú a 59 tras un buzón.',
    '766 llamadas salientes salieron sin número presentado y ninguna conectó, mientras las demás conectan el 46%. Se concentran en Mayra (372) y Carolina (339) entre enero y abril, y 6 de las 8 llamadas de noviembre van igual.',
    'La operación saliente se apagó: 3,345 llamadas en enero con siete usuarios, 52 en octubre con cuatro, 8 en noviembre con dos. Mayra, que hizo 3,598, dejó de marcar el 22 de julio; Carolina el 5 de octubre. El patrón sigue las ventanas de admisión.',
    'Nunca pasó del 25% de su plan de 7,500 minutos, y de mayo a octubre estuvo entre el 1% y el 5%. La alerta de uso bajo lo viene diciendo desde octubre: «nunca pasó del 6% de su plan en 5 meses».',
    'De las 99 llamadas atendidas solo 7 tienen encuesta, y 5 de esas son negativas (4 en la extensión de Daniela Ramírez, entre mayo y julio). La muestra es mínima y no permite concluir calidad, pero ninguna señal es buena.',
    'La ficha no tiene giro, ni servicio contratado, ni tamaño de empresa, ni un solo contacto capturado: el giro «universidad a distancia» viene de fuentes públicas. Hay además una señal histórica de «Dormida» en Zoho de noviembre de 2023, revisada el 28 sep 2026 y devuelta a Activas por no ser churn confirmado.',
    'Límites de este expediente: el panel reporta «143 sin contestar, 33%» contando solo «Perdida», mientras sumando menú y buzón son 335 (77%); el archivo da 138 minutos en octubre y el panel 241; la tabla de usuarios del reporte suma 8,531 de 8,533 salientes; y el párrafo que dice que las entrantes «solo se reparten a dos personas» cubre 96 de las 99. Todo va dicho dentro del documento.',
  ],

  /* ── Cronología ───────────────────────────────────────────────── */
  cronologia: [
    { fecha: '18 jun 2021',   responsable: '—',               evento: 'Alta del cliente. Cinco años de relación.', tipo: 'ok' },
    { fecha: 'Nov 2023',      responsable: 'Zoho',            evento: 'Señal de «Dormida» en Zoho. No es churn confirmado y quedará pendiente de resolver durante casi tres años.', tipo: 'problema' },
    { fecha: 'Ene–abr 2026',  responsable: 'Cliente',         evento: 'Campaña de admisión: 3,345 salientes en enero con siete usuarios, pico de 1,479 en la semana del 26 de enero.', tipo: 'ok' },
    { fecha: '16–24 mar 2026', responsable: 'Sistema',        evento: 'El pico de demanda entrante del año: 135 llamadas en dos semanas, 10 atendidas. Justo después del relevo de quien recibía.', tipo: 'problema' },
    { fecha: '22 jul 2026',   responsable: 'Cliente',         evento: 'Mayra, que había hecho 3,598 llamadas salientes, deja de marcar.', tipo: 'problema' },
    { fecha: '3 sep 2026',    responsable: 'Conciliación',    evento: 'Pasa a Dormida como limpieza de histórico, por la señal de Zoho de 2023.', tipo: 'neutral' },
    { fecha: '28 sep 2026',   responsable: 'Dirección',       evento: 'Devuelta a Activas: una solicitud de baja no ejecutada no basta para dar de baja. Se deja en «en riesgo» porque la señal existe.', tipo: 'pivote' },
    { fecha: '5 oct 2026',    responsable: 'Dan',             evento: 'Se le asigna la actividad de foco de riesgo por cuenta nunca tocada. Vencía el 9 de octubre y sigue pendiente.', tipo: 'problema' },
    { fecha: '6 oct 2026',    responsable: 'Sistema (GRC)',   evento: 'Abren cinco alertas: nunca contactada (crítica), sin radar, sin contactos, uso bajo y, el 13, ficha sin datos auditables.', tipo: 'problema' },
    { fecha: '5 oct 2026',    responsable: 'Cliente',         evento: 'Carolina deja de marcar. En octubre quedan 52 salientes; en noviembre, 8 con dos usuarios.', tipo: 'problema' },
    { fecha: '30 nov 2026',   responsable: 'Experiencia al Cliente', evento: 'Auditoría de llamadas y cruce con el GRC, que trae la cuenta en Churn confirmado con MRR final $0.', tipo: 'neutral' },
  ],

  /* ── Perfil del cliente ──────────────────────────────────────– */
  perfil_campos: [
    { label: 'Razón social',        value: 'Centro de Estudios de Posgrado' },
    { label: 'Giro',                value: 'Universidad a distancia — dato de fuentes públicas. La ficha NO tiene giro capturado' },
    { label: 'Estado en el GRC',    value: 'Churn confirmado · MRR inicial $8,875 → final $0 · 11 facturas en 12 meses · clasificación AAA' },
    { label: 'Verificación',        value: '«sigue viva», verificada por cartera. La cuenta NO está dada de baja; su estado es «en riesgo», no «dormida»' },
    { label: 'Facturación en ficha', value: '$7,417.02/mes. Zoho muestra $12,898 en dos subcuentas y «Factura mensual $0». La fuente institucional es el GRC' },
    { label: 'CID Zoho Desk',       value: '176567 · consecutivo F63' },
    { label: 'Antigüedad',          value: 'Cliente desde el 18 de junio de 2021' },
    { label: 'KAM Callpicker',      value: 'Dan' },
    { label: 'Health Score',        value: '55/100 — actividad 57, adopción 25, pago 100, relacional 50' },
    { label: 'Contactos capturados', value: 'Ninguno. El teléfono corporativo que usa el plan de acción se localizó por fuentes públicas, no está en la ficha' },
    { label: 'Números',             value: 'Tres: CDMX +52 55 9720 7294, Puebla +52 222 379 0611, Cancún +52 998 432 4978' },
    { label: 'Plan de minutos',     value: '7,500 min (5 extensiones × 1,500). Nunca pasó del 25%; entre el 1% y el 5% de mayo a octubre' },
    { label: 'Alertas abiertas',    value: '5 al 30 nov 2026: nunca contactada (crítica), sin radar, sin contactos, ficha sin datos auditables y uso bajo' },
    { label: 'Seguimientos y reuniones', value: 'Cero de los dos. Una actividad asignada el 5 oct, vencida el 9 oct, sigue pendiente' },
  ],

  necesidad_negocio: 'Es una universidad a distancia y su teléfono es el canal de captación: quien llama es casi siempre un prospecto devolviendo una llamada de admisiones. De los 263 números que marcaron, 206 habían recibido antes una llamada saliente de la cuenta, y de esas 301 llamadas solo 85 se atendieron. Cada llamada perdida no es un «tema de servicio», es una inscripción que se enfría. La necesidad real tiene tres partes, y ninguna exige comprar algo nuevo: que la devolución del prospecto llegue al asesor que lo llamó en vez de morir en el menú, que exista cobertura o buzón después de las 18 h y el fin de semana, y que la capacidad de recibir se planee por ventana de admisión en vez de pagar cinco extensiones parejas todo el año.',

  potencial_corto: [
    'Localizar al responsable de admisiones y agendar media hora: la cuenta no tiene un solo contacto capturado ni un seguimiento registrado en cinco años.',
    'Revisar con Soporte la regla de horario en Puebla y CDMX —112 perdidas sin buzón, 90 de ellas antes de las 9 o desde las 18 h—, la ruta de salida de las extensiones que marcan sin DID y el árbol del menú.',
    'Resolver el estado de facturación antes de proponer nada: el GRC dice MRR final $0 y Churn confirmado, la ficha dice $7,417 y Zoho $12,898 en dos subcuentas.',
    'Capturar giro, tamaño de empresa, servicio contratado y al menos un contacto: sin eso la alerta de «ficha sin datos auditables» no cierra y cualquier análisis siguiente es opinión.',
  ],
  potencial_largo: [
    'Rediseñar el menú para que la devolución del prospecto entre directo al asesor que marcó. Es la fuga principal en horario hábil y no cuesta producto.',
    'Buzón con aviso o IA de Voz fuera de horario y el sábado, donde hoy entran 151 llamadas y 112 se pierden sin dejar rastro.',
    'Callpicker Chat para una universidad a distancia que hoy no tiene ningún canal escrito.',
    'Calltracking por sede, para medir qué campaña genera las 116 llamadas nuevas de Puebla que nadie está capturando.',
    'Plan por temporada: confirmar extensiones realmente en uso y reasignar el sobrante, en vez de pagar 7,500 minutos para usar menos del 5%.',
  ],

  tacticas: [
    {
      nombre:      'Entrar por la inscripción, no por el servicio',
      descripcion: 'El dato que mueve a una universidad no es «22.8% de atención», es «siete de cada diez que le llaman son prospectos que ustedes ya habían marcado, y solo contestan a tres de cada diez».',
      impacto:     'Alto — convierte una métrica de telefonía en una de admisiones, que es de quien hay que conseguir la reunión.',
    },
    {
      nombre:      'El pico de marzo como prueba',
      descripcion: 'Las semanas del 16 y 23 de marzo trajeron 135 llamadas y se atendieron 10. Es la demostración más limpia de que la demanda existe y la línea no la sostiene.',
      impacto:     'Alto — una fecha concreta se discute mejor que un promedio anual.',
    },
    {
      nombre:      'Arreglar primero lo que no cuesta',
      descripcion: 'Horario, buzón y menú son configuración. Proponerlo antes que cualquier módulo da credibilidad y deja la conversación de producto para después.',
      impacto:     'Medio-Alto — en una cuenta sin contacto en cinco años, el primer movimiento tiene que ser servicio, no venta.',
    },
    {
      nombre:      'No prometer sobre el plan hasta cerrar la facturación',
      descripcion: 'Con el GRC en Churn confirmado y MRR $0, hablar de «plan ajustado sin bajar MRR» es hablar de una cifra que no sabemos cuál es. Primero se aclara, después se propone.',
      impacto:     'Alto — evita comprometer un ajuste sobre una base que puede no existir.',
    },
  ],

  senal_alarma: 'EL GRC TRAE LA CUENTA EN «CHURN CONFIRMADO» CON MRR FINAL $0, con 11 facturas en 12 meses. La verificación de cartera dice «sigue viva» y el estado es «en riesgo», así que NO está dada de baja y este expediente no la da — pero la cifra con la que se negocie no puede ser los $7,417 de la ficha sin resolver antes esa contradicción. A eso se suman cinco alertas abiertas desde el 6 de octubre, una crítica por cero contactos en cinco años de relación, una actividad vencida desde el 9 de octubre, una señal histórica de Dormida en Zoho de noviembre de 2023, y una operación saliente que pasó de 3,345 llamadas en enero a 8 en noviembre.',

  /* ── Problema Raíz ───────────────────────────────────────────── */
  problema_raiz: 'La llamada del prospecto no llega a nadie, y nadie la devuelve. El 77% de las entrantes no alcanza a una persona —el menú se come el 55% en horario hábil y fuera de horario el 74% se pierde sin buzón— y solo el 36% recibe después una devolución, con mediana de un día.',
  problema_raiz_detalle: 'Las dos mitades del problema son de configuración, no de personal. En horario hábil entran 283 llamadas y hay gente contestando —95 se atienden— pero 157 se quedan en el menú: la llamada no llega a una extensión. Fuera de horario entran 151 y 112 se pierden sin siquiera caer a un buzón, con 78 perdidas concentradas entre las 18 y las 21 h, que es justamente cuando el equipo sí está marcando (809 salientes de las 18 h en adelante). El prospecto recibe la llamada, la devuelve por la tarde y cae en el vacío. Encima, las entrantes solo se reparten entre dos extensiones, mientras el equipo que hace la campaña no recibe ninguna: el grupo de timbrado no incluye a quien hace el trabajo de admisiones. Nada de esto requiere comprar un módulo, y nada de esto se había mirado: la cuenta no tiene un solo seguimiento en cinco años.',

  flujo_real: [
    { fase: 'Campaña de admisión',   area: 'Admisiones',  accion: 'El equipo marca a los prospectos desde tres DIDs',          resultado: '8,533 salientes; 766 salen sin número presentado y ninguna conecta' },
    { fase: 'El prospecto devuelve', area: 'Recepción',   accion: 'La llamada entra al menú del número que vio',               resultado: 'En horario hábil, 157 de 283 se quedan ahí' },
    { fase: 'Fuera de horario',      area: 'Configuración', accion: 'No hay cobertura ni buzón después de las 18 h ni el fin de semana', resultado: '112 perdidas sin dejar rastro; 94 llamadas entre 18 y 21 h, ninguna atendida' },
    { fase: 'Tras la pérdida',       area: 'Proceso',     accion: 'La devolución es manual y esporádica',                      resultado: '121 de 335 devueltas (36%), solo 60 dentro de 24 h' },
    { fase: 'Relación comercial',    area: 'SAC',         accion: 'Ningún seguimiento registrado en cinco años',               resultado: '5 alertas abiertas y una actividad vencida desde el 9 de octubre' },
  ],
  comparativo: [
    { metrica: 'Atención de entrantes',          real: '22.8% (99 de 434)',    ideal: '>60% en horario hábil' },
    { metrica: 'Abandono en menú, horario hábil', real: '55% (157 de 283)',     ideal: '<15%' },
    { metrica: 'Perdidas sin buzón fuera de horario', real: '112',             ideal: '0 — todas al buzón' },
    { metrica: 'Devolución en el mismo día',     real: '18% (60 de 335)',      ideal: '>80%' },
    { metrica: 'Salientes sin DID presentado',   real: '766, 0% de conexión',  ideal: '0' },
    { metrica: 'Uso del plan de 7,500 minutos',  real: '1%–5% desde mayo',     ideal: '>80% o ajustar el plan' },
    { metrica: 'Seguimientos registrados',       real: '0 en cinco años',      ideal: 'Mensual' },
  ],

  plan_inmediato: [
    { accion: 'Llamar al teléfono corporativo localizado, identificar al responsable de admisiones u operación y agendar 30 minutos para presentar estos hallazgos', responsable: 'Dan', criterio: 'Sesión con fecha, hora, nombre y puesto registrada como seguimiento en la ficha, con este reporte anexado' },
    { accion: 'Resolver el estado de facturación: el GRC dice Churn confirmado y MRR final $0, la ficha $7,417 y Zoho $12,898 en dos subcuentas', responsable: 'Dan + Facturación', criterio: 'Una sola cifra de MRR, con su fuente, antes de hablar de plan con el cliente' },
    { accion: 'Revisar con Soporte la regla de horario en Puebla y CDMX, la ruta de salida de las extensiones que marcan «sin DID» y el árbol del menú', responsable: 'Dan + Soporte', criterio: 'Ticket con causa raíz documentada para los tres puntos' },
    { accion: 'Capturar en la ficha giro, tamaño de empresa, servicio contratado y al menos un contacto', responsable: 'Dan', criterio: 'La alerta «ficha sin datos auditables» deja de verse en el siguiente pase' },
  ],
  plan_mediano: [
    { accion: 'Reconfigurar: devolución directa al grupo que hace la campaña, menú de máximo dos opciones, buzón o IA de Voz fuera de horario y el sábado', responsable: 'Cliente + Soporte, seguimiento SAC', criterio: 'Atención entrante ≥60% en horario hábil y cero perdidas sin buzón fuera de horario en el mes siguiente' },
    { accion: 'Protocolo de devolución: toda no atendida se devuelve en ≤2 horas hábiles desde el panel', responsable: 'Cliente (coordinación de admisiones)', criterio: '≥80% de las no atendidas devueltas el mismo día' },
    { accion: 'Responder el Radar de 12 preguntas, que lleva en 0 desde octubre', responsable: 'Dan', criterio: '12 de 12 respondidas y la alerta «sin radar» cerrada' },
  ],
  plan_estrategico: [
    { accion: 'Propuesta de plan por temporada: confirmar extensiones en uso y calendario de campañas con capacidad de recepción definida', responsable: 'Dan + SAC', criterio: 'Plan acordado con el cliente y consumo por encima del 80% del plan nuevo' },
    { accion: 'Callpicker Chat como canal escrito para una universidad a distancia que hoy no tiene ninguno', responsable: 'Dan', criterio: 'Bandeja activa con mensajes medibles en un corte' },
    { accion: 'Calltracking por sede, para medir qué campaña genera las 116 llamadas nuevas de Puebla', responsable: 'Implementación', criterio: 'Origen identificado de la demanda nueva del número de Puebla' },
  ],
  areas_oportunidad: [
    { area: 'Menú y ruteo de la devolución',   impacto: 'Muy Alto — es el 55% del abandono en horario hábil y no cuesta producto', responsable: 'Soporte' },
    { area: 'Cobertura fuera de horario',      impacto: 'Alto — 151 llamadas, 112 perdidas sin buzón, 94 entre 18 y 21 h sin una sola atención', responsable: 'Cliente + Soporte' },
    { area: 'Protocolo de devolución',         impacto: 'Alto — 335 no atendidas, solo 18% devueltas el mismo día, en un negocio donde cada llamada es una inscripción', responsable: 'Cliente' },
    { area: 'Callpicker Chat',                 impacto: 'Medio-Alto — universidad a distancia sin canal escrito', responsable: 'Dan' },
    { area: 'Ajuste del plan por temporada',   impacto: 'Medio — paga 7,500 minutos y usa menos del 5%, pero el ajuste depende de resolver antes el estado de facturación', responsable: 'Dan + Dirección' },
  ],

  perfiles: [
    { nombre: 'Responsable de admisiones (sin identificar)', rol: 'El interlocutor que esta cuenta no tiene', color: '#ef4444', campos: [
      { label: 'Situación', value: 'La ficha no tiene un solo contacto capturado. El teléfono corporativo del plan de acción se localizó por fuentes públicas' },
      { label: 'Por qué importa', value: 'Sin él no hay con quién discutir ni el ruteo ni el plan, y la alerta crítica de «nunca contactada» no cierra' },
    ] },
    { nombre: 'Rafael Méndez', rol: 'Recibía las entrantes hasta el 10 de marzo', color: '#f59e0b', campos: [
      { label: 'Medido', value: '51 atendidas y 23 perdidas' },
    ] },
    { nombre: 'Daniela Ramírez Muñoz', rol: 'Recibe las entrantes desde el 11 de marzo', color: '#6366f1', campos: [
      { label: 'Medido', value: '45 atendidas y 8 perdidas. El pico de demanda del año llegó justo después del relevo' },
      { label: 'Ojo',    value: '4 de las 5 evaluaciones negativas del periodo están en su extensión, entre mayo y julio. Son 5 encuestas sobre 99 atendidas: no concluye calidad' },
    ] },
    { nombre: 'Dan (KAM Callpicker)', rol: 'Gestor de la cuenta', color: '#22c55e', campos: [
      { label: 'Situación',      value: 'Cero seguimientos y cero reuniones en cinco años. Una actividad de foco de riesgo asignada el 5 oct y vencida el 9 oct, todavía pendiente' },
      { label: 'Lo que le toca', value: 'Conseguir el primer contacto real y resolver el estado de facturación antes de proponer cualquier ajuste' },
    ] },
  ],

  foda: {
    fortalezas: [
      'Cinco años de relación con pagos al corriente — el score de pago está en 100',
      'Tres números locales ya posicionados ante sus prospectos (CDMX, Puebla, Cancún)',
      'Cuando hubo campaña la plataforma aguantó volumen real: 8,533 salientes y picos de 1,479 por semana',
      'La demanda entrante existe y está fechada: 135 llamadas en las semanas del 16 y 23 de marzo',
      'Las dos fugas principales —menú y horario— son de configuración y se arreglan sin comprar nada',
    ],
    oportunidades: [
      'Las entrantes son prospectos calientes: rescatarlas impacta inscripciones, no solo «servicio»',
      'Rediseñar el menú para que la devolución entre directo al asesor que marcó',
      'Buzón con aviso o IA de Voz fuera de horario y el sábado',
      'Callpicker Chat para una universidad a distancia que hoy no tiene canal escrito',
      'Calltracking por sede, para medir qué campaña genera las 116 llamadas nuevas de Puebla',
    ],
    debilidades: [
      'Atención entrante del 22.8% y 55% de abandono en el menú en horario hábil',
      'Sin cobertura después de las 18 h ni en fin de semana: 112 perdidas sin buzón',
      'Devolución lenta y parcial: 36% devueltas, solo 18% dentro de las 24 horas',
      '766 salientes sin número presentado, todas fallidas',
      'Quien recibe —dos extensiones— no es quien hace la campaña',
      'La ficha no tiene giro, ni servicio contratado, ni tamaño de empresa, ni un solo contacto',
    ],
    amenazas: [
      'El GRC la trae en «Churn confirmado» con MRR final $0 y 11 facturas en 12 meses',
      'Uso del plan entre 1% y 5% desde mayo: es la cuenta que pide bajar de plan o cancela al revisar presupuesto',
      'El equipo que marca pasó de siete usuarios a dos, y noviembre lleva 8 llamadas',
      'Señal histórica de «Dormida» en Zoho desde noviembre de 2023, sin resolver hasta la conciliación de septiembre de 2026',
      'Cinco alertas abiertas desde octubre y cero contactos en cinco años: si el cliente atribuye las inscripciones perdidas a «la línea», el problema operativo se vuelve un problema de confianza',
    ],
  },

  conclusion: 'Son dos cosas, y conviene no mezclarlas. La operativa está bien diagnosticada y es barata de arreglar: el 77% de las llamadas no llega a una persona porque el menú se come la mitad en horario hábil y porque fuera de horario no hay ni buzón, y las dos son configuración. En un negocio donde siete de cada diez que llaman son prospectos devolviendo una llamada de admisiones, eso no es un problema de servicio telefónico, son inscripciones enfriándose. La comercial es más seria y el reporte de llamadas no podía verla: el GRC trae la cuenta en Churn confirmado con MRR final $0, cartera la verificó como viva, y lleva cinco años sin que nadie la contacte. El primer movimiento no es una propuesta: es averiguar qué está pasando con esta cuenta y dejarlo escrito.',
  pierde: [
    '335 de 434 llamadas entrantes que no llegaron a una persona, casi todas de prospectos que el propio equipo había marcado antes',
    '116 llamadas de demanda nueva en el número de Puebla, de números que nadie había contactado',
    '766 llamadas salientes que salieron sin número presentado y no conectaron ninguna',
    'El presupuesto de un plan de 7,500 minutos del que usa menos del 5% desde mayo',
  ],
  gana: [
    'Atención por encima del 60% en horario hábil arreglando el menú, sin comprar nada',
    'Cero llamadas perdidas sin rastro fuera de horario, con buzón o IA de Voz',
    'La devolución del prospecto entrando directo al asesor que lo llamó',
    'Un canal escrito para una universidad a distancia que hoy no lo tiene',
  ],
  recomendacion_central: 'Antes de cualquier propuesta, dos cosas: conseguir el primer contacto real en cinco años, y resolver qué MRR tiene esta cuenta de verdad —el GRC dice $0 y Churn confirmado, la ficha $7,417, Zoho $12,898—. Con eso cerrado, la conversación con el cliente empieza por lo que no cuesta: menú, horario y buzón, que explican la mayor parte del 77% de llamadas que no llegan a nadie. El ajuste de plan va al final, no al principio.',

  /* ── Documentos adjuntos ─────────────────────────────────────── */
  documentos: [
    {
      nombre: 'Auditoría de llamadas 2026',
      ruta: '/auditorias/Auditoria-Centro-Estudios-Posgrado-2026.html',
      descripcion: '434 llamadas entrantes y 8,533 salientes del 2 de enero al 17 de noviembre de 2026, en los tres números de la cuenta. Publicado con sus notas de conciliación visibles: dos tablas que no cierran, el estado de facturación según el GRC —que el entregado dejaba como vacío— y las cinco alertas abiertas desde octubre.',
    },
  ],
}
