import type { AuditoriaCase } from './types'

/* IML · INSTITUTO MÉDICO LANGLE · F42 · CID 79648 — 30 nov 2026
   ───────────────────────────────────────────────────────────────────────
   El reporte entregado es el mejor medido de los que han entrado al módulo:
   dibuja TODAS sus gráficas y TODAS sus tablas desde un `const D` embebido,
   así que las tablas cierran por construcción y lo único que podía mentir
   era la prosa. `scripts/concilia-auditoria-iml.py` reconstruye cada cifra
   de la rejilla (13 roturas probadas) y encontró nueve correcciones de texto
   y cuatro cosas que hay que declarar.

   LO QUE EL REPORTE NO PODÍA VER ESTABA EN NUESTRAS FUENTES, y es lo que
   cambia la conversación: IML tiene DOS cuentas de Chatwoot y la que carga
   el volumen vino en `operational_error` con `lecturaRota: true`. El reporte
   describió el chat como una debilidad en caída (−52%) midiendo la cuenta
   pequeña — 42 mensajes — mientras el último dato fiable de la otra son
   75,237 mensajes en el corte de agosto. Ese cero es de la lectura, no del
   cliente. [[callpicker-chat-fuente]]

   EL ORDEN DE `hallazgos` ES UNA DECISIÓN, NO ESTILO: Atlas recibe los
   CUATRO primeros recortados a 180 caracteres y la actividad del asesor los
   TRES primeros enteros. Por eso el chat va segundo y las alertas terceras:
   son las dos cosas que Fátima NO puede decir mal en la sesión. */

