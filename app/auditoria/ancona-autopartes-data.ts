import type { AuditoriaCase } from './types'

/* ANCONA AUTOPARTES · v2.0 — 30 nov 2026
   ───────────────────────────────────────────────────────────────────────
   La v1.0 (ago 2026) se escribió sobre un CDR de UN mes y concluyó
   «incidente de 15 días». Con 11 meses el mismo hecho mide otra cosa: la
   falla duró SIETE meses. No se corrige una cifra, cambia el hallazgo.

   EL ORDEN DE `hallazgos` NO ES ESTILO. `lib/atlas-context.ts` se lleva los
   CUATRO primeros recortados a 180 caracteres y `lib/seguimiento-auditoria.ts`
   los TRES primeros enteros a la actividad que el asesor lee antes de
   marcar. Por eso el puesto 3 es la advertencia de qué NO decirle al
   cliente: una advertencia en el puesto 10 no protege de nada.
   Lo vigila `node scripts/revisa-dossier-auditoria.mjs ancona-autopartes`.

   Las cifras de llamadas salen del documento adjunto, conciliado con
   `scripts/concilia-auditoria-ancona.py` (11 roturas probadas). El MRR sale
   del GRC, no de `cuentas.facturacion`, que trae $15,070 y está viejo. */

export const ANCONA_AUTOPARTES: AuditoriaCase = {
  id:     'ancona-autopartes',
  asesor: 'Fátima',

  nombre:               'Ancona Autopartes',
  sector:               'Autopartes · Refaccionaria (gama alta y media) · Península de Yucatán',
  fecha_periodo:        '1 ene – 30 nov 2026 (11 meses)',
  fecha_auditoria:      'Nov 2026',
  tipo_cliente:         'AAA · CID 24924 · 25 oficinas · 22 números · MRR $18,516 (GRC)',
  descripcion_contexto: 'Auditoría integral de llamadas · 153,014 entrantes y 5,371 salientes · la falla de ruteo duró 7 meses, no 15 días · 3 alertas GRC críticas abiertas y vencidas',
  estado:               'en_riesgo',
  clasificacion:        'CONFIDENCIAL',
  version:              '2.0',

  /* ── KPIs ─────────────────────────────────────────────────────── */
  kpis: [
    { label: 'Entrantes (11 meses)',          value: '153,014',      color: '#6366f1' },
    { label: 'Pérdida ene–19 jul (7 meses)',  value: '52.8%',        color: '#ef4444' },
    { label: 'Pérdida desde el 20 jul',       value: '5.1%',         color: '#22c55e' },
    { label: 'MRR institucional (GRC)',       value: '$18,516/mes',  color: '#f59e0b' },
  ],

  /* ── Resumen ejecutivo ────────────────────────────────────────── */
  resumen_ejecutivo: 'Ancona Autopartes (CID 24924, F4), cadena de refaccionarias de la península de Yucatán, cliente desde septiembre de 2019. Con el histórico completo de 11 meses —153,014 llamadas entrantes y 5,371 salientes en 22 números— el hallazgo central deja de ser un incidente puntual y pasa a ser una falla estructural: de enero a julio de 2026 se perdió entre 42% y 57% de las llamadas entrantes CADA MES, unas 58,678 en total, por falta de destino de enrutamiento en CAM Talleres y CAM YUCAM, que concentran el 83% del tráfico. El 20 de julio se corrigió el ruteo y la pérdida cayó a 5.1% y se mantuvo ahí.\n\nEsto corrige la auditoría de agosto de 2026 (v1.0 de este expediente), que midió un solo mes y concluyó «incidente de 15 días». No es que aquella estuviera mal calculada: midió lo que tenía. Con once meses, el mismo hecho mide 7 meses, y esa diferencia es la conversación con el cliente.\n\nLo que la auditoría de llamadas NO ve y la ficha sí: tres alertas GRC críticas abiertas —consumo de minutos cayendo 72% en tres cortes, facturación a la baja dos meses seguidos, y casi la mitad de las llamadas sin contestar— con un plazo común, el 27 de noviembre de 2026, que ya venció. El último contacto registrado fue el 1 de octubre, y la cuenta no tiene NINGUNA reunión en siete años de relación.\n\nAviso de método: las trece gráficas del documento adjunto son imágenes, no datos; sus cifras no se pueden recalcular. Lo conciliado es la prosa y las tablas, y ahí la tabla de sucursales no cierra por 1,000 llamadas sobre 153,014 — va dicho dentro del propio documento.',

  resultado_positivo: 'La corrección del 20 de julio funcionó y se sostiene: once meses de datos la confirman sobre todo el tráfico, no sobre una muestra. CAM Talleres pasó de 61% a 2% de pérdida y CAM YUCAM de 52% a 3%; la operación actual va entre 3.8% y 6.9% mensual, que es una cifra sana. El sábado, que la ficha automática señala como «su peor día, 51.9% sin contestar», pasó de 59.0% antes de la corrección a 4.2% después, y las 16 h de 61.5% a 2.7%: la cifra de la ficha es cierta para el histórico y engañosa para hoy. Es el arreglo mejor documentado de la cartera auditada, y es la palanca de credibilidad con la que conviene empezar la conversación antes de entrar al hallazgo histórico.',

  hallazgos: [
    'La falla de ruteo duró 7 meses, no 15 días: de enero a julio se perdió entre 42% y 57% de las entrantes cada mes —58,678 llamadas— por falta de destino en CAM Talleres y CAM YUCAM.',
    'Tres alertas GRC críticas siguen abiertas y su plazo, el 27 nov 2026, ya venció. Registrar un contacto real por un canal que llegue al cliente es lo que cierra dos de las tres.',
    'No citar los $16,350 de downgrade como pérdida neta: son cuatro caídas brutas. El GRC registra $7,610 netos, de $26,126 a $18,516, porque el Asistente de Voz subió la factura.',
    'De las 60,835 llamadas perdidas, el 94.9% nunca recibió devolución. Es medición directa de un campo nativo del sistema, no una estimación: 3,079 devoluciones exitosas de 60,835.',
    'La corrección de julio fue puntual, no integral: Lakin sigue en 47% de pérdida, Enlace a cuenta refacciones en 42%, Nichupté 41%, Cancún 35%, Progreso 34%, Playa1 y Valladolid en 33%. Son siete sucursales que no se beneficiaron.',
    'Solo el 5% de las llamadas contestadas deja una evaluación medible (3.3% positiva, 1.6% negativa). De 76,984 contestadas, 56,894 terminan con «ejecutivo colgó sin evaluación» y 16,254 con «cliente colgó». Ancona sabe si contesta, no cómo atiende.',
    'Una agente, Josefina Del Rosario Uc Chan, concentra 24.6% de evaluaciones negativas (298 de 1,211) contra 9.5% del siguiente más alto y menos de 7% del resto. No prueba desempeño —puede ser el tipo de llamada que recibe— pero la desviación es demasiado grande para no mirarla.',
    'El consumo de la bolsa de 8,000 minutos cayó de 42% a 12% en tres cortes (-72%) mientras el MRR se mantiene: el último corte son 922 minutos de 8,000. O bajó la demanda real, o parte del tráfico se fue a un canal que no estamos midiendo.',
    'Siete años de relación sin una sola reunión registrada, y 60 días desde el último contacto (1 oct 2026, por WhatsApp). La cuenta tiene 5 seguimientos en total. Es la brecha de relación, no de producto.',
    'De 14 bandejas de Callpicker Chat contratadas, 7 no registran un solo mensaje, con 510 agentes en contrato. Es la misma brecha de adopción que había en voz antes de julio: contratado y sin usar.',
    'La ficha se contradice sobre adopción: un encabezado dice «1/6 módulos activos» y el detalle lista 3 en nivel «Alto» (Voz VyC, IA de Voz, Panel Administrador). Nuestra propia tabla `cuentas` trae `tiene_ia_voz` en falso mientras el KAM escribió el 1 oct que al cliente le subió la factura «por lo de su AV». Hay que aclararlo antes de vender nada.',
    'Límites de este expediente: las 13 gráficas del documento son imágenes y sus cifras no se pueden recalcular; la tabla de sucursales suma 152,014 entrantes contra las 153,014 del desglose y 77,034 contestadas contra 76,984. Son el 0.65% del volumen, no mueven ninguna conclusión, y van dichos dentro del documento.',
  ],

  /* ── Cronología ───────────────────────────────────────────────── */
  cronologia: [
    { fecha: 'Sep 2019',          responsable: 'Fátima',                evento: 'Inicio de la relación. Siete años de cliente, pagos al corriente, sin una sola reunión registrada.', tipo: 'ok' },
    { fecha: 'Ene–19 jul 2026',   responsable: 'Sistema',               evento: 'Falla de ruteo sostenida: 42%–57% de pérdida mensual, unas 58,678 llamadas. Sin ticket, sin alerta y sin que ningún mecanismo de Ancona o de Callpicker la detectara.', tipo: 'problema' },
    { fecha: '20 jul 2026',       responsable: 'Ancona/Técnico',        evento: 'Se corrige el ruteo con los destinos «Jorge QROO» y «Jorge YUCAM». La pérdida cae a 5.1% y se sostiene. El cliente no lo comunicó a Callpicker.', tipo: 'pivote' },
    { fecha: '14 ago 2026',       responsable: 'Experiencia al Cliente', evento: 'Primera auditoría forense (v1.0 de este expediente), sobre un CDR de un mes. Concluye «incidente de 15 días» — era lo que ese corte permitía ver.', tipo: 'neutral' },
    { fecha: '1 oct 2026',        responsable: 'Fátima',                evento: 'Último contacto que llegó al cliente. Por WhatsApp: dice estar tranquilo, reconoce el incremento de facturación «por lo de su AV» y no tiene proyectos en puerta.', tipo: 'neutral' },
    { fecha: '6 oct 2026',        responsable: 'Sistema (GRC)',         evento: 'Abre la alerta de consumo cayendo. Sube a crítica. Hoy mide 42% → 25% → 12% en tres cortes.', tipo: 'problema' },
    { fecha: '14 oct 2026',       responsable: 'Sistema (GRC)',         evento: 'Abre la alerta de llamadas sin contestar: 59,429 de 128,812 (46.1%) entre el 1 ene y el 14 sep. Es el mismo hecho que esta auditoría mide, visto desde la ficha.', tipo: 'problema' },
    { fecha: '16 nov 2026',       responsable: 'Sistema (GRC)',         evento: 'Abre la alerta de facturación a la baja: downgrade en marzo, abril, agosto y septiembre, dos de ellos consecutivos.', tipo: 'problema' },
    { fecha: '27 nov 2026',       responsable: '—',                     evento: 'Vence el plazo que compartían las tres alertas críticas. Nadie registró el contacto. Las tres siguen abiertas.', tipo: 'problema' },
    { fecha: '30 nov 2026',       responsable: 'Experiencia al Cliente', evento: 'Auditoría integral con 11 meses (v2.0). La falla se redimensiona de 15 días a 7 meses y se cruza con el GRC y las alertas de la ficha.', tipo: 'neutral' },
  ],

  /* ── Perfil del cliente ──────────────────────────────────────– */
  perfil_campos: [
    { label: 'Razón social',          value: 'Ancona Autopartes S.A. de C.V.' },
    { label: 'Giro',                  value: 'Refaccionarias — refacciones de gama alta y media' },
    { label: 'Alcance geográfico',    value: 'Península de Yucatán: Quintana Roo, Yucatán y Campeche. 25 oficinas propias según ficha; 22 números en el CDR' },
    { label: 'MRR institucional',     value: '$18,516/mes (GRC, corte nov 2026). La ficha `cuentas` trae $15,070 y está desactualizada' },
    { label: 'Movimiento en el GRC',  value: 'Downgrade · de $26,126 a $18,516 en el año · pérdida neta $7,610 · clasificación AAA' },
    { label: 'CID Zoho Desk',         value: '24924 · consecutivo F4' },
    { label: 'Antigüedad',            value: 'Cliente desde el 16 de septiembre de 2019 (7 años)' },
    { label: 'KAM Callpicker',        value: 'Fátima' },
    { label: 'Health Score',          value: '76/100 — actividad 82, adopción 96, pago 90, relacional 4. El relacional es el que arrastra' },
    { label: 'Contacto principal',    value: 'Juan Antonio Montemayor Tapia, Coordinador de Telecomunicaciones. Segundo contacto: Iván Enrique Cardeña Camelo, Jefe de CAM' },
    { label: 'Concentración',         value: 'CAM Talleres 63.1% y CAM YUCAM 19.7% del tráfico; las otras 20 líneas se reparten el 17%' },
    { label: 'Alertas abiertas',      value: '4 al 30 nov 2026: tres críticas (consumo, facturación, llamadas sin contestar) y una media (silencio de 30 días)' },
    { label: 'Tickets',               value: '45 históricos, solo 2 por falla de servicio' },
    { label: 'Reuniones',             value: 'Ninguna en siete años' },
  ],

  necesidad_negocio: 'Recepción centralizada de altísimo volumen: 153,014 llamadas entrantes en once meses contra 5,371 salientes. El teléfono es el 96.6% de toda su actividad y la puerta de entrada de la venta —en la única ventana con motivo etiquetado, el 80% eran consultas de cotización o existencia—. Pero la necesidad que este corte demuestra con más fuerza no es de automatización, es de VISIBILIDAD: una falla que le cortó a la mitad la capacidad de atender estuvo siete meses sin que nadie, de ninguno de los dos lados, la viera. Cualquier propuesta de automatizar que no venga con monitoreo deja el próximo incidente igual de ciego.',

  potencial_corto: [
    'Registrar un contacto real con el cliente YA: es lo que cierra dos de las tres alertas críticas, y su plazo venció el 27 de noviembre.',
    'Auditar el ruteo de las siete sucursales que no se beneficiaron de la corrección de julio: Lakin, Nichupté, Valladolid, Playa1, Progreso, Cancún y Tizimín, entre 30% y 47% de pérdida.',
    'Preguntar qué cambió en su operación para que el consumo de minutos cayera 72% en tres cortes. Es la única de las tres alertas cuya causa no se puede deducir de los datos de llamadas.',
    'Aclarar la contradicción de adopción antes de proponer nada: la ficha dice 1/6 módulos y el detalle lista 3 en «Alto», y nuestra tabla `cuentas` trae IA de Voz en falso mientras el cliente dice que le subió la factura por ella.',
  ],
  potencial_largo: [
    'Activar IA de Voz donde la pérdida residual lo justifica. No es una venta nueva: ya está contratada en nivel «Alto», y Lakin sigue perdiendo 47% de sus llamadas. La conversación es por qué no está rindiendo, no por qué comprarla.',
    'Protocolo de devolución de llamada: 94.9% de 60,835 perdidas nunca se recontactaron. Es la brecha de proceso más grande y mejor cuantificada del reporte.',
    'Activar las 7 bandejas de Callpicker Chat sin un solo mensaje, sobre 510 agentes ya contratados.',
    'Integración API con el catálogo, para resolver de punta a punta la consulta de cotización/existencia por voz y chat.',
    'Revisión mensual conjunta del Panel Administrador con el KAM: que el próximo problema de esta magnitud se detecte en semanas y no en siete meses.',
  ],

  tacticas: [
    {
      nombre:      'Empezar por lo que está bien, no por el hallazgo',
      descripcion: 'Abrir con la operación actual: 3.8%–6.9% de pérdida mensual desde agosto es una cifra sana, y la corrección de julio funcionó. Solo después introducir que la falla había durado siete meses.',
      impacto:     'Alto — entrar directo con «perdieron 58,678 llamadas» pone al cliente a defenderse. La credibilidad se construye reconociendo primero lo que resolvieron.',
    },
    {
      nombre:      'El consumo caído como apertura neutral',
      descripcion: '«Noté que su consumo de minutos bajó mucho, ¿cambió algo de su lado?» Abre la puerta a hablar de ruteo y de canal sin que suene a reclamo, y es además una de las tres alertas críticas.',
      impacto:     'Alto — convierte una señal de riesgo comercial en una pregunta de servicio, y la respuesta decide si hay que ajustar plan o recuperar tráfico.',
    },
    {
      nombre:      'Activación, no venta',
      descripcion: 'IA de Voz y Panel Administrador ya están contratados en nivel «Alto». El ángulo no es «deberían comprar esto», sino «ya lo tienen y aquí está la evidencia de que no está rindiendo donde más se necesita».',
      impacto:     'Alto — una conversación de servicio genera menos resistencia que una de venta, y aquí los datos la sostienen sin forzar nada.',
    },
    {
      nombre:      'Anclar el piloto en las sucursales pequeñas',
      descripcion: 'Lakin, Nichupté, Progreso: bajo volumen, baja inversión relativa, fácil de aprobar como ajuste antes de escalar a toda la cadena.',
      impacto:     'Medio-Alto — éxito rápido y barato, y es exactamente donde la pérdida residual está.',
    },
    {
      nombre:      'El dato cultural, para reabrir la relación',
      descripcion: 'En el LinkedIn corporativo se menciona a «Don Jorge Ancona», el fundador, como figura activa; medios del sector lo describen como impulsor del crecimiento de la empresa en el sureste. Es una vía de entrada en una cuenta con cero reuniones en siete años.',
      impacto:     'Medio — no vende nada por sí solo, pero da un motivo de conversación que no es un reclamo ni una propuesta.',
    },
  ],

  senal_alarma: 'TRES ALERTAS GRC CRÍTICAS ABIERTAS Y VENCIDAS. Consumo de minutos -72% en tres cortes (abierta el 6 oct), facturación a la baja dos meses seguidos (16 nov) y 46.1% de llamadas sin contestar en la ventana ene–sep (14 oct). Las tres compartían plazo el 27 de noviembre de 2026 y ninguna se cerró. Hay además una cuarta de severidad media por 60 días de silencio. El GRC clasifica la cuenta como Downgrade: de $26,126 a $18,516 en el año. Siete años sin una reunión registrada. La falla técnica está resuelta; lo que está abierto es la relación.',

  /* ── Problema Raíz ───────────────────────────────────────────── */
  problema_raiz: 'Nadie estaba mirando. Una falla que le cortó a la mitad la capacidad de atender duró siete meses sin que la viera ni Ancona ni Callpicker; se encontró dos veces por auditoría forense del CDR, nunca por monitoreo.',
  problema_raiz_detalle: 'El problema de fondo no es de ruteo —eso ya se corrigió— sino de visibilidad, y tiene dos caras. Del lado del cliente: el Panel Administrador figura en nivel «Alto» de adopción y aun así nadie reaccionó a siete meses de 50% de pérdida, lo que apunta a un problema de hábito y no de producto; la solución es capacitación, alertas push o un reporte automático, no vender el módulo otra vez. Del lado de Callpicker: la alerta automática del GRC marcó el hecho como crítico el 14 de octubre, casi tres meses DESPUÉS de que el problema se hubiera corregido por otras razones. Mientras ninguna de las dos caras cambie, el próximo incidente —en cualquier sucursal y de cualquier tipo— corre el mismo riesgo de pasar desapercibido, y las siete sucursales que siguen entre 30% y 47% de pérdida son la prueba de que todavía hay algo que nadie está mirando.',

  flujo_real: [
    { fase: 'Ene–19 jul 2026',    area: 'Ruteo',          accion: 'CAM Talleres y CAM YUCAM sin destino de enrutamiento asignado', resultado: '42%–57% de pérdida mensual sostenida, unas 58,678 llamadas' },
    { fase: '20 jul 2026',        area: 'Técnica (Ancona)', accion: 'Se activan los destinos «Jorge QROO» y «Jorge YUCAM»',         resultado: 'La pérdida cae a 5.1% y se sostiene. Sin aviso a Callpicker' },
    { fase: '20 jul–30 nov 2026', area: 'Operación',      accion: 'Operación corregida en las dos grandes, no en las pequeñas',   resultado: '3.8%–6.9% mensual global, pero siete sucursales entre 30% y 47%' },
    { fase: 'Llamada perdida',    area: 'Proceso',        accion: 'No existe protocolo de devolución',                            resultado: '94.9% de 60,835 perdidas nunca se recontactaron' },
    { fase: 'Llamada contestada', area: 'Calidad',        accion: 'La encuesta posterior casi nunca se completa',                 resultado: '95% de las contestadas sin ninguna señal de satisfacción' },
  ],
  comparativo: [
    { metrica: 'Pérdida mensual ene–19 jul',      real: '52.8% (58,678 llamadas)', ideal: '<5%' },
    { metrica: 'Pérdida desde el 20 jul',         real: '5.1%',                    ideal: '<3%' },
    { metrica: 'Sucursales con pérdida residual', real: '7, entre 30% y 47%',      ideal: 'Ninguna por encima del 10%' },
    { metrica: 'Devolución de llamada perdida',   real: '5.1% (3,079 de 60,835)',  ideal: '>50%' },
    { metrica: 'Contestadas con evaluación',      real: '5%',                      ideal: '>30%' },
    { metrica: 'Consumo de la bolsa de minutos',  real: '12% (922 de 8,000)',      ideal: '>70% o ajustar el plan' },
    { metrica: 'Reuniones registradas en 7 años', real: '0',                       ideal: 'Trimestral' },
  ],

  plan_inmediato: [
    { accion: 'Registrar un contacto real por un canal que llegue al cliente. El plazo de las tres alertas críticas venció el 27 de noviembre y ninguna se cerró', responsable: 'Fátima', criterio: 'Seguimiento registrado en la ficha con fecha, canal y resultado; al menos dos de las tres alertas cerradas en el siguiente pase' },
    { accion: 'Auditar con Soporte el ruteo de Lakin, Nichupté, Valladolid, Playa1, Progreso, Cancún y Tizimín', responsable: 'Fátima + Soporte', criterio: 'Ticket con causa raíz documentada para las siete sucursales' },
    { accion: 'Preguntarle al cliente qué cambió para que el consumo cayera 72% en tres cortes', responsable: 'Fátima', criterio: 'Respuesta registrada que distinga entre menos demanda, cambio de canal o secuela del ruteo' },
    { accion: 'Aclarar con Producto la contradicción de adopción: 1/6 módulos en el encabezado contra 3 en nivel «Alto» en el detalle, y `tiene_ia_voz` en falso en nuestra tabla `cuentas`', responsable: 'Fátima + Producto', criterio: 'Una sola versión de qué módulos están activos, antes de proponer cualquier módulo' },
  ],
  plan_mediano: [
    { accion: 'Piloto de IA de Voz dirigido a las sucursales de pérdida residual', responsable: 'Fátima + Implementación', criterio: 'Pérdida por debajo del 10% en las siete sucursales en el mes siguiente' },
    { accion: 'Activar protocolo de devolución de llamada perdida', responsable: 'Cliente (operación)', criterio: 'Devolución registrada en ≥50% de las perdidas del mes' },
    { accion: 'Revisar el patrón de evaluación negativa de Josefina Del Rosario Uc Chan con su líder, como capacitación y no como sanción', responsable: 'Cliente (operación)', criterio: 'Tasa por debajo del 10%, al nivel del resto del equipo' },
    { accion: 'Activar las 7 bandejas de Callpicker Chat sin uso, sobre los 510 agentes ya contratados', responsable: 'Fátima + Implementación', criterio: 'Las 14 bandejas con actividad medible en un corte' },
  ],
  plan_estrategico: [
    { accion: 'Revisión mensual conjunta del Panel Administrador con el KAM', responsable: 'Fátima', criterio: 'Tres revisiones consecutivas con minuta; el próximo desvío detectado en semanas' },
    { accion: 'Integración API del catálogo a los canales de voz y chat ya activos', responsable: 'Integraciones', criterio: 'Consulta de cotización/existencia resuelta sin intervención humana' },
    { accion: 'Reactivar la relación comercial con al menos una reunión formal, apoyándose en el dato cultural de «Don Jorge Ancona»', responsable: 'Fátima', criterio: 'Primera reunión registrada en siete años, con minuta' },
    { accion: 'Decidir el plan de minutos: o el consumo vuelve, o se reasigna presupuesto de la bolsa a módulos que resuelvan lo que sí le duele', responsable: 'Fátima + Dirección', criterio: 'Plan ajustado con el cliente de acuerdo, sin pérdida de MRR no decidida' },
  ],
  areas_oportunidad: [
    { area: 'Activación de IA de Voz donde hay pérdida residual', impacto: 'Alto — ya está contratada; cierra la brecha entre la adopción reportada y lo que mide el CDR', responsable: 'Fátima' },
    { area: 'Protocolo de devolución de llamada',                 impacto: 'Muy Alto — 94.9% de 60,835 perdidas sin recontactar es la brecha mejor cuantificada del reporte', responsable: 'Cliente + SAC' },
    { area: 'Las 7 bandejas de Chat sin un solo mensaje',         impacto: 'Alto — inversión ya hecha (510 agentes) y subutilizada en más de la mitad', responsable: 'Implementación' },
    { area: 'Monitoreo y hábito de revisión del Panel',           impacto: 'Alto — es lo único que evita que el próximo incidente dure otros siete meses', responsable: 'Fátima' },
    { area: 'Reasignación del presupuesto de minutos',            impacto: 'Medio-Alto — paga 8,000 minutos y usa 922; hay con qué financiar sin pedir gasto nuevo', responsable: 'Fátima + Dirección' },
  ],

  perfiles: [
    { nombre: 'Juan Antonio Montemayor Tapia', rol: 'Coordinador de Telecomunicaciones — contacto principal', color: '#6366f1', campos: [
      { label: 'Último contacto', value: '1 de octubre de 2026, por WhatsApp. Dijo que todo estaba en orden y que el incremento de facturación «por lo de su AV» era esperado' },
      { label: 'Responsable de',  value: 'La configuración telefónica y la interlocución técnica con Callpicker' },
    ] },
    { nombre: 'Iván Enrique Cardeña Camelo', rol: 'Jefe de CAM — segundo contacto registrado', color: '#f59e0b', campos: [
      { label: 'Por qué importa', value: 'CAM Talleres y CAM YUCAM son el 83% del tráfico y fueron las dos sucursales de la falla' },
    ] },
    { nombre: 'Fátima (KAM Callpicker)', rol: 'Gestora de la cuenta', color: '#22c55e', campos: [
      { label: 'Situación',     value: '5 seguimientos registrados, 0 reuniones en siete años, 60 días desde el último contacto' },
      { label: 'Lo que le toca', value: 'Cerrar las tres alertas críticas vencidas registrando contacto real, y abrir la conversación de ruteo residual' },
    ] },
    { nombre: '«Don Jorge Ancona» (fundador)', rol: 'Figura activa en la narrativa de la empresa — dato de entrada, no contacto', color: '#8a9099', campos: [
      { label: 'De dónde sale', value: 'LinkedIn corporativo y medios del sector, recogido en las observaciones KAM de la ficha. No está confirmado como interlocutor' },
    ] },
  ],

  foda: {
    fortalezas: [
      'Capacidad de reacción técnica demostrada: la corrección del 20 de julio resolvió la falla en las dos sucursales principales y se sostiene cuatro meses después',
      'Volumen de demanda alto y estable en la operación actual, del orden de 350 llamadas al día',
      'Siete años de relación con pagos al corriente y solo 2 de 45 tickets por falla de servicio',
      'Health Score 76/100 con diagnóstico completo (6/6 criterios medidos)',
      'Tres módulos digitales ya contratados en nivel «Alto»: la conversación de valor no empieza desde cero',
    ],
    oportunidades: [
      'El consumo caído (-72%) abre la conversación de reasignar presupuesto sin pedir gasto adicional',
      'Siete sucursales entre 30% y 47% de pérdida: candidatas claras y fáciles de justificar para un piloto',
      '94.9% de llamadas perdidas sin devolución — oportunidad concreta y cuantificada de recuperación de contacto',
      '7 de 14 bandejas de Chat sin un solo mensaje, con 510 agentes ya contratados',
      'El dato cultural de «Don Jorge Ancona» da una vía de entrada en una cuenta sin reuniones',
    ],
    debilidades: [
      'La falla tardó siete meses en resolverse sin que ningún mecanismo —de Ancona o de Callpicker— la detectara',
      'Solo el 5% de las contestadas deja evaluación medible: la brecha de visibilidad de calidad es tan grande como lo era la de pérdida',
      'Una agente concentra 24.6% de evaluaciones negativas sin que conste ninguna intervención',
      'Siete años sin una sola reunión y 60 días desde el último contacto; el score relacional está en 4 de 100',
      'Actividad saliente marginal: 5,371 llamadas en once meses, sin relación con la crisis entrante y sin usarse para recuperar lo perdido',
    ],
    amenazas: [
      'Tres alertas GRC críticas abiertas y vencidas: consumo cayendo, facturación a la baja y casi la mitad de las llamadas sin contestar',
      'Downgrade en cuatro meses del año, dos consecutivos. El GRC registra $7,610 de pérdida neta sobre un MRR de $18,516: una cuenta renegociándose sola',
      'Si el esquema nuevo de ruteo («Jorge QROO» / «Jorge YUCAM») falla o se satura, el patrón histórico dice que la pérdida puede volver a 50%–60% sin que haya una alerta temprana fiable',
      'Siete años sin una reunión dejan la cuenta expuesta a que un competidor con mejor seguimiento capture la relación antes de que Callpicker la reactive',
    ],
  },

  conclusion: 'La falla técnica está resuelta y bien resuelta: la corrección de julio aguanta cuatro meses de datos. Lo que sigue abierto es otra cosa. Primero, que la falla durara siete meses sin que nadie de ninguno de los dos lados la viera, y que siete sucursales sigan entre 30% y 47% de pérdida, dice que el monitoreo no existe — ni del lado del cliente, que tiene el Panel en «Alto» y no reaccionó, ni del nuestro, cuya alerta llegó tres meses después del arreglo. Segundo, y más urgente para esta semana: tres alertas críticas vencieron el 27 de noviembre sin que nadie registrara un contacto, en una cuenta con siete años de relación y cero reuniones. La conversación correcta no es de venta sino de servicio, y empieza reconociendo lo que el cliente resolvió bien.',
  pierde: [
    '58,678 llamadas entrantes en los siete meses de la falla, y 60,835 en los once meses del periodo',
    'El contacto con el 94.9% de quienes llamaron y no fueron atendidos: 57,756 llamadas que nunca se devolvieron',
    'Visibilidad de su propia calidad: 95% de las llamadas que sí contesta no deja ninguna señal de satisfacción',
    'Presupuesto: paga una bolsa de 8,000 minutos y usó 922 en el último corte',
  ],
  gana: [
    'Pérdida de 52.8% a 5.1% en la operación corregida, sostenida cuatro meses',
    'Las siete sucursales residuales bajando al nivel de las dos grandes, con IA de Voz que ya está contratada',
    'Recuperación de contacto con protocolo de devolución, sobre la brecha mejor cuantificada del reporte',
    'Detección en semanas y no en siete meses, con revisión mensual del Panel junto al KAM',
  ],
  recomendacion_central: 'Esta semana: registrar un contacto real que cierre las alertas vencidas, y abrir con lo que el cliente resolvió bien antes de contarle que la falla duró siete meses. Después: auditar las siete sucursales residuales y activar IA de Voz donde ya está contratada y no está rindiendo. No es una venta, es una activación — y cualquier propuesta tiene que venir con monitoreo, porque el hallazgo de fondo no es el ruteo, es que nadie estaba mirando.',

  /* ── Documentos adjuntos ─────────────────────────────────────── */
  documentos: [
    {
      nombre: 'Auditoría integral de llamadas 2026 (11 meses) — ACTUAL',
      ruta: '/auditorias/Auditoria-Ancona-Autopartes-2026.html',
      descripcion: '153,014 llamadas entrantes y 5,371 salientes del 1 ene al 30 nov 2026. Redimensiona la falla de ruteo de 15 días a 7 meses y cruza con las alertas GRC de la ficha. Publicado con sus notas de conciliación visibles: dos correcciones de texto y una tabla que no cierra por 1,000 llamadas.',
    },
    {
      nombre: 'Reporte forense de llamadas, ago 2026 (v1.0 — superado)',
      ruta: '/auditorias/Ancona_Autopartes_Reporte_Llamadas_1.docx',
      descripcion: 'La primera auditoría, sobre un CDR de un mes (5 jul – 4 ago 2026). Se conserva porque es lo que se le presentó al cliente en agosto: concluía «incidente de 15 días», que es lo que ese corte permitía ver. El documento de arriba lo corrige con once meses.',
    },
  ],
}
