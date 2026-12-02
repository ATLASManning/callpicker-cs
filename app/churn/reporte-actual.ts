import type { ChurnReporte } from './tipos'

/* ══════════════════════════════════════════════════════════════════════════
   CORTE VIGENTE · SEMANA 31 DE ANÁLISIS DATA · al 1 de diciembre de 2026
   ══════════════════════════════════════════════════════════════════════════

   LO QUE TRAE, Y DÓNDE CAE CADA BLOQUE. El rótulo del correo manda, no la
   costumbre: cada tabla va al slot que dice su propio encabezado.
   [[churn-analisis-data]]

     · Vista general (Oct 2.8 / Nov 5.0)  → `grc.evolucion` + acumulado
     · Pendientes de pago · top 10 (112)  → `pendientes` + sus totales reales
     · Estatus Activo/Soft/Hard (112)     → NINGÚN SLOT. Va en la nota.
     · Cancelados · top 10 (21)           → `cancelados` + `canceladosCasosReal`
     · Clientes nuevos ≤3 meses (18)      → NINGÚN SLOT. Va en la nota.
     · Segmentos AAA…C (133)              → NINGÚN SLOT. Va en la nota.
     · Downgrades · top 8 (43)            → `downgrades` + `downgradeArticulos`

   LOS SUSPENDIDOS NO VAN EN `suspendidos`, Y ES LA TRAMPA DE ESTE CORTE. Los
   57 suspendidos (33 soft + 24 hard, $53,312) están DENTRO de los 112
   pendientes de pago, no al lado. `Total en riesgo` de la pantalla suma
   `totalPendiente + totalDowngrades + totalSuspendidos`, así que ponerlos en
   los dos slots habría contado $53,312 dos veces. Van en la nota, y la
   tarjeta de suspendidos dice «no reportado» —que es la verdad: este corte no
   los publica como población aparte—. [[feedback-cero-sin-medicion]]

   NOVIEMBRE ES EL MES VIVO Y SU 5.0% NO ES CHURN CONSUMADO. El 86% de lo que
   mide ($158,295 de $183,543) son clientes que no han cancelado: es cartera
   por cobrar. Por eso noviembre NO entra en `grc.evolucion`, que es serie de
   meses CERRADOS. El salto que importa es el otro: el mes vivo pasó del 15.5%
   de la semana 30 al 5.0% de ésta, y no porque mejorara nada — porque los
   clientes pagaron. [[regla-churn-mes-vencido]]

   OCTUBRE VA EN SU TERCERA LECTURA: 6.1% → 5.5% → 2.8%. La serie guarda la
   anterior en `anterior` para que la corrección se vea, no se tape.

   EL ACUMULADO 26.6% NO ES COMPARABLE CON EL 24.7% DEL CORTE PASADO, y no se
   publica como si lo fuera: aquél era «hasta Octubre» y éste INCLUYE el mes
   vivo. Además no reconstruye como suma de tasas (19.2 + 2.8 + 5.0 = 27.0,
   0.4 puntos de hueco), que es lo que ya sabíamos del acumulado de DATA: es
   una suma de tasas, no un ponderado. [[churn-nivel-cuenta]]

   CONCILIADO con `scripts/concilia-churn-s31.py`: 0 comprobaciones fallidas,
   21 avisos y 8 cosas que este corte no permite decidir, todas dentro de las
   notas. Un aviso que se queda en la consola es un aviso que nadie leyó.
   ══════════════════════════════════════════════════════════════════════════ */