export const IML: AuditoriaCase = {
  id:     'iml',
  asesor: 'Fátima',

  nombre:               'IML · Instituto Médico Langle',
  sector:               'Salud · Clínica privada especializada en enfermedades anorrectales y várices · Grupo Langle',
  fecha_periodo:        '1 ene – 30 nov 2026',
  fecha_auditoria:      'Nov 2026',
  tipo_cliente:         'AAA · CID 79648 · F42 · MRR institucional $11,779 (GRC: MRR estable) · ficha $10,299',
  descripcion_contexto: 'Auditoría de llamadas · 12,378 entrantes y 5,742 salientes en 16 números de tres sedes (Monterrey, Reynosa, Tampico) · contesta el 81% y no recupera la mitad de lo que pierde',
  estado:               'en_riesgo',
  clasificacion:        'CONFIDENCIAL',
  version:              '1.0',

  /* ── KPIs ─────────────────────────────────────────────────────── */
  kpis: [
    { label: 'Perdidas sin recuperar en 7 días', value: '1,000',          color: '#ef4444' },
    { label: 'Recuperación 7 d · abr → oct',     value: '63% → 37%',      color: '#f59e0b' },
    { label: 'Números sin atención',             value: '6 DIDs',         color: '#6366f1' },
    { label: 'Chat sin medir · último fiable',   value: '75,237 msj',     color: '#22c55e' },
  ],

  /* ── Resumen ejecutivo ────────────────────────────────────────── */
  resumen_ejecutivo: 'IML (CID 79648, F42), cliente desde el 3 de septiembre de 2022, clasificación AAA, MRR institucional $11,779 y pagos al corriente. El análisis de llamadas del 1 de enero al 30 de noviembre de 2026 —12,378 entrantes y 5,742 salientes en 16 números de tres sedes— encuentra que la cuenta contesta 8 de cada 10 llamadas. El problema no es la tasa de contestación: es lo que pasa con las que no contesta. De 2,071 perdidas con número identificable, 1,000 (el 48.3%) nunca recibieron devolución contestada ni volvieron a ser atendidas en siete días, y la disciplina se está cayendo: la recuperación a 7 días pasó del 63% en abril al 37% en octubre, al mismo tiempo que la marcación saliente bajó un 73% desde febrero. Para una clínica que vive de agendar pacientes, cada llamada no recuperada es una consulta que probablemente se fue con otro.\n\nEl reporte entregado está bien medido y todas sus cifras reconstruibles salen de su propia rejilla. Pero hay dos cosas que ese reporte no podía ver, y las dos están en nuestras fuentes.\n\nLa primera, y es la que puede hacer que la sesión salga mal: IML tiene DOS cuentas de Chatwoot. El reporte presenta el chat como una debilidad en caída del 52%, y eso es cierto de la cuenta pequeña («IML- Asistencia», 42 mensajes). La otra, la que carga el volumen, vino en `operational_error` con lectura rota y su último dato fiable son 75,237 mensajes en el corte del 21 de agosto. Nuestro propio origen lo dice con sus palabras: «el cero de origen es de la lectura, no del cliente». No se puede sentar a decirle a IML que su chat se está apagando.\n\nLa segunda es de relación, y va al revés de lo que dice el FODA del reporte. Es verdad que llevamos 59 días sin un contacto que llegara al cliente y que no hay ni una reunión registrada. Pero el cliente sí nos habló: 15 tickets en Zoho Desk durante 2026, uno de ellos de categoría «Queja o Sugerencia» con prioridad alta, abierto el 2 de octubre y cerrado el 6 de noviembre —36 días de vida— que el reporte no menciona en ninguna parte. El silencio es nuestro, no suyo.',

  resultado_positivo: 'Lo que funciona en esta cuenta funciona bien, y conviene decirlo primero. En el valle operativo de 9 a 15 h la pérdida se queda entre el 9.7% y el 12.7%, con el 81% de contestación global y 27,552 minutos de conversación atendidos en el año. Cuando la devolución ocurre, ocurre rápido. Los cinco destinos con «Asistente» en el nombre atienden 641 llamadas con solo 4.2% de pérdida: cuatro veces mejor que el promedio de la cuenta, lo que significa que la automatización que ya tiene instalada rinde, y que la recomendación correcta es extenderla a las horas descubiertas, no venderla desde cero. Los pacientes están satisfechos cuando se les pregunta: 435 de 479 calificaciones son positivas. Y la adopción real es mejor de lo que decía su propia ficha: tres módulos en nivel medio o alto según la medición del 2 de septiembre —Voz VyC, Integración API y un uso alto del Panel Administrador, con 178 visitas mensuales promedio—. Esta cuenta usa el producto.',

  hallazgos: [
    'De 2,071 perdidas identificables, 1,000 (48.3%) nunca se recuperaron en 7 días, y la recuperación cayó del 63% en abril al 37% en octubre. Cada una es un paciente que no volvió.',
    'No presentar el chat como debilidad: la cuenta de Chatwoot que carga el volumen no se pudo leer en octubre. Su último dato fiable son 75,237 mensajes en el corte de agosto.',
    'El silencio es nuestro, no del cliente: 59 días sin contacto y cero reuniones, pero él abrió 15 tickets en 2026, uno de queja con prioridad alta que vivió 36 días.',
    'Seis números publicados que nadie contesta: 481 llamadas y 30 contestadas (6%). Marketing paga por la llamada y la operación la tira. «julieta» 0 de 89, «varices» 0 de 67.',
    'La apertura de las 7 h está descubierta: 226 perdidas de 310 llamadas (72.9%), y la columna de las 7 h está en rojo de lunes a sábado, entre el 57% y el 82%. La demanda temprana creció en el año y el personal no se movió con ella.',
    'El turno vespertino y el domingo pierden una de cada cuatro o más: «Atención al paciente» pierde el 28.3% (253 de 895), de 20 a 22 h la pérdida general pasa del 46%, el domingo es 51.3% y el sábado a las 7 h, 57%.',
    '797 perdidas (el 38% del total) no registran destino, y esa cifra no es un dato suelto: son las 2,095 perdidas menos las 1,298 que sí tienen destino asignado. Son reglas de ruteo que terminan en «perdida» en vez de desbordar a otro grupo, a buzón o a un asistente.',
    'Toda la operación pasa por un solo destino: «Humberto» atiende 4,196 entrantes (42% de las contestadas), 10,936 minutos (40% del tiempo) y origina 2,870 de las 5,742 salientes (50%). Su propia pérdida es baja —5.8%—, así que funciona bien; el riesgo es que no hay segundo.',
    'Hay dos alertas abiertas y ninguna la nombra el reporte, aunque las use: `plan_sobrado` desde el 20 nov («nunca pasó del 33% de su plan en 5 meses») y `silencio_30` desde el 2 nov, cuya evidencia es literalmente los 59 días que el FODA cita. Son nuestras palabras presentadas como hallazgo de esta semana.',
    'El volumen entrante cae de 1,420 en marzo a 961 en octubre (−32%) y nadie sabe por qué. La hipótesis del reporte —migración a WhatsApp— no se puede confirmar ni descartar precisamente porque la cuenta de chat que lo diría no se pudo leer. Es la pregunta de negocio de la sesión.',
    'La satisfacción casi no se mide: solo 479 de 10,021 contestadas (4.8%) tienen calificación, porque el 59.6% de las llamadas termina con «ejecutivo colgó, sin evaluación» —en Humberto, el 87%—. El destino que más atiende es el que menos se puede medir.',
    'IML ya usa asistentes y la ficha dice lo contrario. Cinco destinos con «Asistente» atienden 641 llamadas con 4.2% de pérdida, y existe un ticket de abril sobre «Agente Virtual (voz)». La ficha propone ofrecer Asistente Virtual «porque no lo tiene»: antes de proponer, confirmar con Facturación qué son esos destinos.',
    'Cuatro inconsistencias de la ficha que debilitan la sesión: la facturación dice $10,299 y el MRR institucional del GRC es $11,779; el contacto «Laura Ricarte» tiene correo @nolanpraxis.com y no @iml.com.mx; el contacto de Contact Center está capturado como «David Avalos» con correo migueldavalos@ mientras el seguimiento habla de «Miguel Ávalos»; y el Health Score aparece con tres valores distintos según dónde se mire (68 en la ficha, 77 en el radar y un «Seguimiento KAM 100 · contacto esta semana» contra 59 días sin contacto).',
    'Lo que el documento publicado corrige del entregado, dicho en sus propias notas: la pérdida de los asistentes decía 2.9% en tres lugares y mide 4.2%; el método decía que quedaban fuera 86 llamadas sin número identificable y son 24; el §4 decía que la pérdida sube «de martes a sábado» cuando el 13.6% es miércoles; el §3 llamaba a la semana del 23 de marzo «la de mayor volumen del año» cuando es la de más perdidas; el promedio del periodo cerrado decía 17.0% y es 16.9%; el promedio jul–oct decía 1,049/mes y es 1,090. Ninguna cifra de llamadas del archivo se modificó.',
    'Lo que NO se puede medir con la rejilla, y va declarado en el documento: los reintentos del paciente (1,773), los pacientes con tres o más pérdidas (105), la mediana de 12 minutos a la primera devolución, el «58% sin intento de devolución en 24 h», los cruces de DID por hora y por día (Reynosa 99 de 104 a las 7 h; 202 del domingo a Procto), y las 339 llamadas desde números +1. Son datos del origen, no reconstruibles: se citan como suyos.',
  ],

  /* ── Cronología ───────────────────────────────────────────────── */
  cronologia: [
    { fecha: '3 sep 2022',    responsable: '—',                        evento: 'Alta del cliente. Cuatro años de relación, pagos al corriente y sin incidencias de cobranza.', tipo: 'ok' },
    { fecha: 'Feb 2026',      responsable: 'Cliente',                  evento: 'Pico de marcación saliente: 950 llamadas en el mes. Es la referencia contra la que se mide todo lo que viene después.', tipo: 'ok' },
    { fecha: 'Mar 2026',      responsable: 'Sistema',                  evento: 'Pico de demanda entrante del año: 1,420 llamadas. La semana del 23 de marzo concentra 82 perdidas, el máximo de las 49 semanas.', tipo: 'problema' },
    { fecha: '16 abr 2026',   responsable: 'Zoho Desk',                evento: 'Ticket de soporte sobre «Agente Virtual (voz)». La ficha seguirá diciendo que la cuenta no tiene asistente.', tipo: 'neutral' },
    { fecha: 'Abr 2026',      responsable: 'Cliente',                  evento: 'Mejor mes de recuperación: 63% de las perdidas recuperadas a 7 días y 35% con devolución conectada en la primera hora.', tipo: 'ok' },
    { fecha: 'May–oct 2026',  responsable: 'Cliente',                  evento: 'La marcación saliente se desploma de 950 a 258 por mes (−73%) mientras las entrantes solo bajan 24%. La recuperación de perdidas cae con ella.', tipo: 'problema' },
    { fecha: '15 ago 2026',   responsable: 'Callpicker',               evento: 'Falla de servicio: Falla Web (chat), prioridad media, resuelta el mismo día.', tipo: 'problema' },
    { fecha: '21 ago 2026',   responsable: 'Callpicker Chat',          evento: 'Último corte en que la cuenta de Chatwoot «IML» se pudo leer: 75,237 mensajes. Después vendrá en error.', tipo: 'neutral' },
    { fecha: '2 sep 2026',    responsable: 'Atlas',                    evento: 'Medición de adopción: Voz VyC medio (31.4% del plan), Integración API medio, Panel Administrador alto, Voz CE no aplica.', tipo: 'ok' },
    { fecha: '2 oct 2026',    responsable: 'Zoho Desk',                evento: 'Se abre un ticket de «Queja o Sugerencia (voz)» con prioridad alta. Cerrará el 6 de noviembre, 36 días después. El reporte entregado no lo menciona.', tipo: 'problema' },
    { fecha: '2 oct 2026',    responsable: 'Fátima',                   evento: 'Último contacto que llegó al cliente: correo a Miguel Ávalos, localizado en Zoho Desk porque la titular no respondía, y seguimiento por WhatsApp. Sin respuesta.', tipo: 'neutral' },
    { fecha: '8 oct 2026',    responsable: 'Callpicker',               evento: 'Falla de servicio: Falla Server (voz), prioridad media, resuelta el mismo día.', tipo: 'problema' },
    { fecha: '21 oct 2026',   responsable: 'Callpicker Chat',          evento: 'Corte en que la cuenta «IML» devuelve `operational_error`: 16 de sus 22 bandejas con error. El cero es de la lectura, no del cliente.', tipo: 'problema' },
    { fecha: '2 nov 2026',    responsable: 'Sistema (alertas)',        evento: 'Abre la alerta `silencio_30`. Su evidencia es el 2 de octubre como último contacto, que a hoy son 59 días.', tipo: 'problema' },
    { fecha: '20 nov 2026',   responsable: 'Sistema (alertas)',        evento: 'Abre la alerta `plan_sobrado`: «nunca pasó del 33% de su plan en 5 meses». El reporte usará esa frase sin decir que es una alerta abierta.', tipo: 'problema' },
    { fecha: '30 nov 2026',   responsable: 'Experiencia al Cliente',   evento: 'Auditoría de llamadas conciliada contra su propia rejilla y cruzada con GRC, DIDs, tickets, chat, adopción y alertas.', tipo: 'neutral' },
  ],

  /* ── Perfil del cliente ──────────────────────────────────────── */
  perfil_campos: [
    { label: 'Razón social',        value: 'IML · Instituto Médico Langle (Grupo Langle / Instituto Médico Langle Holdings)' },
    { label: 'Giro',                value: 'Clínica privada especializada en enfermedades anorrectales y várices' },
    { label: 'Sedes',               value: 'Tres: Monterrey NL (sede central, Mozart 717, Col. Obispado), Reynosa Tamps y Tampico Tamps' },
    { label: 'Estado en el GRC',    value: 'MRR estable · $11,778.99 → $11,779.01 · 11 facturas en 12 meses · acumulado $527,522 · clasificación AAA' },
    { label: 'Facturación en ficha', value: '$10,299/mes. La institucional es la del GRC: $11,779. La alerta de consumo ya trae la corrección (abrió con $10,299 y hoy mide $11,779)' },
    { label: 'CID Zoho',            value: '79648 · consecutivo F42' },
    { label: 'Antigüedad',          value: 'Cliente desde el 3 de septiembre de 2022' },
    { label: 'KAM Callpicker',      value: 'Fátima' },
    { label: 'Health Score',        value: '68 en la ficha — actividad 89, adopción 54, pago 100, relacional 4. El radar de octubre dio 77 («optimize»). El reporte encontró un tercer valor en pantalla: hay que unificarlo' },
    { label: 'Contactos capturados', value: 'Dos: Laura Ricarte (Directora de Marketing, correo @nolanpraxis.com — posible agencia externa) y «David Avalos» (Contact Center, correo migueldavalos@iml.com.mx). El seguimiento habla de «Miguel Ávalos»: el nombre capturado no coincide con el correo' },
    { label: 'Decisor',             value: 'Sin identificar. El CEO es el Dr. Ibar Langle, con perfil de innovación tecnológica según la ficha, y nunca se le ha contactado' },
    { label: 'Números',             value: '16 DIDs, confirmados uno a uno contra nuestra fuente. Incluye uno de EE. UU. (+1 956 539 7153, McAllen). «varices» (+52 81 2474 8822) y «Varices» (+52 81 1107 1675) son DOS números distintos' },
    { label: 'Plan de voz',         value: 'Visibilidad y Control 4,900 minutos + DIDs nacionales adicionales + DID internacional. Nunca pasó del 33% en cinco meses' },
    { label: 'Chat',                value: 'DOS cuentas de Chatwoot y 22 bandejas. «IML- Asistencia» se leyó: 42 mensajes, −52%. «IML» vino en error, 16 bandejas con HTTP 500; su último dato fiable son 75,237 mensajes en el corte del 21 ago' },
    { label: 'Adopción medida',     value: 'Tres módulos en nivel medio o alto (2 sep 2026): Voz VyC medio, Integración API medio, Panel Administrador alto. Voz CE no aplica —un CID tiene un solo plan de voz—' },
    { label: 'Alertas abiertas',    value: '2 al 30 nov 2026, ambas de severidad media: consumo (`plan_sobrado`, desde el 20 nov) y contacto (`silencio_30`, desde el 2 nov)' },
    { label: 'Tickets 2026',        value: '15 cerrados en Zoho Desk, incluidas 2 fallas de servicio (Falla Web chat el 15 ago, Falla Server voz el 8 oct) y una «Queja o Sugerencia» de prioridad alta que vivió 36 días. La fuente NO trae tickets abiertos: ahí no hay cero, hay un hueco' },
    { label: 'Seguimientos y reuniones', value: 'Un seguimiento (2 oct 2026, correo + WhatsApp, resultado pendiente) y cero reuniones. Una actividad de foco de riesgo se registró el 2 oct, fuera de plazo' },
  ],

  necesidad_negocio: 'IML vende consultas y su teléfono es la puerta de la agenda: 16 números publicados en campañas y directorios para tres sedes y varias especialidades, con 8,359 números distintos llamando en el año. Lo que necesita no es contestar más —ya contesta el 81%—, es que lo que no contesta no se pierda. Hoy la mitad de las llamadas perdidas se queda sin devolución, y eso en una clínica tiene nombre: paciente que agenda en otra parte. La necesidad tiene tres partes y solo la tercera cuesta producto. La primera es un proceso con dueño para trabajar la lista de perdidas todos los días, que no cuesta nada y es el argumento de valor más fuerte de la sesión. La segunda es saneamiento de configuración: seis números publicados que nadie atiende, 797 perdidas que no registran destino, y reglas de desborde que hoy no existen. La tercera es cobertura de las puntas —las 7 h, la noche y el domingo— donde ya tiene asistentes rindiendo al 4.2% de pérdida y donde extenderlos cubriría 584 perdidas del año.',

  potencial_corto: [
    'Arreglar los seis números sin atención: 481 llamadas, 30 contestadas. Es la fuga más barata y la que toca al presupuesto de marketing del cliente.',
    'Programa diario de recuperación de perdidas con dueño y meta. No cuesta producto nuevo y es el argumento de valor de la sesión: hoy se pierden 1,000 pacientes al año por no devolver.',
    'Regla de desborde para las 797 perdidas sin destino, 322 de ellas en horario hábil, cuando sí hay personal.',
    'Unificar la ficha antes de la sesión: el MRR ($10,299 vs $11,779), el dominio de Laura Ricarte, el nombre David/Miguel Ávalos y el Health Score con tres valores distintos.',
    'Confirmar con Facturación qué son los destinos «Asistente» y qué minutos descuenta la bolsa, antes de proponer cualquier ajuste de plan.',
  ],
  potencial_largo: [
    'Extender el asistente o la IA de Voz a las 7 h, de 18 a 22 h y el domingo: cubre 584 perdidas del año en esas franjas y la automatización que ya tiene rinde al 4.2% de pérdida.',
    'Calltracking por sucursal y campaña: Marketing sabría qué campaña genera pacientes y cuál cae en un número muerto.',
    'Integración con su sistema médico o CRM —la adopción de Integración API ya está en nivel medio— para devolver y agendar desde la ficha del paciente.',
    'Capacitación de cierre de llamada para activar la encuesta: hoy el 59.6% termina sin evaluación y el destino que más atiende es el que menos se puede medir.',
    'Segundo destino de respaldo para repartir la carga que hoy lleva «Humberto»: 42% de la atención y 50% de la marcación en un solo punto.',
  ],

  tacticas: [
    {
      nombre:      'No entrar por el chat',
      descripcion: 'El reporte invita a decirle a IML que su chat cae un 52%. Esa cifra es de una de sus dos cuentas de Chatwoot; la otra no se pudo leer y su último dato fiable son 75,237 mensajes. Si se usa el 52% en la mesa y el cliente abre su propio panel, se pierde la sesión completa.',
      impacto:     'Crítico — es la única forma de que esta auditoría se vuelva en contra.',
    },
    {
      nombre:      'Abrir reconociendo, y reconocer las tres cosas',
      descripcion: 'Las dos fallas de servicio (15 ago chat, 8 oct voz) y el ticket de queja de prioridad alta que estuvo abierto del 2 de octubre al 6 de noviembre. Ese tercero el reporte no lo traía, y es el que el cliente recuerda.',
      impacto:     'Alto — en una cuenta con 59 días de silencio nuestro, la credibilidad se compra así.',
    },
    {
      nombre:      'Entrar por el paciente perdido, no por el porcentaje',
      descripcion: 'El dato que mueve a una clínica no es «16.9% de pérdida», es «1,000 pacientes llamaron, nadie los devolvió, y eso son unas 91 consultas al mes». La fórmula se cierra con dos datos que solo el cliente tiene: ticket de primera consulta y porcentaje de paciente nuevo.',
      impacto:     'Alto — convierte una métrica de telefonía en una de ingreso, que es lo que autoriza al decisor.',
    },
    {
      nombre:      'Proponer extender, no vender',
      descripcion: 'La ficha dice ofrecer Asistente Virtual «porque no lo tiene» y la cuenta ya tiene cinco destinos con asistente atendiendo 641 llamadas al 4.2% de pérdida. La propuesta correcta es ampliarlo a las franjas descubiertas; llegar a vender lo que ya usa cuesta la reunión.',
      impacto:     'Alto — y además es el camino que sostiene el MRR si el plan resulta sobredimensionado.',
    },
    {
      nombre:      'Preguntar por la caída de volumen, no explicarla',
      descripcion: 'Las entrantes bajan 32% de marzo a octubre. Puede ser temporada, campañas, migración a WhatsApp o pacientes que se fueron. Nuestra fuente de chat no lo resuelve porque la lectura falló. Es la pregunta más importante de la sesión y hay que hacerla, no contestarla.',
      impacto:     'Alto — de la respuesta depende si el plan se defiende con adopción o se ajusta.',
    },
  ],

  senal_alarma: 'DOS ALERTAS ABIERTAS Y UNA LECTURA QUE FALLÓ. `plan_sobrado` está abierta desde el 20 de noviembre: nunca pasó del 33% de su plan en cinco meses, o sea que le sobra el 67% de la bolsa que paga, y si el cliente lo descubre antes que nosotros la conversación será de precio y no de valor. `silencio_30` está abierta desde el 2 de noviembre y su evidencia son los 59 días sin un contacto que llegara al cliente. A eso se suma que el volumen entrante cae 32% sin explicación, que el 48.3% de las perdidas no se recupera, y que la cuenta de Chatwoot que carga el volumen del chat no se pudo leer en el corte de octubre: no sabemos si IML se está mudando de canal o si dejó de usarlo. Lo que sí sabemos es que el cliente abrió 15 tickets este año, uno de queja con prioridad alta durante 36 días, y que nadie de nuestro lado lo llamó en dos meses.',

  /* ── Problema Raíz ───────────────────────────────────────────── */
  problema_raiz: 'No existe un proceso con dueño para trabajar la lista de llamadas perdidas, así que la devolución depende de que alguien tenga tiempo. Cuando el equipo marcaba —950 salientes en febrero— se recuperaba el 63%; cuando dejó de marcar —258 en octubre— se recuperó el 37%. La pérdida no cambió: cambió lo que se hace con ella.',
  problema_raiz_detalle: 'La tasa de contestación de IML es buena y estable: el 81% en el año, con un valle de 9 a 15 h donde la pérdida se queda entre el 9.7% y el 12.7%. Lo que no es estable es la recuperación, y las dos series se mueven juntas mes a mes: la marcación saliente cae un 73% de febrero a octubre mientras las entrantes solo bajan un 24%, y la recuperación a 7 días cae del 63% al 37% en el mismo lapso. Menos marcación, menos pacientes rescatados.\n\nEncima de eso hay tres fugas de configuración que nadie ha revisado y que explican de dónde sale el volumen de perdidas. Seis números publicados funcionan como número muerto: 481 llamadas y 30 contestadas, con «julieta» y «varices» sin destino configurado y creciendo —el pico de «varices» fue en septiembre—, lo que significa que hay campañas o directorios apuntando a números que nadie atiende. 797 perdidas no registran destino, 322 de ellas de lunes a viernes entre 8 y 17 h: son reglas de ruteo que terminan en «perdida» en lugar de desbordar. Y las puntas del día están descubiertas: a las 7 h se pierde el 72.9%, de 20 a 22 h más del 46%, el domingo el 51.3%.\n\nEl riesgo estructural es que todo lo que sí funciona pasa por un solo destino. «Humberto» atiende el 42% de las entrantes, consume el 40% de los minutos y hace el 50% de las salientes, con una pérdida propia de solo 5.8%. Funciona muy bien, y no hay segundo: una ausencia en ese destino mueve la pérdida de toda la cuenta. No sabemos si es una persona o un grupo de timbrado, y eso hay que preguntarlo.',

  flujo_real: [
    { fase: 'Campaña y directorios',   area: 'Marketing IML',   accion: 'Publica 16 números para tres sedes y varias especialidades',            resultado: 'Seis de ellos no tienen quien conteste: 481 llamadas, 30 contestadas' },
    { fase: 'El paciente llama',       area: 'Recepción',       accion: 'La llamada entra y busca destino',                                       resultado: '81% contestadas; 797 perdidas no registran destino, 322 en horario hábil' },
    { fase: 'Punta de la mañana',      area: 'Configuración',   accion: 'No hay personal ni asistente a las 7 h; la primera contestación es a las 8:20', resultado: '226 perdidas de 310 llamadas (72.9%); en Reynosa, 99 de 104' },
    { fase: 'Punta de la tarde',       area: 'Turno vespertino', accion: '«Atención al paciente» cubre casi solo de 16 a 22 h',                   resultado: 'Pierde el 28.3% (253 de 895); de 20 a 22 h la pérdida general pasa del 46%' },
    { fase: 'Tras la pérdida',         area: 'Proceso',         accion: 'La devolución es manual y depende de quien tenga tiempo',                 resultado: '1,000 de 2,071 nunca recuperadas en 7 días; la recuperación cae de 63% a 37%' },
    { fase: 'Cierre de la llamada',    area: 'Operación',       accion: 'El agente cuelga antes de pasar a la encuesta',                           resultado: '59.6% sin evaluación; en Humberto, 87%. Solo 4.8% de cobertura' },
    { fase: 'Relación comercial',      area: 'SAC',             accion: 'Un seguimiento el 2 oct, sin respuesta. Cero reuniones',                  resultado: '2 alertas abiertas, mientras el cliente abrió 15 tickets y una queja de 36 días' },
  ],
  comparativo: [
    { metrica: 'Contestación de entrantes',        real: '81.0% (10,021 de 12,378)',  ideal: 'Se sostiene — no es el problema' },
    { metrica: 'Perdidas recuperadas en 24 h',     real: '48% (y 24% con devolución conectada en 1 h)', ideal: '≥70% a 24 h y ≥50% en 1 h' },
    { metrica: 'Perdidas sin recuperar en 7 días', real: '1,000 de 2,071 (48.3%)',    ideal: '<15%' },
    { metrica: 'Pérdida en los seis DIDs muertos', real: '94% (451 de 481)',          ideal: '<20%' },
    { metrica: 'Perdidas sin destino registrado',  real: '797, 322 en horario hábil', ideal: '<50/mes — con regla de desborde' },
    { metrica: 'Pérdida a las 7 h',                real: '72.9% (226 de 310)',        ideal: '<25%' },
    { metrica: 'Pérdida el domingo',               real: '51.3% (159 de 310)',        ideal: '<20%' },
    { metrica: 'Concentración en un destino',      real: '42% de la atención y 50% de la marcación', ideal: 'Ningún destino por encima del 25%' },
    { metrica: 'Cobertura de encuesta',            real: '4.8% (479 de 10,021)',      ideal: '≥25%' },
    { metrica: 'Uso del plan de 4,900 minutos',    real: 'Nunca pasó del 33% en 5 meses', ideal: '>80% o ajustar el plan' },
    { metrica: 'Reuniones registradas',            real: '0',                         ideal: 'Trimestral con dirección' },
  ],

  plan_inmediato: [
    { accion: 'Llamar a la titular y a Miguel Ávalos (Contact Center) para agendar 30 minutos de hallazgos. Si no hay respuesta en 48 h, escalar por el teléfono corporativo', responsable: 'Fátima', criterio: 'Reunión con fecha, hora, nombre y puesto de asistentes registrada en la ficha, con este reporte anexado' },
    { accion: 'Abrir la sesión reconociendo las 2 fallas de servicio (15 ago chat, 8 oct voz) Y el ticket de queja de prioridad alta que estuvo abierto 36 días', responsable: 'Fátima', criterio: 'Primer punto de la agenda, con los tres casos y su resolución' },
    { accion: 'NO usar el −52% del chat en la sesión: revisar con Producto por qué la cuenta de Chatwoot «IML» devuelve `operational_error` y 16 de sus 22 bandejas dan HTTP 500', responsable: 'Fátima + Producto/Chat', criterio: 'Un corte con lectura válida de las dos cuentas, o la declaración escrita de que no se puede medir' },
    { accion: 'Unificar la ficha antes de la sesión: MRR ($10,299 vs $11,779 del GRC), dominio de Laura Ricarte, nombre David/Miguel Ávalos y el Health Score con tres valores', responsable: 'Fátima · revisión SAC', criterio: 'Ficha sin contradicciones antes de la reunión' },
    { accion: 'Confirmar con Facturación qué minutos descuenta la bolsa y qué son los cinco destinos «Asistente»', responsable: 'SAC Callpicker', criterio: 'Respuesta escrita en el caso; propuesta comercial ajustada a ese dato' },
  ],
  plan_mediano: [
    { accion: 'Propuesta: reconfigurar o dar de baja los 6 DIDs sin atención y poner regla de desborde para las perdidas sin destino', responsable: 'IML Contact Center + Soporte Callpicker', criterio: 'Pérdida de esos DIDs <20% y perdidas sin destino en horario hábil <50/mes' },
    { accion: 'Propuesta: rutina diaria de devolución de perdidas con responsable en IML y reporte semanal desde el Panel', responsable: 'IML Contact Center · seguimiento Fátima', criterio: 'Recuperación a 24 h ≥70% (hoy 48%) y devolución conectada ≤1 h ≥50% (hoy 24%)' },
    { accion: 'Menú de horario a las 7 h y fuera de horario, con promesa de devolución en vez de perder la llamada', responsable: 'Soporte + Cliente', criterio: 'Pérdida a las 7 h por debajo del 25%' },
    { accion: 'Capacitación de cierre de llamada para activar la encuesta, empezando por el destino «Humberto»', responsable: 'Fátima + IML', criterio: 'Cobertura de encuesta ≥25% (hoy 4.8%)' },
    { accion: 'Responder el estado de la cuenta de chat con un corte limpio y, si el volumen de agosto se confirma, revisar el alcance comercial de las 22 bandejas', responsable: 'Fátima + Comercial', criterio: 'Volumen de chat medido y contratación acorde' },
  ],
  plan_estrategico: [
    { accion: 'Propuesta: extender el asistente o la IA de Voz a las 7 h, de 18 a 22 h y el domingo', responsable: 'SAC + Comercial Callpicker', criterio: 'Pérdida a las 7 h <25%, domingo <20%, 18–22 h <15%, con MRR sostenido o mayor' },
    { accion: 'Propuesta: Calltracking por sucursal y campaña, e integración con su sistema médico', responsable: 'Comercial Callpicker + Marketing IML', criterio: 'Reporte mensual de llamadas por campaña y sede entregado a dirección' },
    { accion: 'Segundo destino de respaldo para repartir la carga de «Humberto»', responsable: 'Cliente + Soporte', criterio: 'Ningún destino por encima del 25% de la atención' },
    { accion: 'Revisión trimestral de cuenta con dirección (Dr. Ibar Langle o quien designe)', responsable: 'SAC Callpicker', criterio: 'QBR agendado y decisor de ajustes identificado por nombre' },
  ],
  areas_oportunidad: [
    { area: 'Programa de recuperación de perdidas', impacto: 'Muy Alto — 1,000 pacientes al año sin respuesta y no cuesta producto nuevo', responsable: 'Cliente · seguimiento Fátima' },
    { area: 'Saneamiento de los 6 DIDs muertos',    impacto: 'Muy Alto — 481 llamadas con 6% de contestación, y toca el presupuesto de marketing del cliente', responsable: 'Soporte + Cliente' },
    { area: 'Regla de desborde para el ruteo',      impacto: 'Alto — 797 perdidas sin destino, 322 en horario hábil con personal disponible', responsable: 'Soporte' },
    { area: 'Cobertura de las puntas del día',      impacto: 'Alto — 584 perdidas del año entre las 7 h, la noche y el domingo', responsable: 'Cliente + Comercial' },
    { area: 'Lectura del chat',                     impacto: 'Alto — hoy no sabemos si el canal escrito de esta cuenta crece o se apaga', responsable: 'Producto/Chat' },
    { area: 'Medición de la satisfacción',          impacto: 'Medio-Alto — 4.8% de cobertura convierte el NPS de esta cuenta en una anécdota', responsable: 'Fátima + Cliente' },
    { area: 'Ajuste del plan de voz',               impacto: 'Medio — nunca pasó del 33%, pero el ajuste depende de la definición de minuto facturable', responsable: 'Fátima + Facturación' },
  ],

  perfiles: [
    { nombre: '«Humberto»', rol: 'El destino por el que pasa toda la operación', color: '#ef4444', campos: [
      { label: 'Medido',          value: '4,196 entrantes contestadas (42% del total), 10,936 minutos (40%), 2,870 salientes (50%). Pérdida propia de solo 5.8%' },
      { label: 'Por qué importa', value: 'Es el destino principal de Procto, Tampico, Varices y proctólogos monterrey. Funciona bien y no hay segundo' },
      { label: 'Vacío',           value: 'No sabemos si es una persona o un grupo de timbrado. Hay que preguntarlo antes de llamarlo «punto único de falla» delante del cliente' },
      { label: 'Ojo',             value: 'El 87% de sus llamadas termina con «ejecutivo colgó»: el destino que más atiende es el que menos se puede medir' },
    ] },
    { nombre: 'Miguel / David Ávalos', rol: 'Contact Center — el único interlocutor localizado', color: '#f59e0b', campos: [
      { label: 'Situación', value: 'Identificado en Zoho Desk porque la titular no respondía. Correo del 1 oct y WhatsApp del 2 oct, ambos sin respuesta' },
      { label: 'Problema',  value: 'La ficha lo tiene capturado como «David Avalos» con el correo migueldavalos@iml.com.mx y el seguimiento lo llama «Miguel Ávalos». Existe un destino «Miguel» con 18 entrantes y 23 salientes' },
    ] },
    { nombre: 'Laura Ricarte', rol: 'Contacto comercial en la ficha — Directora de Marketing', color: '#6366f1', campos: [
      { label: 'Situación', value: 'Su correo es @nolanpraxis.com, no @iml.com.mx: puede ser una agencia externa y no un decisor de IML' },
      { label: 'Lo que toca', value: 'Validar el dominio antes de tratarla como interlocutora del servicio' },
    ] },
    { nombre: 'Dr. Ibar Langle', rol: 'CEO de Grupo Langle', color: '#22c55e', campos: [
      { label: 'Situación',      value: 'Perfil de innovación tecnológica según la ficha, con premios EY 2024. Nunca se le ha contactado' },
      { label: 'Por qué importa', value: 'Es el nivel donde se decide una conversación de IA de Voz y Chat, y donde hoy podría autorizarse un ajuste sin nosotros en la mesa' },
    ] },
    { nombre: 'Fátima (KAM Callpicker)', rol: 'Gestora de la cuenta', color: '#f59e0b', campos: [
      { label: 'Situación',      value: 'Un seguimiento registrado (2 oct 2026, resultado pendiente) y cero reuniones. 59 días sin un contacto que llegara al cliente. Dos alertas abiertas' },
      { label: 'Lo que le toca', value: 'Conseguir la reunión, reconocer las tres incidencias —las dos fallas y la queja— y no llevar el dato de chat a la mesa' },
    ] },
  ],

  foda: {
    fortalezas: [
      'Cuatro años de relación, clasificación AAA, pagos al corriente y sin incidencias de cobranza',
      'Callpicker es la columna telefónica de las tres sedes: 16 DIDs, incluido un número de EE. UU. para pacientes de Texas',
      'Contestación global del 81%, con el valle de 9 a 15 h entre el 9.7% y el 12.7% de pérdida',
      'Pacientes satisfechos cuando se les pregunta: 435 de 479 calificaciones positivas',
      'La automatización que ya tiene rinde: cinco destinos «Asistente» atienden 641 llamadas con 4.2% de pérdida',
      'Adopción real mejor que la de su ficha: tres módulos en nivel medio o alto, con 178 visitas mensuales al Panel Administrador',
    ],
    oportunidades: [
      'Programa de recuperación de perdidas: el argumento de valor más fuerte de la sesión y no cuesta producto nuevo',
      'Extender el asistente a las 7 h, la noche y el domingo: cubre 584 perdidas del año en esas franjas',
      'Saneamiento de los 6 DIDs sin atención y Calltracking por campaña y sucursal para Marketing',
      'Integración con su sistema médico o CRM, con la adopción de Integración API ya en nivel medio',
      'Capacitación de cierre de llamada: convierte un 4.8% de medición en un KPI real',
      'CEO con perfil de innovación tecnológica: terreno para una conversación de IA a nivel dirección',
      'Si el plan resulta sobredimensionado, sustituir minutos por producto para sostener el MRR',
    ],
    debilidades: [
      '48.3% de las perdidas sin recuperar, y la recuperación cayendo del 63% al 37% desde abril',
      'Seis números sin atención y 797 perdidas sin destino: configuración que nadie ha revisado',
      'Toda la operación en un destino: 42% de la atención y 50% de la marcación en «Humberto»',
      'Puntas del día (7 h, 18–22 h) y domingo sin cobertura',
      'La satisfacción casi no se mide: 59.6% de las llamadas termina sin evaluación',
      '59 días sin un contacto que llegara al cliente, cero reuniones y titular sin respuesta',
      'Cuatro inconsistencias en la ficha, incluida la facturación: dice $10,299 y el GRC dice $11,779',
    ],
    amenazas: [
      'Alerta `plan_sobrado` abierta desde el 20 nov: nunca pasó del 33% del plan en cinco meses. Si el cliente lo descubre antes que nosotros, la conversación será de precio y no de valor',
      'El volumen entrante cae 32% de marzo a octubre y no sabemos por qué: si es migración de canal o de proveedor, Callpicker pierde relevancia',
      'No sabemos leer su chat: la cuenta de Chatwoot que carga el volumen vino en error y su último dato fiable son 75,237 mensajes de agosto',
      'El cliente puede atribuir al servicio una pérdida que es de su operación («Callpicker no me pasa las llamadas»), y tiene dos fallas y una queja de 36 días en el historial para apoyarse',
      'Un grupo médico multi-sede con dirección innovadora es objetivo natural de proveedores de contact center con IA',
      'Sin decisor identificado: cualquier ajuste podría autorizarse sin nosotros en la mesa',
    ],
  },

  conclusion: 'IML no es una cuenta en problemas de servicio: es una cuenta que contesta bien y no recupera. El 81% de contestación se sostiene todo el año y el valle operativo es sólido; lo que se desplomó es la devolución, y se desplomó junto con la marcación saliente —de 950 llamadas en febrero a 258 en octubre—. El resultado son 1,000 pacientes que llamaron, no los atendió nadie y nadie los volvió a buscar, en un negocio donde cada uno de ellos es una consulta. Alrededor de eso hay tres fugas de configuración que nadie había mirado: seis números publicados que no contesta nadie, 797 perdidas que no registran destino y tres franjas del día descubiertas. Todo eso es diagnosticable y casi todo es gratis de arreglar.\n\nLo que no se puede llevar a la mesa es el chat. El reporte invita a presentarlo como debilidad en caída, y esa caída es de la cuenta pequeña de Chatwoot: la que carga el volumen no se pudo leer, y su último dato fiable son 75,237 mensajes. Mientras no haya un corte limpio, no sabemos si IML se está mudando de canal —que es la explicación más probable de la caída del 32% en las entrantes— o si dejó de usar el escrito. Y lo que sí hay que decir es lo contrario de lo que sugiere el FODA del reporte: el silencio de esta relación es nuestro. El cliente abrió 15 tickets este año, uno de queja con prioridad alta que vivió 36 días. Nosotros llevamos 59 sin llamarlo.',
  pierde: [
    '1,000 llamadas perdidas al año sin ninguna devolución: unos 91 pacientes al mes que no obtuvieron respuesta',
    '451 llamadas de los seis números publicados que nadie contesta, pagadas por sus propias campañas',
    '797 perdidas que no registran destino, 322 de ellas en horario hábil con personal disponible',
    '584 perdidas concentradas en las 7 h, la noche y el domingo, franjas donde su asistente podría estar atendiendo',
    'El 67% de una bolsa de 4,900 minutos que paga todos los meses y no usa',
  ],
  gana: [
    'Recuperación a 24 h por encima del 70% con una rutina diaria de devolución, sin comprar nada',
    'Los seis números muertos convertidos en líneas que contestan: 481 llamadas al año que hoy se tiran',
    'Las puntas del día cubiertas con la automatización que ya tiene rindiendo al 4.2% de pérdida',
    'Un KPI de satisfacción real en vez de un 4.8% de cobertura que no permite concluir nada',
    'Saber qué campaña y qué sede generan pacientes, con Calltracking por número',
  ],
  recomendacion_central: 'Conseguir la reunión y entrar por el paciente perdido, no por el porcentaje: 1,000 llamadas sin devolución y una recuperación que cayó del 63% al 37%. Abrir reconociendo las tres incidencias —las dos fallas de servicio y la queja de prioridad alta que vivió 36 días—, proponer primero lo que no cuesta (rutina de devolución, los seis DIDs, regla de desborde) y dejar la conversación de producto para extender el asistente a las franjas descubiertas, nunca para vender lo que ya usa. Y dos cosas que no se llevan a la mesa hasta resolverlas por dentro: el dato de chat, porque la cuenta que carga el volumen no se pudo leer, y el ajuste de plan, porque depende de qué minuto cuenta Facturación.',

  /* ── Documentos adjuntos ─────────────────────────────────────── */
  documentos: [
    {
      nombre: 'Auditoría de llamadas 2026',
      ruta: '/auditorias/Auditoria-IML-2026.html',
      descripcion: '12,378 llamadas entrantes y 5,742 salientes del 1 de enero al 30 de noviembre de 2026, en los 16 números de la cuenta, con mapa de calor día × hora y análisis de recuperación. Publicado con sus notas de conciliación visibles: la tabla de destinos que no cierra en tres columnas, la columna «Total» del mapa de calor que solo cubre de 6 a 22 h, las 86 llamadas excluidas que eran 24, y la pérdida de los asistentes que decía 2.9% y mide 4.2%. Más nueve correcciones de texto enumeradas en la cabecera.',
    },
  ],
}
