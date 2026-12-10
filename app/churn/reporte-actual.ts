import type { ChurnReporte } from './tipos'

/* ══════════════════════════════════════════════════════════════════════════
   CORTE VIGENTE · SEMANA 32 DE ANÁLISIS DATA · al 8 de diciembre de 2026
   ══════════════════════════════════════════════════════════════════════════

   ESTE CORTE TRAE DOS MESES Y LA PANTALLA TIENE UN JUEGO DE SLOTS. La regla
   la fija el propio documento: noviembre viene como CIERRE («¿Cómo cerró
   noviembre?») y diciembre como MES EN CURSO («¿Cómo vamos esta semana?»).
   Los slots se llenan con DICIEMBRE, que es el periodo vigente, y noviembre
   viaja entero en las notas con su rótulo. Mezclarlos sumaría dos meses
   distintos en «Total en riesgo». [[churn-analisis-data]]

     · Vista general (Nov 3.3 / acum 25.0) → `grc.evolucion` + acumulado
     · DIC · Pendientes top 10 (169)       → `pendientes` + sus totales reales
     · DIC · Estatus Activo/Soft/Hard      → NINGÚN SLOT. Va en la nota.
     · DIC · Cancelados top 5 (8)          → `cancelados` + `canceladosCasosReal`
     · DIC · Downgrades (18 vs 1)          → `downgrades` + sus totales reales
     · NOV · cierre, comparativo y top 10  → NINGÚN SLOT. Va en las notas.

   LA TRAMPA DE ESTE CORTE ES LA MISMA DE LA S31 Y LA S24: LOS SUSPENDIDOS
   ESTÁN DENTRO DE LOS PENDIENTES. Los 14 Soft + 3 Hard de diciembre
   ($27,606) son un desglose de los 169, no una población paralela —y lo
   prueba la suma: 152 + 14 + 3 = 169 exactos—. `Total en riesgo` suma
   `totalPendiente + totalDowngrades + totalSuspendidos`, así que llenar los
   dos slots habría contado $27,606 dos veces. Van en la nota y la tarjeta
   dice «no reportado». [[feedback-cero-sin-medicion]]

   LOS DOWNGRADES NO LLEVAN CUBO DE CIERRE, Y ES DELIBERADO. El tablero
   reporta 18 clientes / $26,841; la validación semanal confirma UNO / $7,440.
   Los otros 17 no son un «resto» por nombrar: el corte dice que adquirieron
   productos antes de su corte de facturación, o sea que NO son downgrades.
   Derivar aquí la fila de cierre que este módulo deriva en todos los demás
   cortes publicaría $19,401 de pérdida que el propio corte niega. Por eso
   `downgradeTotalReal` es el CONFIRMADO y la cifra del tablero va en la nota,
   nombrada como lo que es. [[feedback-cero-sin-medicion]]

   NOVIEMBRE VA EN SU TERCERA LECTURA: 15.5% → 5.0% → 3.3%. No mejoró tres
   veces: es el mes vivo y los clientes pagaron. El corte lo rotula «mes
   corriendo, no definitivo» y dice que se define al cierre de diciembre. Por
   eso noviembre NO entra en `grc.evolucion`, que es serie de meses CERRADOS.
   [[regla-churn-mes-vencido]]

   LA TASA ANTERIOR NO VIENE Y NO SE ARRASTRA. El corte dice literalmente que
   «la tasa de la revisión anterior queda sin dato en el material recibido».
   `anterior` se deja sin definir: poner el 24.7% de la semana 30 sería
   inventar que este corte lo dijo.

   CONCILIADO con `scripts/concilia-churn-s32.py`: 0 comprobaciones fallidas y
   12 avisos, todos dentro de las notas. Un aviso que se queda en la consola es
   un aviso que nadie leyó.
   ══════════════════════════════════════════════════════════════════════════ */