export const REPORTE_S31_NOV_2026: ChurnReporte = {
  id: 's31-noviembre-2026',
  periodo: 'Semana 31 · Nov 2026',
  fecha: '01/12/2026',
  notas: 'Seguimiento del churn de noviembre con corte al cierre del 1 de '
    + 'diciembre: pendientes de pago y su estatus en el admin, cancelaciones, '
    + 'clientes nuevos que se van, segmentos y downgrades. NOVIEMBRE ES EL MES '
    + 'VIVO: el 86% de lo que mide son clientes que aún no cancelan, o sea '
    + 'retraso de cobranza, no bajas. Fuentes del propio corte: Zoho Analytics '
    + '(DT_Churn/etiquetas y DT_Churn/movimiento por artículo) y admin de '
    + 'Callpicker (estatus de la cuenta, corte de la noche anterior). Importes '
    + 'en MXN, MRR mensual, redondeados a pesos.',
  notaRemitente: 'Valeria Zepeda Hernández · Equipo Data',

  /* La liga del HTML que llegó (`2454430007094051`) contesta 404; ésta, 200.
     Se midió con una petición antes de pegarla. */
  tableroUrl: 'https://marketingplus.zoho.com/reports/open-view/245443000007094051',

  /* El HTML que mandó el equipo Data, publicado con
     `scripts/publica-anexo-churn.py` en `public/docs/` —detrás del middleware
     y fuera del precache del PWA, porque trae nombres e importes de cliente—.
     Lleva dentro, declarada, la corrección de su liga al tablero. */
  anexoUrl: '/docs/Radar-Churn-Noviembre-2026.html',

  /* ── PENDIENTES DE PAGO ────────────────────────────────────────────────
     Top 10 de 112, y cierran al declarado con el cubo. Este corte NO publica
     meses de relación de los pendientes ni fecha de última factura: publica
     DÍAS SIN PAGAR desde la fecha de corte, que es lo que va en la columna
     —rotulada con `pendientesColumnaFecha`— y por eso `mesesActivo` queda en
     0, que la pantalla pinta «no reportado». */
  pendientes: [
    { cliente: 'Lineacel',                monto: 37222, mesesActivo: 0, ultimaFactura: '66 días · Activo' },
    { cliente: 'COESPRO',                 monto: 9880,  mesesActivo: 0, ultimaFactura: '46 días · Soft Suspend' },
    { cliente: 'MY NEXT STEP',            monto: 7293,  mesesActivo: 0, ultimaFactura: '38 días · Activo' },
    { cliente: 'RANCH MART',              monto: 4771,  mesesActivo: 0, ultimaFactura: '38 días · Activo' },
    { cliente: 'queplan',                 monto: 4310,  mesesActivo: 0, ultimaFactura: '41 días · Soft Suspend' },
    { cliente: 'TAQUERIA EL PARIENTE',    monto: 3500,  mesesActivo: 0, ultimaFactura: '65 días · Activo' },
    { cliente: 'Municipio de Teoloyucan', monto: 3290,  mesesActivo: 0, ultimaFactura: '45 días · Soft Suspend' },
    { cliente: 'Custodias RJ',            monto: 2920,  mesesActivo: 0, ultimaFactura: '55 días · Hard Suspend' },
    { cliente: 'Hotel cumbres',           monto: 2779,  mesesActivo: 0, ultimaFactura: '51 días · Hard Suspend' },
    { cliente: 'GeoUAV Suministros',      monto: 2599,  mesesActivo: 0, ultimaFactura: '63 días · Activo' },
    { cliente: '+ Resto de los 112 pendientes (102 clientes)', monto: 79731, mesesActivo: 0, ultimaFactura: 'Ver tablero' },
  ],
  pendientesTotalReal:   158295,
  pendientesCuentasReal: 112,
  pendientesColumnaFecha: 'Días sin pagar · Estatus',
  pendientesEtiqueta: 'Churn CONFIRMADO que todavía NO cancela (86% del churn '
    + 'del mes) — importe = MRR al inicio del contrato de cada cliente, no la '
    + 'factura vigente. Este corte NO publica tramos de antigüedad de saldo',

  /* ── CANCELADOS ────────────────────────────────────────────────────────
     Top 10 de 21 ($21,102 = 84%) más el cubo de los 11 restantes ($4,146),
     que la conciliación ubicó SÓLO en los segmentos B y C (B corto $1,321,
     C corto $2,825). `acumulado` en 0 porque este corte no publica lo
     facturado histórico de cada baja: la pantalla pinta «—». */
  cancelados: [
    { cliente: 'CENTRO DE ESTUDIOS DE POSGRADO', mrr: 8875, mesesActivo: 12, acumulado: 0 },
    { cliente: 'DESARROLLADORA ROAI',            mrr: 3349, mesesActivo: 1,  acumulado: 0 },
    { cliente: 'VERITest',                       mrr: 1596, mesesActivo: 33, acumulado: 0 },
    { cliente: 'Novahogar',                      mrr: 1278, mesesActivo: 98, acumulado: 0 },
    { cliente: 'ARIM',                           mrr: 1029, mesesActivo: 2,  acumulado: 0 },
    { cliente: 'VEV Travels',                    mrr: 1029, mesesActivo: 1,  acumulado: 0 },
    { cliente: 'Berri Inmobiliaria',             mrr: 989,  mesesActivo: 6,  acumulado: 0 },
    { cliente: 'Nanuk',                          mrr: 989,  mesesActivo: 36, acumulado: 0 },
    { cliente: 'Ferjer soluciones',              mrr: 989,  mesesActivo: 6,  acumulado: 0 },
    { cliente: 'VRE México',                     mrr: 979,  mesesActivo: 88, acumulado: 0 },
    { cliente: '+ Resto de las 21 cancelaciones (11 clientes)', mrr: 4146, mesesActivo: 0, acumulado: 0 },
  ],
  canceladosCasosReal: 21,

  /* ── DOWNGRADES ────────────────────────────────────────────────────────
     Top 8 de 43 ($49,055 = 81%). Los porcentajes son DECLARADOS por el
     corte: no publica la base de MRR de cada cliente, así que no se pueden
     reconstruir por división. El ingreso perdido es NETO (ya descuenta lo
     que aumentó). */
  downgrades: [
    { cliente: '🔴 Blueservices', perdida: 18399, nota: 'EL 30% DE TODO EL BLOQUE y el mayor downgrade de la serie: 75% de reducción declarada, se queda con el 25% de lo que facturaba. Está en la cartera CS: cid 135456, cuenta C35, de Erick, y la base la tiene en «en_riesgo». Esto se atiende como riesgo de churn, no como un ajuste de plan. VA EN SU TERCERA LECTURA: $24,616.03 en un corte anterior, $18,399.03 en otro y $18,399.00 en éste — las dos últimas son el mismo caso al centavo, la primera no.' },
    { cliente: 'Hospital Santa Rosa', perdida: 7824, nota: '43% de reducción declarada. Está en la cartera CS: cuenta C4, de Erick, y la base la tiene ACTIVA. Segundo downgrade del mes y el único del top 8 que no repite de cortes anteriores.' },
    { cliente: '⚠️ Ancona Autopartes', perdida: 7610, nota: 'DOS FUENTES INDEPENDIENTES DICEN LO MISMO: DATA publica $7,610 netos y 29%, que es EXACTAMENTE la corrección que nuestra auditoría v2.0 le hizo el 30 de noviembre. Cuenta F4, de Fátima, activa. Confirma la corrección; no la contradice.' },
    { cliente: '⚠️ CASTDIM', perdida: 4500, nota: '46% de reducción declarada. REPITE DE UN CORTE ANTERIOR AL MISMO IMPORTE. NO está en la cartera CS, así que el impacto es institucional y no hay asesor asignado que lo defienda.' },
    { cliente: '⚠️ Onilog', perdida: 3538, nota: '56% de reducción declarada. REPITE DE UN CORTE ANTERIOR AL MISMO IMPORTE. Es uno de los dos casos que la semana 28 señalaba quitando el Agente CP Chat. NO está en la cartera CS.' },
    { cliente: '⚠️ Grupo Guía', perdida: 2400, nota: 'TERCER CORTE CONSECUTIVO CON EL MISMO IMPORTE Y EL MISMO PUNTO: $2,400.00 y 30%, reduciendo el paquete Min VyC. La semana 27 lo publicó a $1,600.00 y 25%, la 28 lo corrigió a $2,400.00 y 30%, la 30 lo repitió y ésta otra vez. Como los dos cortes rotulan el mismo noviembre, es la MISMA población re-medida, no doble conteo — lo que dice el dato es que el caso lleva tres revisiones abierto sin resolverse. 90 meses de relación y $203,899.48 facturados (GRC). NO está en la cartera CS.' },
    { cliente: '⚠️ Grupo SPH', perdida: 2392, nota: 'IGUAL QUE GRUPO GUÍA: tercer corte con $2,392.00 y 71%, quitando Agente CP Chat. Se queda con el 29% de lo que facturaba. 14 meses de relación y $42,410.00 facturados (GRC). NO está en la cartera CS, pero SÍ existe en Activaciones 2.0: ID 174954, vendedor Monse.' },
    { cliente: '⚠️ DO ALL MEXICANA', perdida: 2392, nota: '22% de reducción declarada — la más suave del top 8. Un corte anterior la traía a $2,391.97: tres centavos de diferencia, o sea el mismo caso redondeado. Está en la cartera CS: cuenta F21, de Fátima, y la base la tiene en «en_riesgo».' },
    { cliente: '+ Resto de los 43 downgrades (35 casos)', perdida: 11350, nota: 'Cubo de cierre, medido por diferencia: $60,405 declarados − $49,055 del top 8. El corte no publica quiénes son ni cuánto bajó cada uno.' },
  ],
  downgradeTotalReal: 60405,
  downgradeCasosReal: 43,

  /* ── PRODUCTOS RECORTADOS ──────────────────────────────────────────────
     Cierra en las tres columnas: 7 redujeron + 5 cancelaron = 12. Pero es
     SÓLO del top 8 de clientes, no de los 43, y es BRUTA: el propio corte
     avisa que «no incluye productos que aumentaron», mientras el importe de
     arriba sí es neto. Nueve artículos sobre ocho clientes: el cruce NO es
     único, así que no se reparten nombres. */
  downgradeArticulos: [
    { articulo: 'Agente CP Chat',         vecesAfectado: 3, clientes: ['EL ARTÍCULO MÁS GOLPEADO Y EL ÚNICO CON DOS CANCELACIONES: 1 cliente lo REDUJO y 2 lo CANCELARON. Es el mismo artículo que encabezaba la semana 28 (Onilog y Grupo SPH lo quitaban), y los dos siguen en este top 8. El corte no dice quiénes son los tres.'] },
    { articulo: 'Extensión VyC min IP',   vecesAfectado: 2, clientes: ['1 redujo y 1 canceló.'] },
    { articulo: 'DiD Nacional',           vecesAfectado: 1, clientes: ['1 redujo.'] },
    { articulo: 'Extension CE',           vecesAfectado: 1, clientes: ['1 canceló.'] },
    { articulo: 'Extension Callcenter',   vecesAfectado: 1, clientes: ['1 redujo.'] },
    { articulo: 'Plan Celular',           vecesAfectado: 1, clientes: ['1 redujo.'] },
    { articulo: 'paquete Min Voicebot',   vecesAfectado: 1, clientes: ['1 redujo.'] },
    { articulo: 'paquete Min VyC',        vecesAfectado: 1, clientes: ['1 redujo. Es el que Grupo Guía viene reduciendo desde la semana 27.'] },
    { articulo: 'paquete PSTN Nacional',  vecesAfectado: 1, clientes: ['1 canceló.'] },
  ],

  grc: {
    evolucion: [
      { mes: 'Agosto',     pct: 2.1 },
      { mes: 'Septiembre', pct: 2.4 },
      { mes: 'Octubre',    pct: 2.8, anterior: 5.5 },
    ],
    acumulado: 26.6,
    anterior:  24.7,
    /* La etiqueta es el TÍTULO de una tarjeta, no una nota: la primera versión
       metía ahí la explicación entera y el rótulo se comía el KPI. El porqué
       completo vive en `notaClave` y en `notaEspecial`, que es donde se lee. */
    acumuladoEtiqueta: 'Acumulado 2026 hasta Noviembre · incluye el mes vivo',
    notaClave: 'Octubre 2.8% (tercera lectura: 6.1% → 5.5% → 2.8%). Noviembre '
      + '5.0%, MES CORRIENDO Y NO DEFINITIVO: bajó desde el 15.5% de la semana '
      + '30 porque los clientes pagaron, no porque mejorara la retención. '
      + 'Acumulado hasta noviembre 26.6%, que INCLUYE el mes vivo y por tanto '
      + 'no se compara con el 24.7% «hasta Octubre» de la semana 30. · '
      + 'LO QUE EL CORTE MIDE: $183,543 en 133 clientes, de los que $158,295 '
      + '(86%, 112 clientes) todavía NO cancelan y $25,248 (14%, 21 clientes) '
      + 'sí. Downgrades aparte: $60,405 en 43 clientes. · '
      + 'ESTATUS DE LOS 112 PENDIENTES: Activo 55 clientes / $104,983 / 66% / '
      + '50 días promedio sin pagar · Soft Suspend 33 / $37,084 / 23% / 48 '
      + 'días · Hard Suspend 24 / $16,228 / 10% / 53 días. Los 57 suspendidos '
      + '($53,312) están DENTRO de los 112, no al lado. · '
      + 'LOS PROMEDIOS DE DÍAS NO CUBREN A TODOS: se midieron sobre 103 de los '
      + '112 (Activo 52 de 55, Soft 33 de 33, Hard 18 de 24), porque sólo '
      + 'entran los clientes con fecha de corte. Y el corte llama a sus '
      + 'propias definiciones de Activo / Soft / Hard «provisionales, por '
      + 'confirmar con Dani». · '
      + 'SEGMENTOS: A concentra el 39% ($71,239, 39 clientes) · AAA 29% '
      + '($53,390, 3 clientes, de los que $8,875 ya cancelaron) · B 17% '
      + '($30,770, 26) · C 11% ($20,485, 63) · AA 4% ($7,659, 2). Las tres '
      + 'cuentas AAA pesan más que las 63 cuentas C. · '
      + 'CLIENTES NUEVOS QUE YA SE VAN: 18 con 3 meses o menos, $15,716, y 7 '
      + 'de ellos YA cancelaron. Top: DESARROLLADORA ROAI $3,349 (1 mes, ya '
      + 'cancelado, el 21% del bloque) · GeoUAV Suministros $2,599 (2) · '
      + 'Maqsar $2,029 (3) · ZD - Chapur $1,767 (2) · Colibri Turquesa $1,029 '
      + '(0 meses) · ARIM $1,029 (2, cancelado) · VEV Travels $1,029 (1, '
      + 'cancelado) · Datasafe $489 (3, hard suspend) · GRUPO CGBS $379 (1) · '
      + 'Servicios Aduanales del Bajío $359 (3). De los 21 que cancelaron en '
      + 'el mes, 7 tenían 3 meses o menos: un tercio de las bajas son de '
      + 'arranque, no de desgaste.',
    notaEspecial: '🚨 DOS CUENTAS DE LA MESA PIDEN DECISIÓN, Y SON DE SIGNO '
      + 'CONTRARIO. (1) CENTRO DE ESTUDIOS DE POSGRADO (F63, Dan) es la MAYOR '
      + 'cancelación del mes —$8,875, segmento AAA, 12 meses, el 35% del '
      + 'bloque— y nuestra base la tiene en «en_riesgo»: es CANDIDATA a '
      + 'Dormidas, no una baja, y no se mueve sin autorización de dirección. '
      + 'Su expediente se cargó el 30 de noviembre, donde su «factura mensual '
      + '$0» era el dato y no un vacío; los $8,875 son MRR AL INICIO DEL '
      + 'CONTRATO, así que las dos cifras son ciertas. (2) Al revés: TAQUERÍA '
      + 'EL PARIENTE (C49, Erick) está CANCELADO en nuestra base y DATA la '
      + 'trae como pendiente de pago de $3,500 con 65 días sin pagar — o '
      + 'cobramos algo que dimos por perdido, o una de las dos fuentes está '
      + 'mal. · SÓLO 8 DE LOS 133 CLIENTES DEL CORTE CRUZAN CON LAS 227 '
      + 'CUENTAS DE LA MESA CS: Blueservices (C35), Hospital Santa Rosa (C4), '
      + 'Ancona (F4), DO ALL MEXICANA (F21), Lineacel (C), MY NEXT STEP (F36), '
      + 'RANCH MART (Z29) y Taquería El Pariente (C49). El resto del churn del '
      + 'mes es institucional y no tiene asesor que lo defienda. · '
      + 'TRES PENDIENTES REPITEN AL MISMO IMPORTE de cortes anteriores '
      + '(queplan $4,310 · Taquería El Pariente $3,500 · Municipio de '
      + 'Teoloyucan $3,290 · Custodias RJ $2,920) y DOS cambiaron de golpe: '
      + 'Lineacel pasó de $9,618 a $37,222 y COESPRO de $579 a $9,880. Como '
      + 'los dos cortes rotulan el mismo noviembre, repetir es re-medir la '
      + 'misma población, no contar doble; lo que no se decide contando es por '
      + 'qué un pendiente se cuadruplica. · UNA CIFRA QUE NO SE PUEDE '
      + 'RECUPERAR: el correo avisa que «el valor tachado es el de la revisión '
      + 'anterior», y ni el texto ni el HTML que llegaron conservan el tachado. '
      + 'Si una de las dos cifras de la vista general traía valor anterior, se '
      + 'perdió al copiar. No se inventa.',
  },
}