export const REPORTE_S32_DIC_2026: ChurnReporte = {
  id: 's32-diciembre-2026',
  periodo: 'Semana 32 · Dic 2026',
  fecha: '08/12/2026',
  notas: 'Radar de churn con corte al 8 de diciembre de 2026, 4:00 p.m. Trae '
    + 'DOS periodos: el cierre de noviembre (90 clientes, $106,554) y '
    + 'diciembre en curso (177 clientes, $323,788). Las tarjetas muestran '
    + 'DICIEMBRE, que es el periodo vigente; noviembre va completo en las '
    + 'notas. DICIEMBRE ES EL MES VIVO: el 98% de lo que mide ($317,615 de '
    + '$323,788) son clientes que aún no cancelan, o sea retraso de cobranza, '
    + 'no bajas. Novedad del corte: desde esta semana cada cliente se cruza '
    + 'con el admin de Callpicker, y si su vencimiento es posterior al corte '
    + 'se considera pagado y sale del churn. Fuentes del propio corte: Zoho '
    + 'Analytics (DT_Churn/etiquetas y DT_Churn/movimiento por artículo), '
    + 'admin de Callpicker (estatus, vencimiento y pagos, copia de la noche '
    + 'anterior) y Zoho Invoice en los casos grandes. Importes en MXN, MRR '
    + 'mensual, redondeados a pesos.',
  notaRemitente: 'Equipo Data',

  /* Medida con GET antes de pegarla: contesta 200. La de dos ceros menos
     (`2454430007094051`), que llegó en el HTML de la S31, sigue dando 404.
     Zoho contesta 400 a un HEAD de las dos por igual, así que un guardia que
     mida con HEAD no distingue nada. [[feedback-probar-al-reves]] */
  tableroUrl: 'https://marketingplus.zoho.com/reports/open-view/245443000007094051',

  /* El HTML original, publicado con `scripts/publica-anexo-churn.py` en
     `public/docs/` —detrás del middleware y fuera del precache del PWA,
     porque trae nombres e importes de cliente—. [[pwa-documentos-cliente]] */
  anexoUrl: '/docs/Radar-Churn-Diciembre-2026.html',

  /* ── PENDIENTES DE PAGO · DICIEMBRE ────────────────────────────────────
     Top 10 de 169, y cierran al declarado con el cubo. Este corte publica
     DÍAS SIN PAGAR, no fecha de última factura ni meses de relación, así que
     `mesesActivo` queda en 0 y la pantalla pinta «no reportado».

     OJO CON LOS DÍAS: no son comparables con los de la S31. Cinco clientes
     repiten AL PESO y a los cinco les BAJAN los días (COESPRO 46→21, MY NEXT
     STEP 38→13, RANCH MART 38→13, Taquería El Pariente 65→10, GeoUAV 63→8).
     La S32 declara que los cuenta «desde el vencimiento en el admin»; la S31
     los contaba de otra forma. Mismo rótulo, otra medida: nadie mejoró. */
  pendientes: [
    { cliente: 'Ancona Autopartes',          monto: 18516, mesesActivo: 0, ultimaFactura: '3 días · Activo' },
    { cliente: 'Universidad UniverMilenium', monto: 18514, mesesActivo: 0, ultimaFactura: '39 días · Hard Suspend' },
    { cliente: 'Finsus Cross Selling',       monto: 17335, mesesActivo: 0, ultimaFactura: '44 días · Activo' },
    { cliente: 'FabricAir Latin America',    monto: 16154, mesesActivo: 0, ultimaFactura: '14 días · Activo' },
    { cliente: 'Cintas Cove',                monto: 13560, mesesActivo: 0, ultimaFactura: '7 días · Activo' },
    { cliente: 'ALARMAS GUARDIAN',           monto: 11324, mesesActivo: 0, ultimaFactura: '7 días · Activo' },
    { cliente: 'GRUPO 2711',                 monto: 10048, mesesActivo: 0, ultimaFactura: '3 días · Activo' },
    { cliente: 'Medicall Expert',            monto: 8067,  mesesActivo: 0, ultimaFactura: '7 días · Activo' },
    { cliente: 'Linden',                     monto: 6522,  mesesActivo: 0, ultimaFactura: '1 día · Activo' },
    { cliente: 'HumanSmart Consulting',      monto: 5968,  mesesActivo: 0, ultimaFactura: '2 días · Activo' },
    { cliente: '+ Resto de los 169 pendientes (159 clientes)', monto: 191607, mesesActivo: 0, ultimaFactura: 'Ver tablero' },
  ],
  pendientesTotalReal:   317615,
  pendientesCuentasReal: 169,
  pendientesColumnaFecha: 'Días sin pagar · Estatus',
  pendientesEtiqueta: 'Churn CONFIRMADO de diciembre que todavía NO cancela '
    + '(98% del churn del mes) — importe = MRR al inicio del contrato de cada '
    + 'cliente, no la factura vigente. Este corte NO publica tramos de '
    + 'antigüedad de saldo',

  /* ── CANCELADOS · DICIEMBRE ────────────────────────────────────────────
     Cinco de ocho ($5,416 = 88%) más el cubo de los tres restantes ($757),
     que son justamente los dos «con tres meses o menos» que el corte
     menciona: las cinco nombradas tienen 14 meses o más. `acumulado` en 0
     porque el corte no publica lo facturado histórico: la pantalla pinta «—». */
  cancelados: [
    { cliente: 'Instal México',  mrr: 2725, mesesActivo: 91,  acumulado: 0 },
    { cliente: 'Grupo SPH',      mrr: 979,  mesesActivo: 14,  acumulado: 0 },
    { cliente: 'Remax Platino',  mrr: 734,  mesesActivo: 80,  acumulado: 0 },
    { cliente: 'Depelle',        mrr: 489,  mesesActivo: 111, acumulado: 0 },
    { cliente: 'Dr. Foot',       mrr: 489,  mesesActivo: 61,  acumulado: 0 },
    { cliente: '+ Resto de las 8 cancelaciones (3 clientes)', mrr: 757, mesesActivo: 0, acumulado: 0 },
  ],
  canceladosCasosReal: 8,

  /* ── DOWNGRADES · DICIEMBRE ────────────────────────────────────────────
     UNA SOLA FILA Y SIN CUBO DE CIERRE. Ver la cabecera: los 17 restantes
     del tablero no son un resto por nombrar, son casos que el propio corte
     descarta. `downgradeTotalReal` es el CONFIRMADO. */
  downgrades: [
    { cliente: 'Publicidad en Buscadores', perdida: 7440, nota: 'EL ÚNICO DOWNGRADE QUE LA VALIDACIÓN SEMANAL CONFIRMA: −48%, se queda con poco más de la mitad de lo que facturaba. Y NO ES UNA SORPRESA PARA NOSOTROS: es la cuenta F17 de la cartera CS, y el 9 de diciembre el motor de alertas la encendió por un folio ABIERTO DESDE HACE 34 DÍAS titulado «Re: Ajuste de plan Callpicker». Dos fuentes independientes —el tablero de Data y el Registro de comunicaciones— están mirando el mismo ajuste de plan, y el folio sigue sin cerrarse. Su auditoría además mide que los 4 teléfonos que publica son los 4 nuestros.' },
  ],
  downgradeTotalReal: 7440,
  downgradeCasosReal: 1,

  /* Este corte NO publica el desglose por artículo recortado. Se deja vacío
     en vez de arrastrar el de la S31: un bloque heredado se lee como si lo
     hubiera dicho este corte. */
  downgradeArticulos: [],

  grc: {
    /* Serie de meses CERRADOS. Noviembre NO entra: el propio corte lo rotula
       «mes corriendo · no definitivo» y dice que se define al cierre de
       diciembre. Octubre se conserva de la serie anterior con su corrección
       a la vista. */
    evolucion: [
      { mes: 'Agosto',     pct: 2.1 },
      { mes: 'Septiembre', pct: 2.4 },
      { mes: 'Octubre',    pct: 2.8, anterior: 5.5 },
    ],
    acumulado: 25.0,
    /* `anterior` SIN DEFINIR a propósito: el corte declara que la tasa de la
       revisión previa «queda sin dato en el material recibido». Arrastrar el
       24.7% de la semana 30 sería ponerle a este corte una cifra que no dijo. */
    acumuladoEtiqueta: 'Acumulado 2026 hasta Noviembre · suma de tasas, no ponderado',
    notaClave: 'NOVIEMBRE 3.3%, TERCERA LECTURA DEL MISMO MES: 15.5% (S30) → '
      + '5.0% (S31) → 3.3% (S32). No mejoró tres veces — es el mes vivo y los '
      + 'clientes pagaron. El corte lo rotula «mes corriendo, no definitivo» y '
      + 'dice que se termina de definir al cierre de diciembre. · '
      + 'ACUMULADO 25.0% «hasta noviembre»: NO se compara con el 26.6% de la '
      + 'semana 31, que incluía el mes vivo, ni es una tasa ponderada — es una '
      + 'suma de tasas mensuales. Y la tasa de la revisión anterior NO VIENE: '
      + 'el corte dice que «queda sin dato en el material recibido». · '
      + 'LO QUE MIDE DICIEMBRE: $323,788 en 177 clientes, de los que $317,615 '
      + '(98%, 169 clientes) todavía NO cancelan y $6,173 (2%, 8 clientes) sí. '
      + 'Downgrades aparte y fuera del total. · '
      + 'ESTATUS DE LOS 169 PENDIENTES: Activo 152 clientes / $290,009 / 91% / '
      + '4 días promedio sin pagar · Soft Suspend 14 / $7,423 / 2% / 12 días · '
      + 'Hard Suspend 3 / $20,183 / 6% / 29 días. Los 17 suspendidos ($27,606) '
      + 'están DENTRO de los 169, no al lado, y la suma lo prueba: 152+14+3 = '
      + '169. Los promedios sólo cuentan cuentas cuyo vencimiento ya pasó, y '
      + 'el corte llama a sus definiciones de Activo / Soft / Hard '
      + '«provisionales, por confirmar con Dani». · '
      + 'CÓMO CERRÓ NOVIEMBRE: 90 clientes y $106,554, repartidos en Activo '
      + '$7,746 (5 clientes, 7%) · Soft Suspend $38,898 (26, 37%) · Hard '
      + 'Suspend $38,637 (32, 36%) · ya cancelaron $21,273 (27, 20%). Bajó '
      + 'desde los $183,543 del 2 de diciembre, −$76,989, y la razón está en '
      + 'los movimientos: 41 clientes PAGARON $75,575 desde el 2 de diciembre '
      + 'y salen del churn. Siguen pendientes 20 ($16,293), siguen pendientes '
      + 'con otro estatus 41 ($59,625), cancelaron 9 ($6,667) y 2 que estaban '
      + 'cancelados VOLVIERON a pendiente ($9,364). · '
      + 'TOP 10 DE PENDIENTES DE NOVIEMBRE ($45,773, el 54% de los $85,281 que '
      + 'quedan): COESPRO $9,880 (21 días, Hard Suspend, el 12% del bloque) · '
      + 'CENTRO DE ESTUDIOS DE POSGRADO $8,875 (5, Hard) · MY NEXT STEP $7,293 '
      + '(13, Soft) · RANCH MART $4,771 (13, Soft) · TAQUERÍA EL PARIENTE '
      + '$3,500 (10, Activo) · GeoUAV Suministros $2,599 (8, Activo) · Nano '
      + 'Care America $2,357 (13, Soft) · KW Andares $2,280 (18, Hard) · '
      + 'Electrónicos y Más $2,189 (19, Hard) · Maqsar $2,029 (10, Soft). · '
      + 'MOTIVO DE UNA BAJA, PUBLICADO POR EL CORTE: Dr. Foot dice que el '
      + 'servicio se ajustaba mal a sus necesidades y que algunas llamadas '
      + 'tenían fallas de conexión que, según el cliente, le hicieron perder '
      + 'clientes suyos.',
    notaEspecial: '🚨 EL DOWNGRADE CONFIRMADO YA LO TENÍAMOS ENCENDIDO, Y ES LA '
      + 'PRIMERA VEZ QUE LAS DOS FUENTES COINCIDEN EN TIEMPO REAL. Publicidad '
      + 'en Buscadores (F17) es el único downgrade que la validación semanal '
      + 'confirma (−48%, $7,440), y el mismo 9 de diciembre nuestro motor de '
      + 'alertas la encendió por un folio ABIERTO DESDE HACE 34 DÍAS titulado '
      + '«Re: Ajuste de plan Callpicker». El tablero de Data y el Registro de '
      + 'comunicaciones están mirando el mismo ajuste, y el folio sigue sin '
      + 'cerrarse. · CUIDADO CON LA CIFRA DE DOWNGRADES: el tablero reporta 18 '
      + 'clientes y $26,841, la validación confirma UNO y $7,440. Los otros 17 '
      + '($19,401) NO son un resto por nombrar — el corte dice que adquirieron '
      + 'productos antes de su corte de facturación, o sea que no son '
      + 'downgrades. Si alguien cita $26,841 como pérdida del mes, está '
      + 'citando lo que el propio corte descarta. · '
      + 'TRES CUENTAS DE LA MESA CAMBIAN DE CUBO ENTRE CORTES, Y NINGUNA ES '
      + 'UNA CORRECCIÓN. (1) CENTRO DE ESTUDIOS DE POSGRADO (F63, Dan): la '
      + 'semana 31 la publicó como la MAYOR CANCELACIÓN de noviembre ($8,875, '
      + 'AAA) y ésta la trae como PENDIENTE DE PAGO de noviembre, mismo '
      + 'importe, Hard Suspend, 5 días. Cubo contrario con la misma cifra: '
      + 'sigue siendo CANDIDATA a Dormidas y no una baja, y no se mueve sin '
      + 'autorización. (2) ANCONA AUTOPARTES (F4, Fátima): era el 3er '
      + 'downgrade de noviembre ($7,610 netos, 29%) y ahora es el MAYOR '
      + 'pendiente de pago de diciembre ($18,516, Activo, 3 días). Son dos '
      + 'hechos distintos del mismo cliente. (3) GRUPO SPH aparece por CUARTA '
      + 'vez y por fin CANCELADA ($979, 14 meses, segmento A): venía como '
      + 'downgrade de $2,392 al 71% en tres cortes seguidos. La escalera '
      + 'terminó en baja — y NO está en la cartera CS, así que nadie la '
      + 'defendió. · '
      + 'TAQUERÍA EL PARIENTE (C49, Erick) SIGUE CONTRADICIÉNDONOS: está '
      + 'CANCELADO en nuestra base y DATA la trae otra vez como pendiente de '
      + 'pago de $3,500. Lleva dos cortes igual. O cobramos algo que dimos por '
      + 'perdido, o una de las dos fuentes está mal. · '
      + 'DOS DESCUADRES DE CONTEO QUE EL CORTE NO EXPLICA, y son de UN cliente '
      + 'cada uno: de los 112 pendientes del 2 de diciembre, los movimientos '
      + 'explican 111; y los cancelados pasan de 21 a 27 cuando 21 − 2 + 9 = '
      + '28. El corte avisa de que algunos clientes salen al cruzar con el '
      + 'admin pero no dice cuántos, así que el hueco se pregunta, no se '
      + 'rellena. El corte SÍ declara, y con honestidad, otro descuadre de $1 '
      + 'entre sus renglones de pendientes y su resumen. · '
      + '«DÍAS SIN PAGAR» NO SE COMPARA CON EL CORTE ANTERIOR: cinco clientes '
      + 'repiten al peso y a los cinco les BAJAN los días (COESPRO 46→21, MY '
      + 'NEXT STEP 38→13, RANCH MART 38→13, Taquería El Pariente 65→10, GeoUAV '
      + '63→8). La semana 32 los cuenta desde el vencimiento en el admin; la '
      + '31 los contaba de otra forma. Mismo rótulo, otra medida: nadie '
      + 'mejoró. · LO QUE SÍ ES UNA CONFIRMACIÓN INDEPENDIENTE: la columna '
      + '«semana previa» de este corte reproduce AL PESO lo que publicamos en '
      + 'la semana 31 —$158,295 en 112 pendientes y $25,248 en 21 '
      + 'cancelados—, así que la transcripción de aquel corte fue correcta.',
  },
}
