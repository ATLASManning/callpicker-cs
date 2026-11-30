/* ═══════════════════════════════════════════════════════════════════════
   CHURN A NIVEL CUENTA — dataset del informe «GRC por clasificación»
   GENERADO — no editar a mano.
   Regenerar con: python -I scripts/gen-churn-cuenta.py

   Fuente: 1,269 movimientos de pérdida sobre 1,073 cuentas, del informe «Gross Revenue Churn – 2026 confirmado»
   Corte: 31 de octubre de 2026 · periodo CERRADO enero – octubre 2026
   Noviembre 2026 va APARTE: es mes en tránsito y no se suma a nada.

   Cada cuenta trae `lOct` (pérdida del periodo cerrado) y `lNov` (lo que va
   del mes vivo) por separado, reconstruidos desde sus eventos. Los campos
   `ch`/`dg`/`fr` son los totales ENE–NOV del informe y NO son comparables con
   `lOct`: están para no perder lo que la fuente publica.

   `cons`, `asesor` y `cid` NO vienen del informe: son el cruce por nombre
   normalizado contra las filas `enCartera` de data/grc-zoho.json.
   Un cruce por nombre es INDICATIVO: no mueve una cuenta sola.
═══════════════════════════════════════════════════════════════════════ */

export interface CuentaChurn {
  /** Nombre tal como lo publica el informe. */
  n: string
  /** Clasificación registrada en el movimiento (AAA, AA, A, B, C). */
  cl: string
  /** Meses activo al momento de la pérdida. */
  ten: number
  /** MRR inicial de la cuenta según el informe. */
  mrr: number
  /** Cancelación ENE–NOV (total del informe). */
  ch: number
  /** Downgrade ENE–NOV (total del informe). */
  dg: number
  /** Fraude / reestructura — EXCLUIDO del GRC confirmado. */
  fr: number
  /** Pérdida del periodo CERRADO (ene–oct). Es la cifra que se usa. */
  lOct: number
  /** Pérdida de NOVIEMBRE, mes en tránsito. Nunca se suma a lOct. */
  lNov: number
  /** Eventos: [mes 1-12, 'C' cancelación | 'D' downgrade, importe]. */
  ev: Array<[number, string, number]>
  /** Bajó de plan y DESPUÉS canceló. */
  dgch: boolean
  /** Dos bajas en el periodo — posible doble conteo. */
  ch2: boolean
  /** Consecutivo de cartera CS, si la cuenta es nuestra. */
  cons?: string | null
  /** Asesor asignado, si la cuenta es nuestra. */
  asesor?: string | null
  /** CID, si la cuenta es nuestra. El GRC lo guarda como texto. */
  cid?: string | null
}

export const CHURN_CUENTA_META = {
  "fuente": "1,269 movimientos de pérdida sobre 1,073 cuentas, del informe «Gross Revenue Churn – 2026 confirmado»",
  "informe": "Gross Revenue Churn por clasificación de cuenta · Ene–Oct 2026",
  "corte": "31 de octubre de 2026",
  "enlace": "/auditorias/GRC-por-clasificacion-cuenta-2026.html",
  "periodoCerrado": "enero – octubre 2026",
  "mesEnTransito": "Noviembre 2026",
  "meses": [
    "Ene",
    "Feb",
    "Mar",
    "Abr",
    "May",
    "Jun",
    "Jul",
    "Ago",
    "Sep",
    "Oct",
    "Nov"
  ],
  "mesesCerrados": 10,
  "clases": [
    "AAA",
    "AA",
    "A",
    "B",
    "C"
  ],
  "mrrIni": [
    4651828.89,
    4688453.1,
    4713560.29,
    4781912.71,
    4994422.06,
    5037224.93,
    4885211.57,
    4962547.39,
    4948554.79,
    4925167.46,
    4895816.7
  ],
  "cell": {
    "AAA": {
      "ini": [
        1976766.69,
        2008434.53,
        2033018.6,
        2101639.58,
        2331569.65,
        2347817.35,
        2219033.54,
        2293286.22,
        2295832.6,
        2266464.55,
        2242560.95
      ],
      "act": [
        159.0,
        157.0,
        167.0,
        170.0,
        171.0,
        171.0,
        167.0,
        170.0,
        170.0,
        169.0,
        165.0
      ],
      "ch": [
        24570.0,
        23221.03,
        34402.0,
        11892.0,
        0.0,
        30722.0,
        16799.97,
        0.0,
        34553.96,
        46573.0,
        131007.55
      ],
      "dg": [
        5069.64,
        7594.47,
        5394.06,
        9547.63,
        8454.61,
        52399.76,
        9400.58,
        29970.15,
        39809.86,
        20935.88,
        33069.03
      ],
      "nch": [
        5.0,
        3.0,
        4.0,
        3.0,
        0.0,
        3.0,
        1.0,
        0.0,
        5.0,
        5.0,
        10.0
      ],
      "ndg": [
        8.0,
        5.0,
        4.0,
        8.0,
        9.0,
        15.0,
        11.0,
        12.0,
        13.0,
        8.0,
        6.0
      ],
      "fr": [
        2245.0,
        196674.0,
        0.0,
        0.0,
        7729.0,
        195379.14,
        2624.44,
        26206.56,
        11105.97,
        445.0,
        0.0
      ],
      "cm": [
        0.0,
        5448.0,
        0.0,
        0.0,
        0.0,
        5089.0,
        0.0,
        0.0,
        0.0,
        9546.0,
        0.0
      ],
      "cf": [
        3118.0,
        0.0,
        0.0,
        0.0,
        10769.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0
      ],
      "nuevo": [
        37599.16,
        193595.11,
        64391.0,
        136586.49,
        27820.0,
        132348.02,
        6890.0,
        31170.06,
        23964.0,
        29519.0,
        13304.55
      ],
      "react": [
        15730.0,
        0.0,
        6908.0,
        0.0,
        0.0,
        0.0,
        32533.0,
        0.0,
        0.0,
        0.0,
        9546.0
      ],
      "ups": [
        13341.18,
        63926.75,
        37117.87,
        114783.15,
        15380.18,
        22458.11,
        63654.65,
        27553.01,
        32137.65,
        24077.34,
        17275.79
      ]
    },
    "AA": {
      "ini": [
        653217.0,
        656171.83,
        655646.53,
        653093.22,
        660845.73,
        660372.93,
        654059.7,
        678639.23,
        668347.11,
        681319.71,
        658227.16
      ],
      "act": [
        169.0,
        168.0,
        168.0,
        168.0,
        170.0,
        169.0,
        169.0,
        171.0,
        171.0,
        174.0,
        171.0
      ],
      "ch": [
        2048.0,
        14238.38,
        14177.0,
        5898.0,
        0.0,
        11659.0,
        3895.0,
        11086.0,
        3217.0,
        13170.0,
        41778.69
      ],
      "dg": [
        8021.17,
        6178.19,
        3452.0,
        4111.0,
        5828.52,
        8321.0,
        6775.0,
        6588.6,
        2233.0,
        7373.91,
        453.77
      ],
      "nch": [
        3.0,
        4.0,
        3.0,
        2.0,
        0.0,
        3.0,
        2.0,
        1.0,
        1.0,
        4.0,
        12.0
      ],
      "ndg": [
        12.0,
        8.0,
        5.0,
        5.0,
        7.0,
        7.0,
        6.0,
        6.0,
        4.0,
        9.0,
        2.0
      ],
      "fr": [
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0
      ],
      "cm": [
        0.0,
        0.0,
        4712.0,
        2634.0,
        1958.0,
        0.0,
        0.0,
        2634.0,
        1759.0,
        10463.0,
        0.0
      ],
      "cf": [
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        979.0,
        0.0,
        0.0,
        0.0,
        0.0
      ],
      "nuevo": [
        4041.0,
        13974.72,
        11938.0,
        8296.0,
        0.0,
        3790.0,
        22239.0,
        7495.0,
        11497.0,
        5062.0,
        3064.0
      ],
      "react": [
        3969.0,
        0.0,
        3538.0,
        5691.0,
        2634.0,
        4688.0,
        2900.0,
        0.0,
        3613.0,
        1759.0,
        10463.0
      ],
      "ups": [
        5014.0,
        5916.55,
        4311.69,
        6408.52,
        4679.72,
        5188.75,
        11089.5,
        2521.51,
        5071.6,
        1093.38,
        8747.59
      ]
    },
    "A": {
      "ini": [
        1315612.56,
        1303473.18,
        1311674.11,
        1311697.45,
        1296728.78,
        1325176.75,
        1315313.34,
        1294710.62,
        1289001.33,
        1282212.36,
        1300272.65
      ],
      "act": [
        733.0,
        720.0,
        731.0,
        729.0,
        719.0,
        732.0,
        729.0,
        724.0,
        721.0,
        719.0,
        725.0
      ],
      "ch": [
        30738.8,
        15435.0,
        19728.0,
        18335.41,
        17895.0,
        26182.0,
        31109.0,
        21491.0,
        17516.0,
        24134.84,
        121853.47
      ],
      "dg": [
        5904.76,
        11450.2,
        15061.43,
        9687.64,
        6261.9,
        14684.64,
        8293.72,
        4426.23,
        8203.25,
        8469.59,
        15816.77
      ],
      "nch": [
        17.0,
        8.0,
        11.0,
        8.0,
        11.0,
        15.0,
        14.0,
        11.0,
        13.0,
        12.0,
        67.0
      ],
      "ndg": [
        12.0,
        21.0,
        26.0,
        14.0,
        16.0,
        21.0,
        21.0,
        15.0,
        14.0,
        20.0,
        19.0
      ],
      "fr": [
        0.0,
        0.0,
        0.0,
        0.0,
        2245.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0
      ],
      "cm": [
        14533.0,
        13213.0,
        7428.0,
        27065.0,
        5779.0,
        5263.0,
        786.0,
        5476.0,
        9543.0,
        11990.0,
        0.0
      ],
      "cf": [
        979.0,
        3724.0,
        1474.0,
        0.0,
        0.0,
        0.0,
        4355.0,
        1278.0,
        2497.0,
        0.0,
        0.0
      ],
      "nuevo": [
        11894.0,
        30166.72,
        11831.0,
        13204.0,
        20848.0,
        14802.0,
        9800.0,
        18351.0,
        16166.0,
        36969.0,
        20903.0
      ],
      "react": [
        15740.0,
        15818.0,
        18858.34,
        10360.0,
        30325.0,
        8026.0,
        5851.0,
        786.0,
        9037.0,
        10821.0,
        15366.0
      ],
      "ups": [
        12382.1,
        6038.36,
        13025.6,
        16555.21,
        9455.87,
        13438.23,
        8290.09,
        7824.98,
        5767.28,
        14864.72,
        7579.31
      ]
    },
    "B": {
      "ini": [
        394673.74,
        405384.84,
        397559.73,
        403431.92,
        395741.73,
        395335.19,
        390263.68,
        388181.6,
        397325.95,
        398896.49,
        399821.75
      ],
      "act": [
        505.0,
        515.0,
        514.0,
        520.0,
        511.0,
        508.0,
        507.0,
        499.0,
        506.0,
        513.0,
        498.0
      ],
      "ch": [
        7181.0,
        6824.78,
        4303.0,
        9309.0,
        9072.0,
        9511.31,
        8261.0,
        5082.0,
        6984.0,
        9324.0,
        46986.48
      ],
      "dg": [
        1709.32,
        8098.89,
        1955.28,
        1830.32,
        409.0,
        2064.31,
        688.2,
        824.17,
        2489.23,
        3167.8,
        2437.4
      ],
      "nch": [
        10.0,
        8.0,
        6.0,
        12.0,
        12.0,
        10.0,
        12.0,
        7.0,
        9.0,
        15.0,
        46.0
      ],
      "ndg": [
        10.0,
        8.0,
        10.0,
        7.0,
        2.0,
        8.0,
        4.0,
        8.0,
        14.0,
        7.0,
        7.0
      ],
      "fr": [
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0
      ],
      "cm": [
        3920.0,
        6654.0,
        3591.0,
        7742.9,
        5163.0,
        3116.0,
        2795.0,
        687.0,
        2375.0,
        8546.0,
        978.0
      ],
      "cf": [
        1218.0,
        1868.0,
        979.0,
        799.0,
        0.0,
        2155.0,
        1167.0,
        0.0,
        588.0,
        0.0,
        0.0
      ],
      "nuevo": [
        11548.45,
        8070.0,
        5561.0,
        3936.31,
        2936.0,
        2954.0,
        3576.0,
        5221.0,
        9183.0,
        4492.0,
        7676.0
      ],
      "react": [
        12113.78,
        5255.0,
        9199.0,
        7568.0,
        9368.0,
        7697.0,
        4095.0,
        5637.0,
        3315.0,
        2177.0,
        9669.0
      ],
      "ups": [
        1077.21,
        2295.56,
        1940.42,
        486.72,
        1933.46,
        1124.2,
        3158.03,
        4879.52,
        1508.77,
        15294.09,
        4489.83
      ]
    },
    "C": {
      "ini": [
        311558.9,
        314988.72,
        315661.32,
        312050.54,
        309536.17,
        308522.71,
        306541.31,
        307729.72,
        298047.8,
        296274.35,
        294934.19
      ],
      "act": [
        917.0,
        928.0,
        930.0,
        920.0,
        915.0,
        910.0,
        905.0,
        905.0,
        885.0,
        875.0,
        876.0
      ],
      "ch": [
        9545.31,
        5870.0,
        11094.0,
        11621.65,
        8321.0,
        8442.0,
        7197.18,
        11425.0,
        6980.0,
        9611.0,
        29440.5
      ],
      "dg": [
        143.12,
        897.0,
        851.7,
        741.0,
        799.46,
        422.09,
        713.0,
        1224.67,
        1064.0,
        376.17,
        375.83
      ],
      "nch": [
        27.0,
        15.0,
        33.0,
        31.0,
        21.0,
        26.0,
        23.0,
        31.0,
        26.0,
        25.0,
        89.0
      ],
      "ndg": [
        3.0,
        1.0,
        4.0,
        6.0,
        6.0,
        3.0,
        3.0,
        7.0,
        2.0,
        3.0,
        5.0
      ],
      "fr": [
        0.0,
        978.0,
        195.0,
        489.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0,
        0.0
      ],
      "cm": [
        2134.0,
        4447.5,
        3461.0,
        3531.0,
        2323.0,
        3894.0,
        1512.0,
        1547.4,
        2398.0,
        3106.0,
        0.0
      ],
      "cf": [
        1146.0,
        957.0,
        458.0,
        169.0,
        299.0,
        1277.0,
        1616.0,
        1173.0,
        489.0,
        0.0,
        0.0
      ],
      "nuevo": [
        6896.0,
        8428.0,
        6247.0,
        7153.0,
        5964.0,
        7256.0,
        6014.0,
        1943.0,
        2405.0,
        5168.0,
        4502.0
      ],
      "react": [
        9300.0,
        5048.0,
        6063.0,
        6275.0,
        4478.0,
        3447.0,
        5457.4,
        3422.0,
        5824.0,
        5701.0,
        4647.0
      ],
      "ups": [
        202.19,
        346.14,
        139.0,
        609.22,
        287.09,
        1350.57,
        755.37,
        323.0,
        928.79,
        883.83,
        605.67
      ]
    }
  },
  "recon": [
    {
      "ch_g": 74083.11,
      "ch_f": 74083.11,
      "dg_g": 20848.01,
      "dg_f": 20848.01,
      "n_g": 108,
      "n_f": 108
    },
    {
      "ch_g": 65589.19,
      "ch_f": 65589.19,
      "dg_g": 34218.75,
      "dg_f": 34218.75,
      "n_g": 84,
      "n_f": 84
    },
    {
      "ch_g": 83704.0,
      "ch_f": 83704.0,
      "dg_g": 26714.47,
      "dg_f": 26714.47,
      "n_g": 107,
      "n_f": 107
    },
    {
      "ch_g": 57056.06,
      "ch_f": 57056.06,
      "dg_g": 25917.59,
      "dg_f": 25917.59,
      "n_g": 97,
      "n_f": 97
    },
    {
      "ch_g": 35288.0,
      "ch_f": 35288.0,
      "dg_g": 21753.49,
      "dg_f": 21753.49,
      "n_g": 86,
      "n_f": 86
    },
    {
      "ch_g": 86516.31,
      "ch_f": 86516.31,
      "dg_g": 77891.8,
      "dg_f": 77891.8,
      "n_g": 113,
      "n_f": 113
    },
    {
      "ch_g": 67262.15,
      "ch_f": 67262.15,
      "dg_g": 25870.5,
      "dg_f": 25870.5,
      "n_g": 98,
      "n_f": 98
    },
    {
      "ch_g": 49084.0,
      "ch_f": 49084.0,
      "dg_g": 43033.82,
      "dg_f": 43033.82,
      "n_g": 100,
      "n_f": 100
    },
    {
      "ch_g": 69250.96,
      "ch_f": 69250.96,
      "dg_g": 53799.34,
      "dg_f": 53799.34,
      "n_g": 102,
      "n_f": 102
    },
    {
      "ch_g": 102812.84,
      "ch_f": 102812.84,
      "dg_g": 40323.35,
      "dg_f": 40323.35,
      "n_g": 109,
      "n_f": 109
    },
    {
      "ch_g": 371066.69,
      "ch_f": 371066.69,
      "dg_g": 52152.8,
      "dg_f": 52152.8,
      "n_g": 263,
      "n_f": 263
    }
  ],
  "tenure": [
    {
      "b": "0-6",
      "ch": 203187.29,
      "dg": 8944.27,
      "n": 157,
      "ini": 1740248.76,
      "l": 212131.56
    },
    {
      "b": "7-12",
      "ch": 93580.87,
      "dg": 46183.06,
      "n": 106,
      "ini": 5071454.3,
      "l": 139763.93
    },
    {
      "b": "13-24",
      "ch": 111401.5,
      "dg": 66854.05,
      "n": 129,
      "ini": 5890537.09,
      "l": 178255.55
    },
    {
      "b": "25-48",
      "ch": 137732.42,
      "dg": 78384.77,
      "n": 224,
      "ini": 13003391.01,
      "l": 216117.19
    },
    {
      "b": "49+",
      "ch": 144744.54,
      "dg": 170004.97,
      "n": 373,
      "ini": 22883252.03,
      "l": 314749.51
    }
  ],
  "tasas": [
    2.0407,
    2.1288,
    2.3426,
    1.7352,
    1.1421,
    3.2639,
    1.9064,
    1.8563,
    2.4866,
    2.9062,
    8.6445
  ],
  "movimientos": 1269,
  "cuentasFuente": 1073,
  "cuentasCartera": 106,
  "origenFilas": {
    "institucional": 40579,
    "grc": 1267,
    "llaves": 3688
  },
  "sinDecision": "Este corte del informe no trae tabla de decisión. No se conserva la del corte anterior: serían decisiones de otra semana al lado de estas cifras.",
  "cerrado": {
    "cancelaciones": 690646.62,
    "downgrades": 370371.12,
    "bruta": 1061017.74,
    "fraude": 446316.11,
    "base": 48588883.19,
    "sumaAritmetica": 21.81,
    "ponderado": 2.1837,
    "compuesta": 19.8,
    "bajas": 531.0,
    "downgradesN": 458.0
  },
  "transito": {
    "perdida": 423219.49,
    "tasa": 8.6445,
    "base": 4895816.7,
    "bajas": 224.0,
    "downgradesN": 39.0
  },
  "lectura": {
    "r1": "C mantiene el GRC más alto casi todo el año (2.15%–4.11%; 3.16% ponderado). AAA es la más baja en el acumulado (1.88%), pero tiene los picos más altos de su historia en junio (3.54%), septiembre (3.24%) y octubre (2.98%).",
    "r2": "octubre pierde $143,136: cancelaciones de $102,813, 1.6 veces el promedio mensual ene–sep ($65,315), y downgrades de $40,323, dentro de su rango ($20,848–$77,892). Junio es el mes más alto del periodo ($164,408), impulsado por downgrades ($77,892).",
    "r3": "al cierre de octubre AAA acumula $411,311 y A $315,008: 68.5% de la pérdida. Entre septiembre y octubre AAA suma $141,873, el 34.5% de su pérdida del periodo.",
    "r5": "las 10 cuentas con mayor pérdida suman 14.6% y las 25 primeras, 27.2%. Se necesitan 78 de 839 cuentas para explicar el 50% y 268 para el 80%: patrón amplio, no concentración puntual. Las 10 primeras son AAA.",
    "r6": "C pesa 6.3% de la cartera y 9.2% de la pérdida (índice 1.45); B 8.2% vs 9.3% (1.14); A 26.8% vs 29.7% (1.11). AAA es la única que pierde menos que su peso: 45.0% de la cartera y 38.8% de la pérdida (0.86). AA queda en 0.96.",
    "r4": "el downgrade es 45.8% de la pérdida de AAA ($188,577) contra 42.6% en AA, 29.3% en A, 23.5% en B y 7.4% en C. AAA concentra el 50.9% de todo el MRR perdido por downgrade.",
    "rHeat": "C es la fila más intensa de forma recurrente. Los únicos meses que superan 1.5 veces el GRC propio de su clasificación son de AAA: junio, septiembre y octubre (▲). Noviembre (*) se muestra sin escala de color por ser mes en tránsito."
  },
  "hallazgos": [
    {
      "g": "Mayor impacto económico",
      "tag": "t-red",
      "items": [
        {
          "t": "1 · AAA pierde más dinero, aunque con la tasa más baja",
          "q": "$411,311 de pérdida (38.8% del total) con el 45.0% de la cartera; GRC de 1.88% y churn de cuentas de 1.74% mensual.",
          "d": "AAA · los 10 meses; 29 bajas y 93 downgrades. Las 10 cuentas con mayor pérdida del periodo son AAA.",
          "m": "0.85 pp de los 2.18% de GRC total; MRR medio por baja de $7,680, 22 veces el de C.",
          "p": "Recurrente. Su peso crece: AAA pasó de 42.5% del MRR en enero a 46.0% en octubre, así que cada punto de GRC en AAA pesa más.",
          "u": "Sin motivo de baja no se sabe si las salidas AAA son evitables.",
          "a": "Cobertura nominal 1:1 de cuentas AAA con revisión de riesgo mensual."
        },
        {
          "t": "2 · Junio y octubre son los meses de mayor pérdida",
          "q": "Junio: GRC 3.26% ($164,408), impulsado por downgrades ($77,892). Octubre: 2.91% ($143,136), impulsado por cancelaciones ($102,813).",
          "d": "Junio: AAA 3.54% (Pitahaya $11,189 downgrade; TURBODAYS $14,018 y Travelling $12,922 bajas). Octubre: AAA 2.98%, AA 3.02%, B 3.13%.",
          "m": "Los dos meses suman $307,544, 29.0% de la pérdida ene–oct.",
          "p": "Picos aislados sobre una base estable (2.06%–2.17% por trimestre).",
          "u": "Sin confirmar si responden a causas comunes (renovaciones, precios, servicio).",
          "a": "Revisar las bajas y downgrades de junio y octubre con motivo documentado."
        }
      ]
    },
    {
      "g": "Mayor deterioro relativo",
      "tag": "t-amb",
      "items": [
        {
          "t": "3 · AAA duplica su GRC en septiembre–octubre",
          "q": "El GRC de AAA pasó de 1.56% (ene–ago) a 3.11% en septiembre–octubre.",
          "d": "AAA · sep $74,364 (Hoteles y Servicios $10,947 baja; Ancona Autopartes $9,191 downgrade) y oct $67,509 (Jason de México $17,225 baja).",
          "m": "$141,873 en dos meses: 34.5% de la pérdida AAA del periodo.",
          "p": "Deterioro sostenido de dos meses consecutivos, no un evento de una sola cuenta.",
          "u": "Noviembre preliminar (7.32% en AAA) podría confirmarlo o revertirse al cierre.",
          "a": "Revisión inmediata de las cuentas AAA con downgrade o caída de uso en los últimos 90 días."
        },
        {
          "t": "4 · C es el segmento con mayor tasa de pérdida",
          "q": "GRC de 3.16% y churn de cuentas de 2.84% mensual, los más altos; 9.2% de la pérdida con 6.3% de la cartera (índice 1.45).",
          "d": "C · 258 bajas (48.6% de todas las bajas); GRC mensual entre 2.15% y 4.11%.",
          "m": "$97,339 de pérdida; el 20.3% de las cuentas C activas en enero se perdió antes de noviembre.",
          "p": "Recurrente todos los meses.",
          "u": "Sin motivo de baja; MRR medio por baja de $349 limita el costo de atención 1:1.",
          "a": "Retención digital y de bajo costo para C (onboarding, uso y cobranza preventiva)."
        }
      ]
    },
    {
      "g": "Mayor concentración de riesgo",
      "tag": "t-nav",
      "items": [
        {
          "t": "5 · En AAA, casi la mitad de la pérdida es downgrade",
          "q": "AAA absorbe $188,577 de $370,371 de downgrade (50.9%); es el 45.8% de su propia pérdida.",
          "d": "AAA · Universidad UniverMilenium $17,914 (ago); Ancona Autopartes $16,350 en 4 reducciones (mar–sep); Pitahaya $11,189 (jun).",
          "m": "Downgrade total ene–oct: $370,371 (34.9% de la pérdida).",
          "p": "Recurrente: presente en los 10 meses.",
          "u": "Sin producto, no se sabe qué servicio se reduce.",
          "a": "Toda reducción de plan en AAA requiere revisión de CS antes de aplicarse."
        },
        {
          "t": "6 · $710,110 de pérdidas registradas fuera del GRC confirmado",
          "q": "Fraude/reestructura $446,316 (99.1% AAA), churn mensual $218,263 y churn financiero $45,531.",
          "d": "GTC-Oleksei $189,440 (feb, reestructura en facturación), Finsus Growth $121,500 (jun) y Global Digital $60,517 (jun) son el 83.2% del fraude/reestructura.",
          "m": "Con fraude/reestructura, el GRC ponderado sería 3.10% en lugar de 2.18%.",
          "p": "Concentración en pocas cuentas AAA (fraude) y recurrente (churn mensual: $43,651 en octubre, su máximo).",
          "u": "Criterios de «reestructura», «churn mensual» y «churn financiero» no documentados en los archivos.",
          "a": "Documentar las definiciones y publicar el total registrado junto al GRC confirmado."
        }
      ]
    },
    {
      "g": "Oportunidad de intervención",
      "tag": "t-ok",
      "items": [
        {
          "t": "7 · El downgrade anticipa la baja: 39 cuentas, 13.4% de la pérdida",
          "q": "39 cuentas bajaron de plan y después cancelaron; mediana de 3 meses entre el primer downgrade y la baja (rango intercuartil 2–6).",
          "d": "A 14, B 9, AAA 6, AA 5, C 5 cuentas. Bliss crédito libre (AAA, $26,215: dos downgrades y baja en julio).",
          "m": "$141,801 entre downgrades y bajas posteriores.",
          "p": "Recurrente; asociación, no causalidad demostrada.",
          "u": "No se sabe cuántas cuentas con downgrade siguen activas y en riesgo.",
          "a": "Todo downgrade abre un caso de retención con plazo de 30 días."
        },
        {
          "t": "8 · Cuentas nuevas: 20% de la pérdida en sus primeros 6 meses",
          "q": "Las cuentas con 6 meses o menos explican $212,132 (20.0% de la pérdida), casi todo cancelaciones ($203,187).",
          "d": "Ej.: TURBODAYS (AAA, 0 meses, $14,018), TATSA (AA, 4 meses, $11,086), Hoteles y Servicios (AAA, 2 meses, $10,947).",
          "m": "26 cuentas se reactivaron después de una baja: la recuperación es posible.",
          "p": "Recurrente durante el periodo.",
          "u": "La antigüedad es la registrada al corte; no permite calcular tasa por tramo.",
          "a": "Onboarding con seguimiento obligatorio a 30, 60 y 90 días para toda cuenta nueva."
        }
      ]
    }
  ],
  "decision": [],
  "plan": [
    {
      "plazo": "30 días",
      "lema": "Contener y validar",
      "acciones": [
        {
          "familia": "Prevención de cancelaciones",
          "titulo": "Revisión de riesgo AAA",
          "detalle": "Objetivo: cuentas AAA con downgrade o baja de uso en los últimos 90 días. Responsable: CS. Éxito: 100% revisadas con plan de cuenta. Por qué: AAA duplicó su GRC en sep–oct."
        },
        {
          "familia": "Contención de downgrades",
          "titulo": "Freno a downgrades AAA",
          "detalle": "Objetivo: todo downgrade AAA (93 en ene–oct). Responsable: CS + Comercial. Éxito: 100% revisados antes de aplicarse. Por qué: 50.9% del downgrade."
        },
        {
          "familia": "Calidad de datos",
          "titulo": "Re-corte de noviembre al cierre",
          "detalle": "Objetivo: noviembre en tránsito ($423,219 preliminar). Responsable: RevOps + Finanzas. Éxito: noviembre conciliado con pagos aplicados y upsells confirmados. Por qué: pagos a destiempo."
        }
      ]
    },
    {
      "plazo": "60 días",
      "lema": "Intervenir",
      "acciones": [
        {
          "familia": "Recuperación de cuentas",
          "titulo": "Recuperación AAA/AA de sep–oct",
          "detalle": "Objetivo: 15 bajas AAA/AA de sep–oct ($97,514 de MRR cancelado). Responsable: Comercial + CS. Éxito: MRR recuperado. Por qué: mayor valor por cuenta."
        },
        {
          "familia": "Contención de downgrades",
          "titulo": "Alerta temprana downgrade → retención",
          "detalle": "Objetivo: toda cuenta con downgrade. Responsable: CS. Éxito: % activas a 90 días. Por qué: 39 cuentas y $141,801 siguieron esa ruta."
        },
        {
          "familia": "Prevención de cancelaciones",
          "titulo": "Onboarding 30-60-90 para cuentas nuevas",
          "detalle": "Objetivo: cuentas con ≤ 6 meses. Responsable: CS + Activaciones. Éxito: bajas de cuentas nuevas. Por qué: 20.0% de la pérdida."
        }
      ]
    },
    {
      "plazo": "90 días",
      "lema": "Prevenir y medir",
      "acciones": [
        {
          "familia": "Prevención de cancelaciones",
          "titulo": "Retención digital para C",
          "detalle": "Objetivo: segmento C (≈900 cuentas activas por mes). Responsable: CS + Marketing. Éxito: churn de cuentas C mensual. Por qué: mayor tasa (3.16%)."
        },
        {
          "familia": "Recuperación de cuentas",
          "titulo": "Programa de reactivación",
          "detalle": "Objetivo: bajas ene–oct sin reactivar. Responsable: Comercial. Éxito: cuentas reactivadas y MRR. Por qué: 26 cuentas ya volvieron después de una baja."
        },
        {
          "familia": "Calidad de datos",
          "titulo": "Motivo, servicio y clasificación mensual obligatorios",
          "detalle": "Objetivo: todo registro de baja y la clasificación de cada mes. Responsable: RevOps + CS. Éxito: 100% de bajas con motivo, servicio y dueño; clasificación histórica disponible. Por qué: hoy no se puede explicar la causa."
        }
      ]
    }
  ]
} as const

export const CUENTAS_CHURN: CuentaChurn[] = [{"n":"Bliss crédito libre","cl":"AAA","ten":24,"mrr":13024.0,"ch":16799.97,"dg":9415.03,"fr":0.0,"lOct":26215.0,"lNov":0,"ev":[[5,"D",627.79],[6,"D",8787.24],[7,"C",16799.97]],"dgch":true,"ch2":false,"cons":"C28","asesor":"Erick","cid":"161610"},{"n":"Universidad UniverMilenium","cl":"AAA","ten":9,"mrr":0.0,"ch":0.0,"dg":17914.0,"fr":0.0,"lOct":17914.0,"lNov":0,"ev":[[8,"D",17914.0]],"dgch":false,"ch2":false,"cons":"C69","asesor":"Erick","cid":"178812"},{"n":"Jason de Mexico","cl":"AAA","ten":43,"mrr":17225.0,"ch":17225.0,"dg":0.0,"fr":0.0,"lOct":17225.0,"lNov":0,"ev":[[10,"C",17225.0]],"dgch":false,"ch2":false,"cons":"D7","asesor":"Dan","cid":"135582"},{"n":"Ancona Autopartes","cl":"AAA","ten":86,"mrr":22117.0,"ch":0.0,"dg":23960.0,"fr":0.0,"lOct":16350.0,"lNov":7610.0,"ev":[[3,"D",1678.0],[4,"D",4583.0],[8,"D",898.0],[9,"D",9191.0],[11,"D",7610.0]],"dgch":false,"ch2":false,"cons":"F4","asesor":"Fátima","cid":"24924"},{"n":"TURBODAYS","cl":"AAA","ten":0,"mrr":0.0,"ch":14018.0,"dg":0.0,"fr":0.0,"lOct":14018.0,"lNov":0,"ev":[[6,"C",14018.0]],"dgch":false,"ch2":false,"cons":"Z65","asesor":"Fátima","cid":"180846"},{"n":"Velfare","cl":"AAA","ten":14,"mrr":13780.17,"ch":13780.0,"dg":0.17,"fr":0.0,"lOct":13780.17,"lNov":0,"ev":[[1,"D",0.17],[3,"C",13780.0]],"dgch":true,"ch2":false,"cons":"F55","asesor":"Dan","cid":"164443"},{"n":"Travelling","cl":"AAA","ten":7,"mrr":12823.02,"ch":12922.0,"dg":0.0,"fr":0.0,"lOct":12922.0,"lNov":0,"ev":[[6,"C",12922.0]],"dgch":false,"ch2":false,"cons":"C16","asesor":"Erick","cid":"176205"},{"n":"GDA - Genética","cl":"AAA","ten":18,"mrr":12812.0,"ch":12812.0,"dg":0.0,"fr":0.0,"lOct":12812.0,"lNov":0,"ev":[[1,"C",12812.0]],"dgch":false,"ch2":false,"cons":"Z52","asesor":"Dan","cid":"157382"},{"n":"INBROTEK SERVICIOS","cl":"AAA","ten":45,"mrr":6357.0,"ch":2801.0,"dg":9933.97,"fr":0.0,"lOct":12734.97,"lNov":0,"ev":[[3,"D",3018.01],[8,"D",6915.96],[9,"C",2801.0]],"dgch":true,"ch2":false,"cons":"C66","asesor":"Fátima","cid":"129593"},{"n":"Pitahaya","cl":"AAA","ten":18,"mrr":11483.0,"ch":0.0,"dg":11288.02,"fr":0.0,"lOct":11288.02,"lNov":0,"ev":[[3,"D",99.05],[6,"D",11188.97]],"dgch":false,"ch2":false,"cons":"F59","asesor":"Fátima","cid":"172730"},{"n":"TATSA","cl":"AA","ten":4,"mrr":0.0,"ch":11086.0,"dg":0.0,"fr":0.0,"lOct":11086.0,"lNov":0,"ev":[[8,"C",11086.0]],"dgch":false,"ch2":false,"cons":"D59","asesor":"Dan","cid":"186042"},{"n":"Hoteles y Servicios","cl":"AAA","ten":2,"mrr":0.0,"ch":10946.98,"dg":0.0,"fr":0.0,"lOct":10946.98,"lNov":0,"ev":[[9,"C",10946.98]],"dgch":false,"ch2":false},{"n":"WOLFTOWERS","cl":"AAA","ten":42,"mrr":7876.0,"ch":7876.0,"dg":2200.0,"fr":0.0,"lOct":10076.0,"lNov":0,"ev":[[1,"D",2200.0],[3,"C",7876.0]],"dgch":true,"ch2":false,"cons":"C65","asesor":"Dan","cid":"125645"},{"n":"Finsus Cobranza","cl":"AAA","ten":14,"mrr":14091.0,"ch":0.0,"dg":9896.0,"fr":0.0,"lOct":9896.0,"lNov":0,"ev":[[4,"D",2880.0],[6,"D",7016.0]],"dgch":false,"ch2":false},{"n":"Portalia","cl":"AAA","ten":29,"mrr":11773.97,"ch":0.0,"dg":9754.97,"fr":0.0,"lOct":9754.97,"lNov":0,"ev":[[10,"D",9754.97]],"dgch":false,"ch2":false,"cons":"C20","asesor":"Erick","cid":"162029"},{"n":"MB Signature Properties","cl":"AAA","ten":16,"mrr":9696.98,"ch":9697.03,"dg":0.0,"fr":0.0,"lOct":9697.03,"lNov":0,"ev":[[2,"C",9697.03]],"dgch":false,"ch2":false,"cons":"F53","asesor":"Fátima","cid":"163934"},{"n":"GBS Cuenta Maestra","cl":"AAA","ten":58,"mrr":16713.97,"ch":0.0,"dg":9510.97,"fr":0.0,"lOct":9510.97,"lNov":0,"ev":[[6,"D",5873.97],[9,"D",2408.0],[10,"D",1229.0]],"dgch":false,"ch2":false,"cons":"D6","asesor":"Dan","cid":"97003"},{"n":"KOMBITEC","cl":"AAA","ten":73,"mrr":8539.0,"ch":8539.0,"dg":0.0,"fr":0.0,"lOct":8539.0,"lNov":0,"ev":[[10,"C",8539.0]],"dgch":false,"ch2":false,"cons":"D22","asesor":"Dan","cid":"42184"},{"n":"Grupo DC Mexico","cl":"AAA","ten":6,"mrr":0.0,"ch":8390.0,"dg":0.0,"fr":0.0,"lOct":8390.0,"lNov":0,"ev":[[10,"C",8390.0]],"dgch":false,"ch2":false,"cons":"F67","asesor":"Erick","cid":"180111"},{"n":"Mas Suites","cl":"AAA","ten":70,"mrr":6328.95,"ch":7372.98,"dg":572.41,"fr":0.0,"lOct":7945.39,"lNov":0,"ev":[[6,"D",572.41],[9,"C",7372.98]],"dgch":true,"ch2":false,"cons":"C32","asesor":"Erick","cid":"53964"},{"n":"Finaura","cl":"A","ten":10,"mrr":840.0,"ch":5484.0,"dg":2333.2,"fr":0.0,"lOct":7817.2,"lNov":0,"ev":[[4,"D",2333.2],[5,"C",5484.0]],"dgch":true,"ch2":false,"cons":"Z62","asesor":"Dan","cid":"173484"},{"n":"JAD Suministros","cl":"AAA","ten":75,"mrr":7555.0,"ch":4023.0,"dg":3532.0,"fr":0.0,"lOct":7555.0,"lNov":0,"ev":[[2,"D",3532.0],[4,"C",4023.0]],"dgch":true,"ch2":false,"cons":"F68","asesor":"Dan","cid":"28065"},{"n":"Stellantis México","cl":"AAA","ten":8,"mrr":0.0,"ch":0.0,"dg":7445.0,"fr":0.0,"lOct":7445.0,"lNov":0,"ev":[[9,"D",7445.0]],"dgch":false,"ch2":false},{"n":"Biolaboratorio Sadat","cl":"AAA","ten":56,"mrr":7184.0,"ch":7184.0,"dg":0.0,"fr":0.0,"lOct":7184.0,"lNov":0,"ev":[[10,"C",7184.0]],"dgch":false,"ch2":false,"cons":"C29","asesor":"Erick","cid":"98635"},{"n":"Servidiesel","cl":"AAA","ten":0,"mrr":0.0,"ch":7065.0,"dg":0.0,"fr":0.0,"lOct":7065.0,"lNov":0,"ev":[[2,"C",7065.0]],"dgch":false,"ch2":false,"cons":"Z21","asesor":"Erick","cid":"178020"},{"n":"TurboDays","cl":"AAA","ten":0,"mrr":0.0,"ch":6890.0,"dg":0.0,"fr":0.0,"lOct":6890.0,"lNov":0,"ev":[[4,"C",6890.0]],"dgch":false,"ch2":false,"cons":"Z65","asesor":"Fátima","cid":"180846"},{"n":"VEMEPE","cl":"AAA","ten":1,"mrr":0.0,"ch":6890.0,"dg":0.0,"fr":0.0,"lOct":6890.0,"lNov":0,"ev":[[9,"C",6890.0]],"dgch":false,"ch2":false},{"n":"GTC - TLALPAN","cl":"AAA","ten":0,"mrr":0.0,"ch":6760.0,"dg":0.0,"fr":0.0,"lOct":6760.0,"lNov":0,"ev":[[3,"C",6760.0]],"dgch":false,"ch2":false},{"n":"SAMALAB","cl":"AA","ten":32,"mrr":2756.0,"ch":0.0,"dg":6689.0,"fr":0.0,"lOct":6689.0,"lNov":0,"ev":[[5,"D",3000.0],[6,"D",3000.0],[7,"D",689.0]],"dgch":false,"ch2":false,"cons":"F14","asesor":"Fátima","cid":"156135"},{"n":"Salud y Hogar","cl":"AAA","ten":119,"mrr":29266.0,"ch":0.0,"dg":6663.99,"fr":0.0,"lOct":6663.99,"lNov":0,"ev":[[3,"D",599.0],[6,"D",2573.96],[8,"D",90.01],[9,"D",3401.02]],"dgch":false,"ch2":false,"cons":"D3","asesor":"Dan","cid":"946"},{"n":"Sofia","cl":"AAA","ten":7,"mrr":0.0,"ch":6543.0,"dg":0.0,"fr":0.0,"lOct":6543.0,"lNov":0,"ev":[[9,"C",6543.0]],"dgch":false,"ch2":false,"cons":"F66","asesor":"Erick","cid":"178011"},{"n":"Campus Residencias","cl":"AAA","ten":4,"mrr":6459.0,"ch":6459.0,"dg":0.0,"fr":0.0,"lOct":6459.0,"lNov":0,"ev":[[2,"C",6459.0]],"dgch":false,"ch2":false,"cons":"F69","asesor":"Fátima","cid":"176685"},{"n":"Coristylo","cl":"AA","ten":35,"mrr":6249.0,"ch":6249.0,"dg":0.0,"fr":0.0,"lOct":6249.0,"lNov":0,"ev":[[3,"C",6249.0]],"dgch":false,"ch2":false,"cons":"Z43","asesor":"Dan","cid":"135258"},{"n":"Corporativo Fenix","cl":"A","ten":29,"mrr":1743.0,"ch":6198.0,"dg":0.0,"fr":0.0,"lOct":6198.0,"lNov":0,"ev":[[4,"C",6198.0]],"dgch":false,"ch2":false,"cons":"Z49","asesor":"Fátima","cid":"148520"},{"n":"KIVA","cl":"A","ten":74,"mrr":1177.0,"ch":0.0,"dg":6000.0,"fr":0.0,"lOct":6000.0,"lNov":0,"ev":[[6,"D",6000.0]],"dgch":false,"ch2":false,"cons":"F15","asesor":"Fátima","cid":"45503"},{"n":"GTC - LA JOYA","cl":"AAA","ten":0,"mrr":0.0,"ch":5986.0,"dg":0.0,"fr":0.0,"lOct":5986.0,"lNov":0,"ev":[[3,"C",5986.0]],"dgch":false,"ch2":false},{"n":"MKG","cl":"AAA","ten":159,"mrr":0.0,"ch":0.0,"dg":5947.0,"fr":0.0,"lOct":5947.0,"lNov":0,"ev":[[6,"D",5947.0]],"dgch":false,"ch2":false,"cons":"F11","asesor":"Fátima","cid":"213"},{"n":"GDA - Polab","cl":"AAA","ten":37,"mrr":5800.0,"ch":5800.0,"dg":0.0,"fr":0.0,"lOct":5800.0,"lNov":0,"ev":[[1,"C",5800.0]],"dgch":false,"ch2":false,"cons":"Z40","asesor":"Dan","cid":"130058"},{"n":"Cima Business Leads","cl":"AAA","ten":74,"mrr":14321.98,"ch":0.0,"dg":5785.95,"fr":0.0,"lOct":5785.95,"lNov":0,"ev":[[9,"D",5785.95]],"dgch":false,"ch2":false,"cons":"F19","asesor":"Fátima","cid":"50995"},{"n":"Linmex","cl":"AA","ten":9,"mrr":4118.0,"ch":4592.0,"dg":928.0,"fr":0.0,"lOct":5520.0,"lNov":0,"ev":[[1,"D",928.0],[6,"C",4592.0]],"dgch":true,"ch2":false},{"n":"TUNALI TEC","cl":"AAA","ten":76,"mrr":8394.0,"ch":0.0,"dg":5404.0,"fr":0.0,"lOct":5404.0,"lNov":0,"ev":[[10,"D",5404.0]],"dgch":false,"ch2":false,"cons":"D24","asesor":"Dan","cid":"47247"},{"n":"SOBERANI","cl":"AAA","ten":7,"mrr":0.0,"ch":5235.0,"dg":0.0,"fr":0.0,"lOct":5235.0,"lNov":0,"ev":[[10,"C",5235.0]],"dgch":false,"ch2":false,"cons":"D15","asesor":"Erick","cid":"178523"},{"n":"Latinx Revops","cl":"AAA","ten":22,"mrr":6479.0,"ch":0.0,"dg":5227.97,"fr":0.0,"lOct":5227.97,"lNov":0,"ev":[[6,"D",98.96],[7,"D",5129.01]],"dgch":false,"ch2":false,"cons":"F35","asesor":"Fátima","cid":"166495"},{"n":"SG LOCALIZACION","cl":"AAA","ten":49,"mrr":8630.0,"ch":0.0,"dg":5136.02,"fr":0.0,"lOct":5037.02,"lNov":99.0,"ev":[[5,"D",3143.02],[6,"D",1894.0],[11,"D",99.0]],"dgch":false,"ch2":false,"cons":"F13","asesor":"Fátima","cid":"127457"},{"n":"Pizzall","cl":"A","ten":75,"mrr":6600.0,"ch":0.0,"dg":4848.81,"fr":0.0,"lOct":4848.81,"lNov":0,"ev":[[3,"D",3000.0],[4,"D",1829.0],[5,"D",19.81]],"dgch":false,"ch2":false},{"n":"Hacienda los Picachos","cl":"AA","ten":3,"mrr":0.0,"ch":4712.0,"dg":0.0,"fr":0.0,"lOct":4712.0,"lNov":0,"ev":[[6,"C",4712.0]],"dgch":false,"ch2":false},{"n":"GDA - Family Labs","cl":"AAA","ten":38,"mrr":4580.0,"ch":4580.0,"dg":0.0,"fr":0.0,"lOct":4580.0,"lNov":0,"ev":[[1,"C",4580.0]],"dgch":false,"ch2":false},{"n":"Pronto LATAM","cl":"AAA","ten":28,"mrr":4132.0,"ch":0.0,"dg":4486.0,"fr":0.0,"lOct":4486.0,"lNov":0,"ev":[[4,"D",1469.0],[6,"D",1639.0],[10,"D",1378.0]],"dgch":false,"ch2":false,"cons":"C56","asesor":"Fátima","cid":"162513"},{"n":"Hound Express","cl":"AAA","ten":74,"mrr":7000.0,"ch":0.0,"dg":4481.0,"fr":0.0,"lOct":4481.0,"lNov":0,"ev":[[9,"D",4481.0]],"dgch":false,"ch2":false,"cons":"D30","asesor":"Dan","cid":"51949"},{"n":"GRUPO TURISTICO RUMBO S DE RL DE CV","cl":"AA","ten":6,"mrr":0.0,"ch":4349.0,"dg":0.0,"fr":0.0,"lOct":4349.0,"lNov":0,"ev":[[10,"C",4349.0]],"dgch":false,"ch2":false},{"n":"IBC SUITES","cl":"AAA","ten":30,"mrr":8470.0,"ch":0.0,"dg":4275.0,"fr":0.0,"lOct":4275.0,"lNov":0,"ev":[[4,"D",534.0],[9,"D",3741.0]],"dgch":false,"ch2":false,"cons":"D21","asesor":"Dan","cid":"159710"},{"n":"Filo","cl":"AA","ten":4,"mrr":4227.0,"ch":2256.0,"dg":1971.0,"fr":0.0,"lOct":4227.0,"lNov":0,"ev":[[1,"D",130.0],[3,"D",1841.0],[4,"C",2256.0]],"dgch":true,"ch2":false},{"n":"GTC - CROSSING","cl":"AA","ten":0,"mrr":0.0,"ch":4042.0,"dg":0.0,"fr":0.0,"lOct":4042.0,"lNov":0,"ev":[[3,"C",4042.0]],"dgch":false,"ch2":false},{"n":"UAXI Tecnologia","cl":"AA","ten":8,"mrr":0.0,"ch":4041.0,"dg":0.0,"fr":0.0,"lOct":4041.0,"lNov":0,"ev":[[10,"C",4041.0]],"dgch":false,"ch2":false},{"n":"TYR International Services","cl":"AA","ten":29,"mrr":0.0,"ch":3969.0,"dg":0.0,"fr":0.0,"lOct":3969.0,"lNov":0,"ev":[[2,"C",3969.0]],"dgch":false,"ch2":false},{"n":"Robotix","cl":"AA","ten":47,"mrr":3886.0,"ch":3886.0,"dg":0.0,"fr":0.0,"lOct":3886.0,"lNov":0,"ev":[[3,"C",3886.0]],"dgch":false,"ch2":false},{"n":"ZIBAHOME","cl":"AA","ten":26,"mrr":5300.0,"ch":0.0,"dg":3830.0,"fr":0.0,"lOct":3830.0,"lNov":0,"ev":[[2,"D",3830.0]],"dgch":false,"ch2":false,"cons":"C60","asesor":"Fátima","cid":"164238"},{"n":"GRUPO GEVHE","cl":"A","ten":1,"mrr":0.0,"ch":3817.0,"dg":0.0,"fr":0.0,"lOct":3817.0,"lNov":0,"ev":[[7,"C",3817.0]],"dgch":false,"ch2":false},{"n":"Embler Autopartes","cl":"AA","ten":13,"mrr":4450.0,"ch":0.0,"dg":3815.0,"fr":0.0,"lOct":3815.0,"lNov":0,"ev":[[6,"D",534.0],[8,"D",3281.0]],"dgch":false,"ch2":false},{"n":"Madero Restaurante","cl":"AAA","ten":55,"mrr":3782.0,"ch":3782.0,"dg":0.0,"fr":0.0,"lOct":3782.0,"lNov":0,"ev":[[6,"C",3782.0]],"dgch":false,"ch2":false},{"n":"Polak Grupo","cl":"AAA","ten":58,"mrr":26100.0,"ch":0.0,"dg":3650.0,"fr":0.0,"lOct":3650.0,"lNov":0,"ev":[[6,"D",3650.0]],"dgch":false,"ch2":false,"cons":"F5","asesor":"Fátima","cid":"74943"},{"n":"ZD - Grupo RH","cl":"AA","ten":10,"mrr":3642.0,"ch":3642.0,"dg":0.0,"fr":0.0,"lOct":3642.0,"lNov":0,"ev":[[4,"C",3642.0]],"dgch":false,"ch2":false},{"n":"Crab House Cancun y Marina Sunrise","cl":"AA","ten":49,"mrr":3637.0,"ch":3636.38,"dg":0.62,"fr":0.0,"lOct":3637.0,"lNov":0,"ev":[[1,"D",0.62],[2,"C",3636.38]],"dgch":true,"ch2":false},{"n":"Laredo Smile Center","cl":"B","ten":82,"mrr":4778.97,"ch":0.0,"dg":3599.99,"fr":0.0,"lOct":3599.99,"lNov":0,"ev":[[2,"D",3599.99]],"dgch":false,"ch2":false},{"n":"DUO PADEL PARK","cl":"AA","ten":12,"mrr":3490.0,"ch":3490.0,"dg":0.0,"fr":0.0,"lOct":3490.0,"lNov":0,"ev":[[2,"C",3490.0]],"dgch":false,"ch2":false},{"n":"CENTRO DE DIAGNOSTICO NEUROFISIOLOGICO","cl":"A","ten":60,"mrr":3486.0,"ch":3486.0,"dg":0.0,"fr":0.0,"lOct":3486.0,"lNov":0,"ev":[[7,"C",3486.0]],"dgch":false,"ch2":false},{"n":"enMazatlan","cl":"AA","ten":73,"mrr":3480.0,"ch":3480.0,"dg":0.0,"fr":0.0,"lOct":3480.0,"lNov":0,"ev":[[10,"C",3480.0]],"dgch":false,"ch2":false},{"n":"Servicio Plus Técnicos Especialistas en Línea Blanca","cl":"A","ten":5,"mrr":0.0,"ch":2256.0,"dg":1111.5,"fr":0.0,"lOct":3367.5,"lNov":0,"ev":[[3,"D",979.5],[6,"D",132.0],[8,"C",2256.0]],"dgch":true,"ch2":false},{"n":"O.F. FLETES Y LOGISTICA DE MEXICO","cl":"A","ten":8,"mrr":3353.0,"ch":3189.0,"dg":164.0,"fr":0.0,"lOct":3353.0,"lNov":0,"ev":[[1,"D",164.0],[7,"C",3189.0]],"dgch":true,"ch2":false},{"n":"AGRANS","cl":"AA","ten":32,"mrr":5235.0,"ch":0.0,"dg":3268.0,"fr":0.0,"lOct":3268.0,"lNov":0,"ev":[[1,"D",698.0],[6,"D",2570.0]],"dgch":false,"ch2":false},{"n":"WhatsHome","cl":"A","ten":71,"mrr":3250.0,"ch":3250.0,"dg":0.0,"fr":0.0,"lOct":3250.0,"lNov":0,"ev":[[10,"C",3250.0]],"dgch":false,"ch2":false},{"n":"SYCA","cl":"AA","ten":76,"mrr":4149.0,"ch":0.0,"dg":3249.0,"fr":0.0,"lOct":3249.0,"lNov":0,"ev":[[2,"D",897.0],[7,"D",2352.0]],"dgch":false,"ch2":false},{"n":"Grupo Empresarial Moran","cl":"A","ten":91,"mrr":3242.0,"ch":3242.0,"dg":0.0,"fr":0.0,"lOct":3242.0,"lNov":0,"ev":[[6,"C",3242.0]],"dgch":false,"ch2":false},{"n":"City HUB","cl":"AAA","ten":97,"mrr":5875.0,"ch":0.0,"dg":3240.0,"fr":0.0,"lOct":3240.0,"lNov":0,"ev":[[8,"D",3240.0]],"dgch":false,"ch2":false},{"n":"EM SOLUCIONES","cl":"AA","ten":4,"mrr":0.0,"ch":3217.0,"dg":0.0,"fr":0.0,"lOct":3217.0,"lNov":0,"ev":[[9,"C",3217.0]],"dgch":false,"ch2":false},{"n":"DRENVIO","cl":"A","ten":5,"mrr":0.0,"ch":3189.0,"dg":0.0,"fr":0.0,"lOct":3189.0,"lNov":0,"ev":[[10,"C",3189.0]],"dgch":false,"ch2":false},{"n":"Grupo Garmo","cl":"A","ten":155,"mrr":3182.0,"ch":3182.0,"dg":0.0,"fr":0.0,"lOct":3182.0,"lNov":0,"ev":[[1,"C",3182.0]],"dgch":false,"ch2":false,"cons":"Z22","asesor":"Fátima","cid":"168"},{"n":"youthenex","cl":"AA","ten":11,"mrr":3143.0,"ch":3143.0,"dg":0.0,"fr":0.0,"lOct":3143.0,"lNov":0,"ev":[[2,"C",3143.0]],"dgch":false,"ch2":false},{"n":"Inversionistas LR","cl":"A","ten":14,"mrr":3119.0,"ch":3119.0,"dg":0.0,"fr":0.0,"lOct":3119.0,"lNov":0,"ev":[[10,"C",3119.0]],"dgch":false,"ch2":false},{"n":"ESDIE","cl":"A","ten":85,"mrr":5355.0,"ch":0.0,"dg":3000.0,"fr":0.0,"lOct":3000.0,"lNov":0,"ev":[[4,"D",3000.0]],"dgch":false,"ch2":false,"cons":"C42","asesor":"Erick","cid":"26924"},{"n":"ZD - Trobbu Boutique","cl":"A","ten":6,"mrr":2992.0,"ch":2992.0,"dg":0.0,"fr":0.0,"lOct":2992.0,"lNov":0,"ev":[[2,"C",2992.0]],"dgch":false,"ch2":false},{"n":"Allparts","cl":"A","ten":9,"mrr":2990.0,"ch":2990.0,"dg":0.0,"fr":0.0,"lOct":2990.0,"lNov":0,"ev":[[1,"C",2990.0]],"dgch":false,"ch2":false},{"n":"Darma Health","cl":"A","ten":13,"mrr":2988.0,"ch":2988.0,"dg":0.0,"fr":0.0,"lOct":2988.0,"lNov":0,"ev":[[1,"C",2988.0]],"dgch":false,"ch2":false},{"n":"Pasteur Soft","cl":"AA","ten":55,"mrr":2977.0,"ch":1177.0,"dg":1800.0,"fr":0.0,"lOct":2977.0,"lNov":0,"ev":[[1,"D",1800.0],[7,"C",1177.0]],"dgch":true,"ch2":false},{"n":"GTC - MATEHUALA","cl":"AAA","ten":9,"mrr":0.0,"ch":0.0,"dg":2967.32,"fr":0.0,"lOct":2967.32,"lNov":0,"ev":[[8,"D",348.7],[10,"D",2618.62]],"dgch":false,"ch2":false},{"n":"Centro Mexicano de Psicologia Integrativa CEMEPI","cl":"A","ten":77,"mrr":2921.0,"ch":2921.0,"dg":0.0,"fr":0.0,"lOct":2921.0,"lNov":0,"ev":[[8,"C",2921.0]],"dgch":false,"ch2":false,"cons":"C33","asesor":"Erick","cid":"29132"},{"n":"ICAR INGENIERÍA","cl":"A","ten":27,"mrr":2900.0,"ch":2900.0,"dg":0.0,"fr":0.0,"lOct":2900.0,"lNov":0,"ev":[[1,"C",2900.0]],"dgch":false,"ch2":false},{"n":"Baterias LTH Chat","cl":"A","ten":35,"mrr":2880.0,"ch":2880.0,"dg":0.0,"fr":0.0,"lOct":2880.0,"lNov":0,"ev":[[3,"C",2880.0]],"dgch":false,"ch2":false,"cons":"C68","asesor":"Erick","cid":"24520"},{"n":"Depósito Dental Reisix","cl":"A","ten":76,"mrr":2878.0,"ch":2878.0,"dg":0.0,"fr":0.0,"lOct":2878.0,"lNov":0,"ev":[[8,"C",2878.0]],"dgch":false,"ch2":false},{"n":"Rejamex","cl":"AA","ten":23,"mrr":5425.0,"ch":0.0,"dg":2871.0,"fr":0.0,"lOct":2871.0,"lNov":0,"ev":[[2,"D",1035.0],[5,"D",1116.0],[10,"D",720.0]],"dgch":false,"ch2":false,"cons":"D48","asesor":"Dan","cid":"163784"},{"n":"Novahogar","cl":"A","ten":98,"mrr":2067.0,"ch":1278.0,"dg":2856.0,"fr":0.0,"lOct":2856.0,"lNov":1278.0,"ev":[[3,"D",1968.0],[6,"D",888.0],[11,"C",1278.0]],"dgch":false,"ch2":false},{"n":"CGP CREATIVOS","cl":"A","ten":72,"mrr":2258.0,"ch":2846.0,"dg":0.0,"fr":0.0,"lOct":2846.0,"lNov":0,"ev":[[3,"C",2258.0],[7,"C",588.0]],"dgch":false,"ch2":true},{"n":"CENTRO DE ESTUDIOS DE POSGRADO","cl":"AAA","ten":12,"mrr":3934.0,"ch":8875.0,"dg":2799.9,"fr":0.0,"lOct":2799.9,"lNov":8875.0,"ev":[[2,"D",2799.9],[11,"C",8875.0]],"dgch":false,"ch2":false,"cons":"F63","asesor":"Dan","cid":"176567"},{"n":"INVEXIO","cl":"A","ten":24,"mrr":2779.0,"ch":2779.0,"dg":0.0,"fr":0.0,"lOct":2779.0,"lNov":0,"ev":[[7,"C",2779.0]],"dgch":false,"ch2":false,"cons":"Z53","asesor":"Erick","cid":"161499"},{"n":"GRUPO 2711 BATERIAS SENDERO","cl":"A","ten":77,"mrr":2732.69,"ch":2732.34,"dg":0.69,"fr":0.0,"lOct":2733.03,"lNov":0,"ev":[[1,"D",0.69],[10,"C",2732.34]],"dgch":true,"ch2":false},{"n":"AdminPlus","cl":"AA","ten":71,"mrr":2718.0,"ch":2718.0,"dg":0.0,"fr":0.0,"lOct":2718.0,"lNov":0,"ev":[[7,"C",2718.0]],"dgch":false,"ch2":false},{"n":"HostPal","cl":"A","ten":65,"mrr":2695.0,"ch":2695.0,"dg":0.0,"fr":0.0,"lOct":2695.0,"lNov":0,"ev":[[7,"C",2695.0]],"dgch":false,"ch2":false},{"n":"Cargo Lift","cl":"AAA","ten":133,"mrr":19729.4,"ch":0.0,"dg":2675.0,"fr":0.0,"lOct":2675.0,"lNov":0,"ev":[[1,"D",30.0],[2,"D",1177.6],[4,"D",27.4],[5,"D",1042.2],[8,"D",367.8],[9,"D",30.0]],"dgch":false,"ch2":false,"cons":"D5","asesor":"Dan","cid":"439"},{"n":"AJ PENNY BLINDS","cl":"AAA","ten":94,"mrr":8847.0,"ch":0.0,"dg":2653.0,"fr":0.0,"lOct":2653.0,"lNov":0,"ev":[[6,"D",2653.0]],"dgch":false,"ch2":false,"cons":"F34","asesor":"Fátima","cid":"13647"},{"n":"ZD - Costera","cl":"A","ten":6,"mrr":2652.0,"ch":2652.0,"dg":0.0,"fr":0.0,"lOct":2652.0,"lNov":0,"ev":[[2,"C",2652.0]],"dgch":false,"ch2":false},{"n":"Remax Lafueya","cl":"A","ten":73,"mrr":2597.41,"ch":2597.41,"dg":0.0,"fr":0.0,"lOct":2597.41,"lNov":0,"ev":[[4,"C",2597.41]],"dgch":false,"ch2":false},{"n":"GESTICAL","cl":"A","ten":12,"mrr":2589.0,"ch":2589.0,"dg":0.0,"fr":0.0,"lOct":2589.0,"lNov":0,"ev":[[9,"C",2589.0]],"dgch":false,"ch2":false},{"n":"ZD - Grupo Liber","cl":"AA","ten":28,"mrr":2553.0,"ch":2355.0,"dg":198.0,"fr":0.0,"lOct":2553.0,"lNov":0,"ev":[[3,"D",198.0],[6,"C",2355.0]],"dgch":true,"ch2":false},{"n":"ZD - Plalla Real State","cl":"A","ten":2,"mrr":2553.0,"ch":2553.0,"dg":0.0,"fr":0.0,"lOct":2553.0,"lNov":0,"ev":[[1,"C",2553.0]],"dgch":false,"ch2":false},{"n":"TROQUELADOS MODULARES","cl":"A","ten":43,"mrr":2245.0,"ch":2395.0,"dg":2545.0,"fr":0.0,"lOct":2545.0,"lNov":2395.0,"ev":[[3,"D",150.0],[6,"D",2395.0],[11,"C",2395.0]],"dgch":false,"ch2":false},{"n":"CONSORCIO CONTIGO AYA DE MEXICO","cl":"A","ten":69,"mrr":2520.0,"ch":2520.0,"dg":0.0,"fr":0.0,"lOct":2520.0,"lNov":0,"ev":[[1,"C",2520.0]],"dgch":false,"ch2":false},{"n":"St. Isidro Corporate Housing","cl":"A","ten":25,"mrr":2520.0,"ch":2520.0,"dg":0.0,"fr":0.0,"lOct":2520.0,"lNov":0,"ev":[[3,"C",2520.0]],"dgch":false,"ch2":false},{"n":"HOTEL REAL DE MINAS SAN MIGUEL DE ALLENDE","cl":"AA","ten":17,"mrr":5184.0,"ch":0.0,"dg":2490.0,"fr":0.0,"lOct":2490.0,"lNov":0,"ev":[[10,"D",2490.0]],"dgch":false,"ch2":false},{"n":"ZD - The Palms","cl":"A","ten":3,"mrr":0.0,"ch":2454.0,"dg":0.0,"fr":0.0,"lOct":2454.0,"lNov":0,"ev":[[10,"C",2454.0]],"dgch":false,"ch2":false},{"n":"Artis Omnia","cl":"A","ten":8,"mrr":2444.0,"ch":2444.0,"dg":0.0,"fr":0.0,"lOct":2444.0,"lNov":0,"ev":[[1,"C",2444.0]],"dgch":false,"ch2":false},{"n":"Petroil - Prebiem Oceanica","cl":"AAA","ten":36,"mrr":7409.0,"ch":0.0,"dg":2431.0,"fr":0.0,"lOct":2431.0,"lNov":0,"ev":[[5,"D",2431.0]],"dgch":false,"ch2":false,"cons":"Z47","asesor":"Dan","cid":"148385"},{"n":"Aristea","cl":"A","ten":5,"mrr":2387.0,"ch":2387.0,"dg":0.0,"fr":0.0,"lOct":2387.0,"lNov":0,"ev":[[6,"C",2387.0]],"dgch":false,"ch2":false},{"n":"RDS ELITE CONDOS PDC SA DE CV","cl":"A","ten":0,"mrr":0.0,"ch":2387.0,"dg":0.0,"fr":0.0,"lOct":2387.0,"lNov":0,"ev":[[8,"C",2387.0]],"dgch":false,"ch2":false},{"n":"Delta Capital & Holding Street","cl":"A","ten":0,"mrr":0.0,"ch":2377.0,"dg":0.0,"fr":0.0,"lOct":2377.0,"lNov":0,"ev":[[7,"C",2377.0]],"dgch":false,"ch2":false},{"n":"PSI Division Latinoamérica","cl":"A","ten":21,"mrr":2359.5,"ch":2359.5,"dg":0.0,"fr":0.0,"lOct":2359.5,"lNov":0,"ev":[[10,"C",2359.5]],"dgch":false,"ch2":false},{"n":"ZD - Grupo Gira","cl":"A","ten":4,"mrr":0.0,"ch":2355.0,"dg":0.0,"fr":0.0,"lOct":2355.0,"lNov":0,"ev":[[9,"C",2355.0]],"dgch":false,"ch2":false},{"n":"Prya grupo inmobiliario","cl":"A","ten":83,"mrr":2314.0,"ch":2314.0,"dg":0.0,"fr":0.0,"lOct":2314.0,"lNov":0,"ev":[[8,"C",2314.0]],"dgch":false,"ch2":false},{"n":"Atend","cl":"A","ten":83,"mrr":2296.0,"ch":687.0,"dg":1609.0,"fr":0.0,"lOct":2296.0,"lNov":0,"ev":[[2,"D",1609.0],[9,"C",687.0]],"dgch":true,"ch2":false},{"n":"DUNA","cl":"A","ten":25,"mrr":2280.0,"ch":195.0,"dg":2085.0,"fr":0.0,"lOct":2280.0,"lNov":0,"ev":[[3,"D",1301.0],[8,"D",784.0],[10,"C",195.0]],"dgch":true,"ch2":false},{"n":"H2 business club","cl":"A","ten":100,"mrr":4251.0,"ch":0.0,"dg":2277.0,"fr":0.0,"lOct":2277.0,"lNov":0,"ev":[[7,"D",2277.0]],"dgch":false,"ch2":false},{"n":"PROSESO CONSULTORES","cl":"A","ten":78,"mrr":2728.91,"ch":0.0,"dg":2210.0,"fr":0.0,"lOct":2210.0,"lNov":0,"ev":[[10,"D",2210.0]],"dgch":false,"ch2":false},{"n":"Compasur","cl":"B","ten":84,"mrr":2398.0,"ch":0.0,"dg":2203.0,"fr":0.0,"lOct":2203.0,"lNov":0,"ev":[[2,"D",2203.0]],"dgch":false,"ch2":false},{"n":"Farmatierra","cl":"A","ten":3,"mrr":0.0,"ch":2190.0,"dg":0.0,"fr":0.0,"lOct":2190.0,"lNov":0,"ev":[[8,"C",2190.0]],"dgch":false,"ch2":false},{"n":"Grupo Joba del Sureste","cl":"A","ten":5,"mrr":2189.0,"ch":2189.0,"dg":0.0,"fr":0.0,"lOct":2189.0,"lNov":0,"ev":[[2,"C",2189.0]],"dgch":false,"ch2":false},{"n":"ValueSearch","cl":"A","ten":18,"mrr":2047.0,"ch":1597.0,"dg":577.91,"fr":0.0,"lOct":2174.91,"lNov":0,"ev":[[2,"D",28.91],[6,"D",99.0],[7,"D",450.0],[10,"C",1597.0]],"dgch":true,"ch2":false},{"n":"1089","cl":"A","ten":102,"mrr":1960.0,"ch":2167.0,"dg":0.0,"fr":0.0,"lOct":2167.0,"lNov":0,"ev":[[3,"C",2167.0]],"dgch":false,"ch2":false},{"n":"REMAX DREAMS","cl":"A","ten":67,"mrr":2157.0,"ch":2157.0,"dg":0.0,"fr":0.0,"lOct":2157.0,"lNov":0,"ev":[[7,"C",2157.0]],"dgch":false,"ch2":false},{"n":"HM GROUP","cl":"A","ten":43,"mrr":2129.0,"ch":2129.0,"dg":0.0,"fr":0.0,"lOct":2129.0,"lNov":0,"ev":[[3,"C",2129.0]],"dgch":false,"ch2":false},{"n":"Grúas Gutigon","cl":"A","ten":23,"mrr":2094.0,"ch":2094.0,"dg":0.0,"fr":0.0,"lOct":2094.0,"lNov":0,"ev":[[6,"C",2094.0]],"dgch":false,"ch2":false},{"n":"Altius - PENIV Desarrolladora","cl":"A","ten":17,"mrr":1996.0,"ch":2088.0,"dg":0.0,"fr":0.0,"lOct":2088.0,"lNov":0,"ev":[[2,"C",2088.0]],"dgch":false,"ch2":false},{"n":"Medical Solutions","cl":"A","ten":66,"mrr":2057.0,"ch":2055.0,"dg":2.0,"fr":0.0,"lOct":2057.0,"lNov":0,"ev":[[1,"D",2.0],[4,"C",2055.0]],"dgch":true,"ch2":false},{"n":"Klinl Velh","cl":"A","ten":28,"mrr":2026.0,"ch":2026.0,"dg":0.0,"fr":0.0,"lOct":2026.0,"lNov":0,"ev":[[1,"C",2026.0]],"dgch":false,"ch2":false},{"n":"Oceánica","cl":"AAA","ten":76,"mrr":11319.0,"ch":0.0,"dg":2000.0,"fr":0.0,"lOct":2000.0,"lNov":0,"ev":[[9,"D",2000.0]],"dgch":false,"ch2":false,"cons":"C54","asesor":"Dan","cid":"46962"},{"n":"Yapp","cl":"A","ten":12,"mrr":1996.0,"ch":1996.0,"dg":0.0,"fr":0.0,"lOct":1996.0,"lNov":0,"ev":[[7,"C",1996.0]],"dgch":false,"ch2":false},{"n":"AVILA HERRERA GRUPO INMOBILIARIO","cl":"A","ten":32,"mrr":1959.0,"ch":1959.0,"dg":0.0,"fr":0.0,"lOct":1959.0,"lNov":0,"ev":[[7,"C",1959.0]],"dgch":false,"ch2":false},{"n":"Adim ecosisitema de cumplimiento normativo","cl":"A","ten":0,"mrr":0.0,"ch":1959.0,"dg":0.0,"fr":0.0,"lOct":1959.0,"lNov":0,"ev":[[6,"C",1959.0]],"dgch":false,"ch2":false},{"n":"Alamo Seguros","cl":"A","ten":0,"mrr":0.0,"ch":1959.0,"dg":0.0,"fr":0.0,"lOct":1959.0,"lNov":0,"ev":[[7,"C",1959.0]],"dgch":false,"ch2":false},{"n":"Corporativo grupo funerario San Javier","cl":"AA","ten":19,"mrr":1959.0,"ch":0.0,"dg":1959.0,"fr":0.0,"lOct":1959.0,"lNov":0,"ev":[[10,"D",1959.0]],"dgch":false,"ch2":false},{"n":"GRUPO BC BIENES RAICES","cl":"A","ten":36,"mrr":1959.0,"ch":1959.0,"dg":0.0,"fr":0.0,"lOct":1959.0,"lNov":0,"ev":[[6,"C",1959.0]],"dgch":false,"ch2":false},{"n":"Houses Land","cl":"A","ten":14,"mrr":1959.0,"ch":1959.0,"dg":0.0,"fr":0.0,"lOct":1959.0,"lNov":0,"ev":[[7,"C",1959.0]],"dgch":false,"ch2":false},{"n":"IT REINGENIERIAS","cl":"A","ten":87,"mrr":1959.0,"ch":1959.0,"dg":0.0,"fr":0.0,"lOct":1959.0,"lNov":0,"ev":[[6,"C",1959.0]],"dgch":false,"ch2":false},{"n":"Xelbor Transfer","cl":"A","ten":25,"mrr":1959.0,"ch":1959.0,"dg":0.0,"fr":0.0,"lOct":1959.0,"lNov":0,"ev":[[6,"C",1959.0]],"dgch":false,"ch2":false},{"n":"Depósito Recarga","cl":"A","ten":49,"mrr":1945.0,"ch":1945.0,"dg":0.0,"fr":0.0,"lOct":1945.0,"lNov":0,"ev":[[3,"C",1945.0]],"dgch":false,"ch2":false},{"n":"Torre 2 - Via Montejo","cl":"A","ten":29,"mrr":1890.0,"ch":1890.0,"dg":0.0,"fr":0.0,"lOct":1890.0,"lNov":0,"ev":[[8,"C",1890.0]],"dgch":false,"ch2":false,"cons":"Z51","asesor":"Erick","cid":"155537"},{"n":"Campers LEER","cl":"A","ten":3,"mrr":0.0,"ch":1870.0,"dg":0.0,"fr":0.0,"lOct":1870.0,"lNov":0,"ev":[[5,"C",1870.0]],"dgch":false,"ch2":false},{"n":"AppNube","cl":"A","ten":50,"mrr":2779.0,"ch":0.0,"dg":1800.0,"fr":0.0,"lOct":1800.0,"lNov":0,"ev":[[1,"D",1800.0]],"dgch":false,"ch2":false},{"n":"Abelyne Inc","cl":"A","ten":9,"mrr":1797.0,"ch":1797.0,"dg":0.0,"fr":0.0,"lOct":1797.0,"lNov":0,"ev":[[5,"C",1797.0]],"dgch":false,"ch2":false},{"n":"ELAM FAW","cl":"A","ten":31,"mrr":0.0,"ch":1797.0,"dg":0.0,"fr":0.0,"lOct":1797.0,"lNov":0,"ev":[[9,"C",1797.0]],"dgch":false,"ch2":false},{"n":"COMERCIALIZADORA INDUSTRIAL CERVANTES","cl":"A","ten":24,"mrr":3753.0,"ch":0.0,"dg":1794.0,"fr":0.0,"lOct":1794.0,"lNov":0,"ev":[[2,"D",1794.0]],"dgch":false,"ch2":false},{"n":"Red t","cl":"A","ten":58,"mrr":1785.0,"ch":1488.0,"dg":297.0,"fr":0.0,"lOct":1785.0,"lNov":0,"ev":[[5,"D",297.0],[6,"C",1488.0]],"dgch":true,"ch2":false},{"n":"ZD - Constructora Valcasa","cl":"AA","ten":78,"mrr":4365.0,"ch":2596.0,"dg":1769.0,"fr":0.0,"lOct":1769.0,"lNov":2596.0,"ev":[[4,"D",1769.0],[11,"C",2596.0]],"dgch":false,"ch2":false},{"n":"El Surtidor","cl":"AAA","ten":108,"mrr":7840.0,"ch":0.0,"dg":1760.0,"fr":0.0,"lOct":1760.0,"lNov":0,"ev":[[1,"D",880.0],[7,"D",880.0]],"dgch":false,"ch2":false,"cons":"F31","asesor":"Fátima","cid":"6856"},{"n":"ENCAMINO Chat","cl":"A","ten":11,"mrr":1750.0,"ch":1750.0,"dg":0.0,"fr":0.0,"lOct":1750.0,"lNov":0,"ev":[[10,"C",1750.0]],"dgch":false,"ch2":false},{"n":"Servisco","cl":"A","ten":24,"mrr":2318.0,"ch":0.0,"dg":1729.0,"fr":0.0,"lOct":1729.0,"lNov":0,"ev":[[1,"D",620.0],[3,"D",620.0],[7,"D",489.0]],"dgch":false,"ch2":false},{"n":"GTC - BMW","cl":"AAA","ten":9,"mrr":0.0,"ch":0.0,"dg":1727.98,"fr":0.0,"lOct":1727.98,"lNov":0,"ev":[[7,"D",1727.98]],"dgch":false,"ch2":false},{"n":"Fibralink Mexico","cl":"A","ten":30,"mrr":2686.0,"ch":0.0,"dg":1707.0,"fr":0.0,"lOct":1707.0,"lNov":0,"ev":[[3,"D",1707.0]],"dgch":false,"ch2":false},{"n":"Medical Hannover","cl":"A","ten":53,"mrr":2189.0,"ch":0.0,"dg":1690.0,"fr":0.0,"lOct":1690.0,"lNov":0,"ev":[[5,"D",1690.0]],"dgch":false,"ch2":false},{"n":"IDEAS DIGITALES EN EJECUCION AGENCY","cl":"A","ten":21,"mrr":1660.0,"ch":1660.0,"dg":0.0,"fr":0.0,"lOct":1660.0,"lNov":0,"ev":[[1,"C",1660.0]],"dgch":false,"ch2":false},{"n":"Aceros y Metales del Norte","cl":"A","ten":16,"mrr":1659.0,"ch":1659.0,"dg":0.0,"fr":0.0,"lOct":1659.0,"lNov":0,"ev":[[6,"C",1659.0]],"dgch":false,"ch2":false},{"n":"Asistencia Vial CRK","cl":"A","ten":29,"mrr":1659.0,"ch":1659.0,"dg":0.0,"fr":0.0,"lOct":1659.0,"lNov":0,"ev":[[4,"C",1659.0]],"dgch":false,"ch2":false},{"n":"CAPSA","cl":"A","ten":34,"mrr":1659.0,"ch":1659.0,"dg":0.0,"fr":0.0,"lOct":1659.0,"lNov":0,"ev":[[2,"C",1659.0]],"dgch":false,"ch2":false},{"n":"Grupo frio","cl":"A","ten":37,"mrr":1659.0,"ch":1599.0,"dg":60.0,"fr":0.0,"lOct":1659.0,"lNov":0,"ev":[[5,"D",60.0],[8,"C",1599.0]],"dgch":true,"ch2":false},{"n":"Ondarea","cl":"A","ten":40,"mrr":1659.0,"ch":1659.0,"dg":0.0,"fr":0.0,"lOct":1659.0,"lNov":0,"ev":[[4,"C",1659.0]],"dgch":false,"ch2":false},{"n":"Programa Taxis Tulum","cl":"A","ten":31,"mrr":1659.0,"ch":1659.0,"dg":0.0,"fr":0.0,"lOct":1659.0,"lNov":0,"ev":[[4,"C",1659.0]],"dgch":false,"ch2":false},{"n":"Reactor de Mercados","cl":"A","ten":62,"mrr":0.0,"ch":1659.0,"dg":0.0,"fr":0.0,"lOct":1659.0,"lNov":0,"ev":[[7,"C",1659.0]],"dgch":false,"ch2":false},{"n":"Holton","cl":"A","ten":105,"mrr":1654.0,"ch":1555.0,"dg":99.0,"fr":0.0,"lOct":1654.0,"lNov":0,"ev":[[4,"D",99.0],[5,"C",1555.0]],"dgch":true,"ch2":false},{"n":"Light Depot","cl":"A","ten":17,"mrr":1617.0,"ch":1617.0,"dg":0.0,"fr":0.0,"lOct":1617.0,"lNov":0,"ev":[[1,"C",1617.0]],"dgch":false,"ch2":false},{"n":"DOSATEC","cl":"AA","ten":19,"mrr":3963.0,"ch":0.0,"dg":1581.0,"fr":0.0,"lOct":1581.0,"lNov":0,"ev":[[7,"D",1581.0]],"dgch":false,"ch2":false},{"n":"HOWARD Corporativo Inmobiliario","cl":"A","ten":35,"mrr":1552.0,"ch":1552.0,"dg":0.0,"fr":0.0,"lOct":1552.0,"lNov":0,"ev":[[6,"C",1552.0]],"dgch":false,"ch2":false},{"n":"Comuna","cl":"A","ten":22,"mrr":1547.0,"ch":1547.0,"dg":0.0,"fr":0.0,"lOct":1547.0,"lNov":0,"ev":[[2,"C",1547.0]],"dgch":false,"ch2":false},{"n":"MASH SEGUROS","cl":"AAA","ten":31,"mrr":6751.0,"ch":0.0,"dg":1510.8,"fr":0.0,"lOct":1510.8,"lNov":0,"ev":[[1,"D",1116.0],[5,"D",394.8]],"dgch":false,"ch2":false,"cons":"F44","asesor":"Fátima","cid":"158963"},{"n":"Envíopack","cl":"AA","ten":37,"mrr":4886.0,"ch":0.0,"dg":1500.0,"fr":0.0,"lOct":1500.0,"lNov":0,"ev":[[1,"D",1500.0]],"dgch":false,"ch2":false},{"n":"WSI Tomas Gonzalez","cl":"A","ten":167,"mrr":1500.0,"ch":500.0,"dg":1000.0,"fr":0.0,"lOct":1500.0,"lNov":0,"ev":[[2,"D",1000.0],[8,"C",500.0]],"dgch":true,"ch2":false},{"n":"PerfumesFinos.mx","cl":"A","ten":26,"mrr":1477.0,"ch":1477.0,"dg":0.0,"fr":0.0,"lOct":1477.0,"lNov":0,"ev":[[6,"C",1477.0]],"dgch":false,"ch2":false},{"n":"Esteban Rey","cl":"A","ten":1,"mrr":1470.0,"ch":1470.0,"dg":0.0,"fr":0.0,"lOct":1470.0,"lNov":0,"ev":[[1,"C",1470.0]],"dgch":false,"ch2":false},{"n":"PROYECTO 9 BUSINESS CENTER","cl":"B","ten":8,"mrr":687.0,"ch":1182.0,"dg":287.1,"fr":0.0,"lOct":1469.1,"lNov":0,"ev":[[3,"D",287.1],[6,"C",1182.0]],"dgch":true,"ch2":false},{"n":"CAMPESTRE LOS VIVEROS","cl":"A","ten":78,"mrr":2529.0,"ch":0.0,"dg":1460.0,"fr":0.0,"lOct":1460.0,"lNov":0,"ev":[[9,"D",1460.0]],"dgch":false,"ch2":false,"cons":"Z35","asesor":"Dan","cid":"38444"},{"n":"Akún","cl":"AA","ten":47,"mrr":5031.0,"ch":0.0,"dg":1436.0,"fr":0.0,"lOct":1436.0,"lNov":0,"ev":[[6,"D",1436.0]],"dgch":false,"ch2":false,"cons":"Z42","asesor":"Fátima","cid":"131107"},{"n":"Remax Match","cl":"A","ten":77,"mrr":2398.0,"ch":0.0,"dg":1421.35,"fr":0.0,"lOct":1421.35,"lNov":0,"ev":[[1,"D",0.59],[3,"D",1.45],[5,"D",1419.0],[8,"D",0.31]],"dgch":false,"ch2":false},{"n":"Chemical Broker","cl":"A","ten":12,"mrr":2398.0,"ch":979.0,"dg":1419.0,"fr":0.0,"lOct":1419.0,"lNov":979.0,"ev":[[8,"D",1419.0],[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"Remax Acropolis","cl":"A","ten":23,"mrr":2398.0,"ch":979.0,"dg":1419.0,"fr":0.0,"lOct":1419.0,"lNov":979.0,"ev":[[3,"D",1419.0],[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"MEGAVIAL ABOGADOS","cl":"A","ten":3,"mrr":0.0,"ch":0.0,"dg":1407.0,"fr":0.0,"lOct":1407.0,"lNov":0,"ev":[[9,"D",1407.0]],"dgch":false,"ch2":false},{"n":"Pipolo’s","cl":"AA","ten":73,"mrr":3480.0,"ch":0.0,"dg":1400.0,"fr":0.0,"lOct":1400.0,"lNov":0,"ev":[[8,"D",1400.0]],"dgch":false,"ch2":false},{"n":"Mi casa es tu casa","cl":"A","ten":46,"mrr":2280.0,"ch":0.0,"dg":1398.0,"fr":0.0,"lOct":1398.0,"lNov":0,"ev":[[1,"D",1398.0]],"dgch":false,"ch2":false},{"n":"Colegio NWL - Corregidora","cl":"A","ten":64,"mrr":1392.0,"ch":1392.0,"dg":0.0,"fr":0.0,"lOct":1392.0,"lNov":0,"ev":[[9,"C",1392.0]],"dgch":false,"ch2":false},{"n":"LABORATORIO RIVERA","cl":"A","ten":55,"mrr":1389.0,"ch":1389.0,"dg":0.0,"fr":0.0,"lOct":1389.0,"lNov":0,"ev":[[4,"C",1389.0]],"dgch":false,"ch2":false},{"n":"RELIABLEGLOBALMANAGEMENTLME","cl":"A","ten":0,"mrr":0.0,"ch":1389.0,"dg":0.0,"fr":0.0,"lOct":1389.0,"lNov":0,"ev":[[6,"C",1389.0]],"dgch":false,"ch2":false},{"n":"Prepaenlinea.mx","cl":"AA","ten":76,"mrr":4922.0,"ch":0.0,"dg":1378.0,"fr":0.0,"lOct":1378.0,"lNov":0,"ev":[[1,"D",1378.0]],"dgch":false,"ch2":false},{"n":"Dios Del Aire","cl":"B","ten":15,"mrr":1656.0,"ch":0.0,"dg":1365.0,"fr":0.0,"lOct":1365.0,"lNov":0,"ev":[[4,"D",1167.0],[9,"D",198.0]],"dgch":false,"ch2":false},{"n":"Soluciones Textiles del Norte","cl":"A","ten":44,"mrr":1959.0,"ch":0.0,"dg":1350.0,"fr":0.0,"lOct":1350.0,"lNov":0,"ev":[[7,"D",1350.0]],"dgch":false,"ch2":false},{"n":"CardioCare","cl":"A","ten":36,"mrr":1347.0,"ch":1347.0,"dg":0.0,"fr":0.0,"lOct":1347.0,"lNov":0,"ev":[[3,"C",1347.0]],"dgch":false,"ch2":false},{"n":"Monte ararat Mexico","cl":"A","ten":57,"mrr":1389.0,"ch":0.0,"dg":1336.67,"fr":0.0,"lOct":1336.67,"lNov":0,"ev":[[4,"D",127.67],[10,"D",1209.0]],"dgch":false,"ch2":false},{"n":"syndeX","cl":"A","ten":1,"mrr":0.0,"ch":1318.0,"dg":0.0,"fr":0.0,"lOct":1318.0,"lNov":0,"ev":[[8,"C",1318.0]],"dgch":false,"ch2":false},{"n":"Transmontes","cl":"A","ten":2,"mrr":0.0,"ch":1302.0,"dg":0.0,"fr":0.0,"lOct":1302.0,"lNov":0,"ev":[[9,"C",1302.0]],"dgch":false,"ch2":false},{"n":"TP DIGITAL","cl":"AA","ten":105,"mrr":1300.0,"ch":1300.0,"dg":0.0,"fr":0.0,"lOct":1300.0,"lNov":0,"ev":[[10,"C",1300.0]],"dgch":false,"ch2":false},{"n":"Grupo Taneg","cl":"A","ten":22,"mrr":1286.0,"ch":786.0,"dg":500.0,"fr":0.0,"lOct":1286.0,"lNov":0,"ev":[[3,"D",500.0],[9,"C",786.0]],"dgch":true,"ch2":false},{"n":"Soluciones al fallo","cl":"B","ten":18,"mrr":1286.0,"ch":1286.0,"dg":0.0,"fr":0.0,"lOct":1286.0,"lNov":0,"ev":[[1,"C",1286.0]],"dgch":false,"ch2":false},{"n":"Insanlabs","cl":"A","ten":10,"mrr":1276.0,"ch":1276.0,"dg":0.0,"fr":0.0,"lOct":1276.0,"lNov":0,"ev":[[9,"C",1276.0]],"dgch":false,"ch2":false},{"n":"Clic & Fix Línea Blanca","cl":"B","ten":8,"mrr":0.0,"ch":0.0,"dg":1261.0,"fr":0.0,"lOct":1261.0,"lNov":0,"ev":[[4,"D",13.2],[6,"D",1195.0],[10,"D",52.8]],"dgch":false,"ch2":false},{"n":"Kit Punto de Venta","cl":"A","ten":41,"mrr":1238.0,"ch":1238.0,"dg":0.0,"fr":0.0,"lOct":1238.0,"lNov":0,"ev":[[8,"C",1238.0]],"dgch":false,"ch2":false},{"n":"SalvadoreX","cl":"A","ten":15,"mrr":1218.0,"ch":1218.0,"dg":0.0,"fr":0.0,"lOct":1218.0,"lNov":0,"ev":[[10,"C",1218.0]],"dgch":false,"ch2":false},{"n":"Remax Quality","cl":"A","ten":90,"mrr":1200.0,"ch":1200.0,"dg":0.0,"fr":0.0,"lOct":1200.0,"lNov":0,"ev":[[6,"C",1200.0]],"dgch":false,"ch2":false},{"n":"Carnicox","cl":"A","ten":27,"mrr":0.0,"ch":0.0,"dg":1197.0,"fr":0.0,"lOct":1197.0,"lNov":0,"ev":[[3,"D",399.0],[6,"D",798.0]],"dgch":false,"ch2":false},{"n":"VRTKL","cl":"A","ten":26,"mrr":1197.0,"ch":1197.0,"dg":0.0,"fr":0.0,"lOct":1197.0,"lNov":0,"ev":[[3,"C",1197.0]],"dgch":false,"ch2":false},{"n":"Kayrot","cl":"B","ten":23,"mrr":0.0,"ch":1196.0,"dg":0.0,"fr":0.0,"lOct":1196.0,"lNov":0,"ev":[[6,"C",1196.0]],"dgch":false,"ch2":false},{"n":"ZIZZO11","cl":"A","ten":20,"mrr":2175.0,"ch":0.0,"dg":1196.0,"fr":0.0,"lOct":1196.0,"lNov":0,"ev":[[2,"D",1196.0]],"dgch":false,"ch2":false},{"n":"GDA - Olab","cl":"A","ten":28,"mrr":1189.8,"ch":1189.8,"dg":0.0,"fr":0.0,"lOct":1189.8,"lNov":0,"ev":[[1,"C",1189.8]],"dgch":false,"ch2":false},{"n":"Klaiden","cl":"A","ten":5,"mrr":1189.0,"ch":1189.0,"dg":0.0,"fr":0.0,"lOct":1189.0,"lNov":0,"ev":[[2,"C",1189.0]],"dgch":false,"ch2":false},{"n":"Multiburó","cl":"A","ten":67,"mrr":1338.0,"ch":0.0,"dg":1189.0,"fr":0.0,"lOct":1189.0,"lNov":0,"ev":[[9,"D",1189.0]],"dgch":false,"ch2":false},{"n":"JOINLIST","cl":"A","ten":87,"mrr":1187.0,"ch":1187.0,"dg":0.0,"fr":0.0,"lOct":1187.0,"lNov":0,"ev":[[10,"C",1187.0]],"dgch":false,"ch2":false},{"n":"Comercial de Trajes","cl":"A","ten":22,"mrr":1179.0,"ch":1179.0,"dg":0.0,"fr":0.0,"lOct":1179.0,"lNov":0,"ev":[[6,"C",1179.0]],"dgch":false,"ch2":false},{"n":"Carposition","cl":"A","ten":39,"mrr":1177.0,"ch":1177.0,"dg":0.0,"fr":0.0,"lOct":1177.0,"lNov":0,"ev":[[3,"C",1177.0]],"dgch":false,"ch2":false},{"n":"Epinova Bio Labs","cl":"A","ten":9,"mrr":1177.0,"ch":1177.0,"dg":0.0,"fr":0.0,"lOct":1177.0,"lNov":0,"ev":[[9,"C",1177.0]],"dgch":false,"ch2":false},{"n":"TECDOFY","cl":"A","ten":25,"mrr":1655.0,"ch":0.0,"dg":1166.98,"fr":0.0,"lOct":1166.98,"lNov":0,"ev":[[2,"D",389.0],[6,"D",777.98]],"dgch":false,"ch2":false},{"n":"Pasión X Viajes","cl":"AA","ten":12,"mrr":2324.0,"ch":0.0,"dg":1162.0,"fr":0.0,"lOct":1162.0,"lNov":0,"ev":[[4,"D",830.0],[6,"D",332.0]],"dgch":false,"ch2":false},{"n":"Bicofi Real Estate","cl":"A","ten":112,"mrr":1143.0,"ch":1143.0,"dg":0.0,"fr":0.0,"lOct":1143.0,"lNov":0,"ev":[[1,"C",1143.0]],"dgch":false,"ch2":false},{"n":"Octhopus","cl":"AA","ten":73,"mrr":5189.0,"ch":0.0,"dg":1142.0,"fr":0.0,"lOct":1142.0,"lNov":0,"ev":[[1,"D",299.0],[2,"D",99.0],[4,"D",495.0],[6,"D",99.0],[8,"D",150.0]],"dgch":false,"ch2":false,"cons":"Z26","asesor":"Fátima","cid":"924"},{"n":"MIRA DIAMANTE SOLUCLOUD","cl":"A","ten":18,"mrr":1364.0,"ch":0.0,"dg":1122.0,"fr":0.0,"lOct":1122.0,"lNov":0,"ev":[[7,"D",1122.0]],"dgch":false,"ch2":false},{"n":"Gip Grupo Inmobiliario Del Pacifico","cl":"A","ten":0,"mrr":1119.0,"ch":1119.0,"dg":0.0,"fr":0.0,"lOct":1119.0,"lNov":0,"ev":[[1,"C",1119.0]],"dgch":false,"ch2":false},{"n":"INTERCLICK TELECOMUNICACIONES","cl":"A","ten":0,"mrr":0.0,"ch":1119.0,"dg":0.0,"fr":0.0,"lOct":1119.0,"lNov":0,"ev":[[3,"C",1119.0]],"dgch":false,"ch2":false},{"n":"IT GREEN","cl":"A","ten":1,"mrr":0.0,"ch":1119.0,"dg":0.0,"fr":0.0,"lOct":1119.0,"lNov":0,"ev":[[4,"C",1119.0]],"dgch":false,"ch2":false},{"n":"La Ceiba Bosque Urbano","cl":"A","ten":0,"mrr":0.0,"ch":1119.0,"dg":0.0,"fr":0.0,"lOct":1119.0,"lNov":0,"ev":[[2,"C",1119.0]],"dgch":false,"ch2":false},{"n":"Naatix","cl":"A","ten":3,"mrr":0.0,"ch":1119.0,"dg":0.0,"fr":0.0,"lOct":1119.0,"lNov":0,"ev":[[9,"C",1119.0]],"dgch":false,"ch2":false},{"n":"Sunnies","cl":"A","ten":4,"mrr":1119.0,"ch":1119.0,"dg":0.0,"fr":0.0,"lOct":1119.0,"lNov":0,"ev":[[5,"C",1119.0]],"dgch":false,"ch2":false},{"n":"Grupo Orve","cl":"A","ten":111,"mrr":2083.0,"ch":0.0,"dg":1104.0,"fr":0.0,"lOct":1104.0,"lNov":0,"ev":[[6,"D",1104.0]],"dgch":false,"ch2":false},{"n":"Ruandi","cl":"A","ten":66,"mrr":1084.0,"ch":1084.0,"dg":0.0,"fr":0.0,"lOct":1084.0,"lNov":0,"ev":[[10,"C",1084.0]],"dgch":false,"ch2":false},{"n":"Recsolog","cl":"A","ten":35,"mrr":1079.0,"ch":1079.0,"dg":0.0,"fr":0.0,"lOct":1079.0,"lNov":0,"ev":[[9,"C",1079.0]],"dgch":false,"ch2":false},{"n":"ACTIVA MEXICO","cl":"A","ten":53,"mrr":0.0,"ch":1078.0,"dg":0.0,"fr":0.0,"lOct":1078.0,"lNov":0,"ev":[[5,"C",1078.0]],"dgch":false,"ch2":false},{"n":"transportes BPG SAS. DE CV.","cl":"A","ten":43,"mrr":2546.0,"ch":0.0,"dg":1077.0,"fr":0.0,"lOct":1077.0,"lNov":0,"ev":[[6,"D",99.0],[8,"D",978.0]],"dgch":false,"ch2":false},{"n":"Smart Lending SPV","cl":"A","ten":93,"mrr":1069.0,"ch":1069.0,"dg":0.0,"fr":0.0,"lOct":1069.0,"lNov":0,"ev":[[5,"C",1069.0]],"dgch":false,"ch2":false},{"n":"labsus lab","cl":"AA","ten":72,"mrr":5840.0,"ch":0.0,"dg":1053.0,"fr":0.0,"lOct":1053.0,"lNov":0,"ev":[[7,"D",1053.0]],"dgch":false,"ch2":false,"cons":"C37","asesor":"Erick","cid":"58545"},{"n":"ISAGAS","cl":"AA","ten":63,"mrr":3089.0,"ch":0.0,"dg":1047.0,"fr":0.0,"lOct":1047.0,"lNov":0,"ev":[[9,"D",1047.0]],"dgch":false,"ch2":false},{"n":"KARTODROMO OSCAR CASILLAS","cl":"A","ten":1,"mrr":0.0,"ch":1029.0,"dg":0.0,"fr":0.0,"lOct":1029.0,"lNov":0,"ev":[[9,"C",1029.0]],"dgch":false,"ch2":false},{"n":"ISESA GENERADORES","cl":"B","ten":7,"mrr":0.0,"ch":967.0,"dg":49.5,"fr":0.0,"lOct":1016.5,"lNov":0,"ev":[[2,"D",49.5],[9,"C",967.0]],"dgch":true,"ch2":false},{"n":"Grupo SERVEX","cl":"AA","ten":100,"mrr":2968.0,"ch":0.0,"dg":1000.0,"fr":0.0,"lOct":1000.0,"lNov":0,"ev":[[10,"D",1000.0]],"dgch":false,"ch2":false},{"n":"Grupo Colorines","cl":"B","ten":9,"mrr":0.0,"ch":999.0,"dg":0.0,"fr":0.0,"lOct":999.0,"lNov":0,"ev":[[2,"C",999.0]],"dgch":false,"ch2":false},{"n":"Valdi abogados","cl":"A","ten":24,"mrr":991.38,"ch":989.0,"dg":2.38,"fr":0.0,"lOct":991.38,"lNov":0,"ev":[[2,"D",2.38],[3,"C",989.0]],"dgch":true,"ch2":false},{"n":"DENTAL GOMEZ FARIAS","cl":"AA","ten":11,"mrr":5249.0,"ch":0.0,"dg":990.0,"fr":0.0,"lOct":990.0,"lNov":0,"ev":[[1,"D",990.0]],"dgch":false,"ch2":false},{"n":"Ambientec","cl":"A","ten":50,"mrr":986.0,"ch":986.0,"dg":0.0,"fr":0.0,"lOct":986.0,"lNov":0,"ev":[[5,"C",986.0]],"dgch":false,"ch2":false},{"n":"Lapso At","cl":"A","ten":14,"mrr":1959.0,"ch":0.0,"dg":980.0,"fr":0.0,"lOct":980.0,"lNov":0,"ev":[[2,"D",980.0]],"dgch":false,"ch2":false},{"n":"Treasure Travel Mexico","cl":"A","ten":42,"mrr":2159.0,"ch":0.0,"dg":980.0,"fr":0.0,"lOct":980.0,"lNov":0,"ev":[[1,"D",980.0]],"dgch":false,"ch2":false},{"n":"Servitaxi Rincón de Palma Real","cl":"B","ten":1,"mrr":0.0,"ch":979.31,"dg":0.0,"fr":0.0,"lOct":979.31,"lNov":0,"ev":[[6,"C",979.31]],"dgch":false,"ch2":false},{"n":"AFS","cl":"B","ten":19,"mrr":979.0,"ch":1958.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":979.0,"ev":[[4,"C",979.0],[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"AKA LABORATORIOS","cl":"B","ten":58,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[5,"C",979.0]],"dgch":false,"ch2":false},{"n":"Allsafe","cl":"B","ten":0,"mrr":0.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[2,"C",979.0]],"dgch":false,"ch2":false},{"n":"Arrendo Properties by Pulppo","cl":"B","ten":81,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[5,"C",979.0]],"dgch":false,"ch2":false},{"n":"Bloque9 Estrategias en Internet","cl":"B","ten":4,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[5,"C",979.0]],"dgch":false,"ch2":false},{"n":"Bodegard","cl":"B","ten":41,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[9,"C",979.0]],"dgch":false,"ch2":false},{"n":"CONECTATE","cl":"B","ten":18,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[8,"C",979.0]],"dgch":false,"ch2":false},{"n":"CORRUBOX MEXICO","cl":"B","ten":10,"mrr":0.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[6,"C",979.0]],"dgch":false,"ch2":false},{"n":"Firehood","cl":"B","ten":18,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[10,"C",979.0]],"dgch":false,"ch2":false},{"n":"Fletes DN","cl":"B","ten":0,"mrr":0.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[2,"C",979.0]],"dgch":false,"ch2":false},{"n":"Flexzone","cl":"B","ten":48,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[7,"C",979.0]],"dgch":false,"ch2":false},{"n":"GLOBAL BIENES RAICES","cl":"B","ten":1,"mrr":0.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[4,"C",979.0]],"dgch":false,"ch2":false},{"n":"Grupo Hermes Querétaro","cl":"B","ten":94,"mrr":979.0,"ch":195.0,"dg":784.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[2,"D",784.0],[5,"C",195.0]],"dgch":true,"ch2":false},{"n":"Grupo PROASA","cl":"A","ten":68,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[5,"C",979.0]],"dgch":false,"ch2":false},{"n":"Grupo Scully","cl":"B","ten":3,"mrr":0.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[2,"C",979.0]],"dgch":false,"ch2":false},{"n":"Hotel kaan","cl":"B","ten":2,"mrr":0.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[7,"C",979.0]],"dgch":false,"ch2":false},{"n":"IMPERIO LUXURY REAL ESTATE SERVICES","cl":"B","ten":26,"mrr":0.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[5,"C",979.0]],"dgch":false,"ch2":false},{"n":"Inmex Capital","cl":"B","ten":14,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[10,"C",979.0]],"dgch":false,"ch2":false},{"n":"Koltin","cl":"AAA","ten":41,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[4,"C",979.0]],"dgch":false,"ch2":false,"cons":"F48","asesor":"Fátima","cid":"127502"},{"n":"NEXUM","cl":"B","ten":2,"mrr":0.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[8,"C",979.0]],"dgch":false,"ch2":false},{"n":"OSPEM AUTOMOTRIZ","cl":"B","ten":11,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[4,"C",979.0]],"dgch":false,"ch2":false},{"n":"PAPER SPOT TORREON","cl":"B","ten":44,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[5,"C",979.0]],"dgch":false,"ch2":false},{"n":"PRONETWORKS","cl":"B","ten":8,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[2,"C",979.0]],"dgch":false,"ch2":false},{"n":"Premier Tours","cl":"B","ten":8,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[9,"C",979.0]],"dgch":false,"ch2":false},{"n":"Quality Orbi","cl":"B","ten":39,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[9,"C",979.0]],"dgch":false,"ch2":false},{"n":"ROYAL HOME","cl":"B","ten":43,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[4,"C",979.0]],"dgch":false,"ch2":false},{"n":"Real Segovia","cl":"B","ten":21,"mrr":0.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[4,"C",979.0]],"dgch":false,"ch2":false},{"n":"Recarga Y Gana","cl":"B","ten":1,"mrr":0.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[8,"C",979.0]],"dgch":false,"ch2":false},{"n":"Remate Muebles de Oficina","cl":"B","ten":88,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[10,"C",979.0]],"dgch":false,"ch2":false},{"n":"SEER TRAFICO","cl":"B","ten":22,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[1,"C",979.0]],"dgch":false,"ch2":false},{"n":"SOC ADVANCE SOLUTIONS","cl":"B","ten":55,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[5,"C",979.0]],"dgch":false,"ch2":false},{"n":"Sneakerstore","cl":"A","ten":48,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[5,"C",979.0]],"dgch":false,"ch2":false},{"n":"Startickets Mexico","cl":"B","ten":3,"mrr":0.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[6,"C",979.0]],"dgch":false,"ch2":false},{"n":"THL INMOBILIARIA","cl":"B","ten":101,"mrr":979.0,"ch":490.0,"dg":489.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[7,"D",489.0],[10,"C",490.0]],"dgch":true,"ch2":false},{"n":"Tekno Parques Industriales","cl":"B","ten":19,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[4,"C",979.0]],"dgch":false,"ch2":false},{"n":"Torres Livet","cl":"B","ten":23,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[3,"C",979.0]],"dgch":false,"ch2":false},{"n":"Urbanelle BH Inmobiliaria","cl":"B","ten":4,"mrr":0.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[6,"C",979.0]],"dgch":false,"ch2":false},{"n":"Virtual Homes","cl":"A","ten":39,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[5,"C",979.0]],"dgch":false,"ch2":false},{"n":"Vivienda En Corto","cl":"B","ten":9,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[5,"C",979.0]],"dgch":false,"ch2":false},{"n":"Zavi Asistencia","cl":"B","ten":4,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":979.0,"lNov":0,"ev":[[1,"C",979.0]],"dgch":false,"ch2":false},{"n":"DobleG Inmobiliaria","cl":"C","ten":11,"mrr":489.0,"ch":978.0,"dg":0.0,"fr":0.0,"lOct":978.0,"lNov":0,"ev":[[1,"C",489.0],[10,"C",489.0]],"dgch":false,"ch2":true},{"n":"RED MAGISTERIAL POR MEXICO","cl":"C","ten":1,"mrr":0.0,"ch":978.0,"dg":0.0,"fr":0.0,"lOct":978.0,"lNov":0,"ev":[[4,"C",489.0],[8,"C",489.0]],"dgch":false,"ch2":true},{"n":"Viajes Macull","cl":"B","ten":2,"mrr":0.0,"ch":0.0,"dg":958.0,"fr":0.0,"lOct":958.0,"lNov":0,"ev":[[10,"D",958.0]],"dgch":false,"ch2":false},{"n":"TUSALDOMX","cl":"A","ten":10,"mrr":0.0,"ch":0.0,"dg":957.7,"fr":0.0,"lOct":957.7,"lNov":0,"ev":[[4,"D",903.7],[7,"D",54.0]],"dgch":false,"ch2":false},{"n":"Dicap Desarrollos","cl":"A","ten":7,"mrr":0.0,"ch":3349.0,"dg":951.0,"fr":0.0,"lOct":951.0,"lNov":3349.0,"ev":[[7,"D",381.0],[10,"D",570.0],[11,"C",3349.0]],"dgch":false,"ch2":false},{"n":"PAN AMERICAN COMPOSITES","cl":"B","ten":60,"mrr":944.0,"ch":944.0,"dg":0.0,"fr":0.0,"lOct":944.0,"lNov":0,"ev":[[7,"C",944.0]],"dgch":false,"ch2":false},{"n":"Raúl Alejandro Figueroa Palma","cl":"A","ten":10,"mrr":0.0,"ch":0.0,"dg":938.0,"fr":0.0,"lOct":938.0,"lNov":0,"ev":[[10,"D",938.0]],"dgch":false,"ch2":false},{"n":"Contempo BR","cl":"A","ten":115,"mrr":1959.0,"ch":0.0,"dg":930.0,"fr":0.0,"lOct":930.0,"lNov":0,"ev":[[9,"D",930.0]],"dgch":false,"ch2":false},{"n":"VAQCSA Corregidora","cl":"A","ten":22,"mrr":928.0,"ch":928.0,"dg":0.0,"fr":0.0,"lOct":928.0,"lNov":0,"ev":[[9,"C",928.0]],"dgch":false,"ch2":false},{"n":"Dolce Mondo","cl":"A","ten":152,"mrr":1900.0,"ch":0.0,"dg":921.0,"fr":0.0,"lOct":921.0,"lNov":0,"ev":[[2,"D",921.0]],"dgch":false,"ch2":false},{"n":"Creditas","cl":"AA","ten":22,"mrr":3319.0,"ch":0.0,"dg":918.0,"fr":0.0,"lOct":918.0,"lNov":0,"ev":[[4,"D",918.0]],"dgch":false,"ch2":false},{"n":"Grupo Premier","cl":"AA","ten":52,"mrr":3185.0,"ch":0.0,"dg":898.0,"fr":0.0,"lOct":898.0,"lNov":0,"ev":[[5,"D",807.0],[8,"D",91.0]],"dgch":false,"ch2":false},{"n":"KINEOUMF","cl":"AA","ten":20,"mrr":4684.0,"ch":0.0,"dg":898.0,"fr":0.0,"lOct":898.0,"lNov":0,"ev":[[8,"D",898.0]],"dgch":false,"ch2":false},{"n":"Futuro Seguro Agente de Seguros y de Fianzas","cl":"C","ten":23,"mrr":1046.0,"ch":0.0,"dg":897.0,"fr":0.0,"lOct":897.0,"lNov":0,"ev":[[2,"D",897.0]],"dgch":false,"ch2":false},{"n":"Puerta del Cielo","cl":"B","ten":10,"mrr":889.0,"ch":889.0,"dg":0.0,"fr":0.0,"lOct":889.0,"lNov":0,"ev":[[6,"C",889.0]],"dgch":false,"ch2":false},{"n":"EMPRESAS BASGON Y BASANT","cl":"B","ten":82,"mrr":885.0,"ch":885.0,"dg":0.0,"fr":0.0,"lOct":885.0,"lNov":0,"ev":[[9,"C",885.0]],"dgch":false,"ch2":false},{"n":"Grupo Códice","cl":"B","ten":66,"mrr":1078.0,"ch":0.0,"dg":880.0,"fr":0.0,"lOct":880.0,"lNov":0,"ev":[[10,"D",880.0]],"dgch":false,"ch2":false},{"n":"FabricAir Latin America","cl":"AAA","ten":70,"mrr":14413.41,"ch":0.0,"dg":862.1,"fr":0.0,"lOct":862.1,"lNov":0,"ev":[[9,"D",862.1]],"dgch":false,"ch2":false,"cons":"D9","asesor":"Dan","cid":"60271"},{"n":"remax altitud","cl":"A","ten":74,"mrr":1890.0,"ch":0.0,"dg":861.0,"fr":0.0,"lOct":861.0,"lNov":0,"ev":[[10,"D",861.0]],"dgch":false,"ch2":false},{"n":"MxBoxing","cl":"B","ten":34,"mrr":839.0,"ch":839.0,"dg":0.0,"fr":0.0,"lOct":839.0,"lNov":0,"ev":[[6,"C",839.0]],"dgch":false,"ch2":false},{"n":"Plásticos Automotrices de Sahagún","cl":"B","ten":10,"mrr":826.0,"ch":826.0,"dg":0.0,"fr":0.0,"lOct":826.0,"lNov":0,"ev":[[3,"C",826.0]],"dgch":false,"ch2":false},{"n":"Llano de la Torre","cl":"B","ten":86,"mrr":800.0,"ch":800.0,"dg":0.0,"fr":0.0,"lOct":800.0,"lNov":0,"ev":[[6,"C",800.0]],"dgch":false,"ch2":false},{"n":"HUELLITAS RESORT GDL","cl":"A","ten":39,"mrr":2398.0,"ch":0.0,"dg":799.0,"fr":0.0,"lOct":799.0,"lNov":0,"ev":[[10,"D",799.0]],"dgch":false,"ch2":false},{"n":"JP Consultores Informáticos","cl":"B","ten":56,"mrr":799.0,"ch":489.0,"dg":310.0,"fr":0.0,"lOct":799.0,"lNov":0,"ev":[[5,"D",310.0],[10,"C",489.0]],"dgch":true,"ch2":false},{"n":"Protección Juridica","cl":"B","ten":51,"mrr":0.0,"ch":799.0,"dg":0.0,"fr":0.0,"lOct":799.0,"lNov":0,"ev":[[7,"C",799.0]],"dgch":false,"ch2":false},{"n":"Perfilan ARG","cl":"B","ten":2,"mrr":797.0,"ch":797.0,"dg":0.0,"fr":0.0,"lOct":797.0,"lNov":0,"ev":[[1,"C",797.0]],"dgch":false,"ch2":false},{"n":"Gardnes Consultores","cl":"A","ten":111,"mrr":1749.0,"ch":0.0,"dg":792.0,"fr":0.0,"lOct":792.0,"lNov":0,"ev":[[5,"D",792.0]],"dgch":false,"ch2":false},{"n":"Altamira 360","cl":"C","ten":15,"mrr":979.0,"ch":0.0,"dg":784.0,"fr":0.0,"lOct":784.0,"lNov":0,"ev":[[3,"D",784.0]],"dgch":false,"ch2":false},{"n":"Artesanal.com.mx","cl":"C","ten":66,"mrr":229.0,"ch":0.0,"dg":784.0,"fr":0.0,"lOct":784.0,"lNov":0,"ev":[[9,"D",784.0]],"dgch":false,"ch2":false},{"n":"Benedetti’s Pizza San Luis","cl":"B","ten":22,"mrr":783.0,"ch":783.0,"dg":0.0,"fr":0.0,"lOct":783.0,"lNov":0,"ev":[[1,"C",783.0]],"dgch":false,"ch2":false},{"n":"Las Residencias","cl":"AA","ten":29,"mrr":4233.0,"ch":0.0,"dg":768.6,"fr":0.0,"lOct":768.6,"lNov":0,"ev":[[8,"D",768.6]],"dgch":false,"ch2":false},{"n":"Alpez Servicios Financieros","cl":"AA","ten":91,"mrr":4200.0,"ch":3450.0,"dg":750.0,"fr":0.0,"lOct":750.0,"lNov":3450.0,"ev":[[7,"D",750.0],[11,"C",3450.0]],"dgch":false,"ch2":false},{"n":"Sheep","cl":"B","ten":111,"mrr":0.0,"ch":747.0,"dg":1.72,"fr":0.0,"lOct":748.72,"lNov":0,"ev":[[3,"D",1.72],[7,"C",747.0]],"dgch":true,"ch2":false},{"n":"GROW Real Estate","cl":"B","ten":29,"mrr":734.0,"ch":489.0,"dg":245.0,"fr":0.0,"lOct":734.0,"lNov":0,"ev":[[1,"D",245.0],[7,"C",489.0]],"dgch":true,"ch2":false},{"n":"Soluciones Hipotecarias","cl":"B","ten":1,"mrr":0.0,"ch":734.0,"dg":0.0,"fr":0.0,"lOct":734.0,"lNov":0,"ev":[[3,"C",734.0]],"dgch":false,"ch2":false},{"n":"Trezentos","cl":"B","ten":10,"mrr":734.0,"ch":734.0,"dg":0.0,"fr":0.0,"lOct":734.0,"lNov":0,"ev":[[2,"C",734.0]],"dgch":false,"ch2":false},{"n":"QuikPeso","cl":"B","ten":15,"mrr":730.0,"ch":730.0,"dg":0.0,"fr":0.0,"lOct":730.0,"lNov":0,"ev":[[7,"C",730.0]],"dgch":false,"ch2":false},{"n":"REMAX LIFE","cl":"AA","ten":68,"mrr":3598.0,"ch":0.0,"dg":720.0,"fr":0.0,"lOct":720.0,"lNov":0,"ev":[[3,"D",621.0],[4,"D",99.0]],"dgch":false,"ch2":false},{"n":"StratoLegal","cl":"AA","ten":19,"mrr":3728.0,"ch":0.0,"dg":700.0,"fr":0.0,"lOct":700.0,"lNov":0,"ev":[[6,"D",350.0],[7,"D",350.0]],"dgch":false,"ch2":false},{"n":"apei tech","cl":"B","ten":0,"mrr":0.0,"ch":700.0,"dg":0.0,"fr":0.0,"lOct":700.0,"lNov":0,"ev":[[4,"C",700.0]],"dgch":false,"ch2":false},{"n":"APEI TECH","cl":"A","ten":6,"mrr":0.0,"ch":0.0,"dg":699.0,"fr":0.0,"lOct":699.0,"lNov":0,"ev":[[9,"D",699.0]],"dgch":false,"ch2":false},{"n":"GrowX Agency","cl":"A","ten":65,"mrr":3078.0,"ch":0.0,"dg":693.0,"fr":0.0,"lOct":693.0,"lNov":0,"ev":[[2,"D",693.0]],"dgch":false,"ch2":false},{"n":"Cocinas del Futuro AP","cl":"AA","ten":41,"mrr":4134.0,"ch":5512.0,"dg":689.0,"fr":0.0,"lOct":689.0,"lNov":5512.0,"ev":[[9,"D",689.0],[11,"C",5512.0]],"dgch":false,"ch2":false,"cons":"F71","asesor":"Fátima","cid":"138709"},{"n":"GDA - Asesores en Diagnóstico Clínico","cl":"AA","ten":65,"mrr":689.0,"ch":689.0,"dg":0.0,"fr":0.0,"lOct":689.0,"lNov":0,"ev":[[1,"C",689.0]],"dgch":false,"ch2":false},{"n":"GDA - BMR","cl":"AAA","ten":37,"mrr":689.0,"ch":689.0,"dg":0.0,"fr":0.0,"lOct":689.0,"lNov":0,"ev":[[1,"C",689.0]],"dgch":false,"ch2":false},{"n":"GDA - Family Labs Norte","cl":"AA","ten":34,"mrr":689.0,"ch":689.0,"dg":0.0,"fr":0.0,"lOct":689.0,"lNov":0,"ev":[[1,"C",689.0]],"dgch":false,"ch2":false},{"n":"GDA - Lister","cl":"AAA","ten":37,"mrr":689.0,"ch":689.0,"dg":0.0,"fr":0.0,"lOct":689.0,"lNov":0,"ev":[[1,"C",689.0]],"dgch":false,"ch2":false},{"n":"Globovista","cl":"B","ten":13,"mrr":689.0,"ch":689.0,"dg":0.0,"fr":0.0,"lOct":689.0,"lNov":0,"ev":[[6,"C",689.0]],"dgch":false,"ch2":false},{"n":"ULTRA UNIFORMES MÉXICO","cl":"B","ten":101,"mrr":687.0,"ch":687.0,"dg":0.0,"fr":0.0,"lOct":687.0,"lNov":0,"ev":[[3,"C",687.0]],"dgch":false,"ch2":false},{"n":"Banquetes Alfresco","cl":"A","ten":74,"mrr":1659.0,"ch":0.0,"dg":680.0,"fr":0.0,"lOct":680.0,"lNov":0,"ev":[[2,"D",680.0]],"dgch":false,"ch2":false},{"n":"Abkam","cl":"A","ten":141,"mrr":679.0,"ch":679.0,"dg":0.0,"fr":0.0,"lOct":679.0,"lNov":0,"ev":[[6,"C",679.0]],"dgch":false,"ch2":false},{"n":"GAIATELCOM","cl":"A","ten":26,"mrr":2034.0,"ch":0.0,"dg":678.0,"fr":0.0,"lOct":678.0,"lNov":0,"ev":[[3,"D",678.0]],"dgch":false,"ch2":false},{"n":"Jiro","cl":"AA","ten":77,"mrr":670.0,"ch":670.0,"dg":0.0,"fr":0.0,"lOct":670.0,"lNov":0,"ev":[[1,"C",670.0]],"dgch":false,"ch2":false},{"n":"Not Just","cl":"AAA","ten":9,"mrr":0.0,"ch":0.0,"dg":669.66,"fr":0.0,"lOct":669.66,"lNov":0,"ev":[[5,"D",588.0],[8,"D",81.66]],"dgch":false,"ch2":false,"cons":"Z20","asesor":"Erick","cid":"177762"},{"n":"Nefrored","cl":"A","ten":68,"mrr":1088.0,"ch":0.0,"dg":669.0,"fr":0.0,"lOct":669.0,"lNov":0,"ev":[[1,"D",599.0],[8,"D",70.0]],"dgch":false,"ch2":false},{"n":"BLACKNET","cl":"B","ten":0,"mrr":0.0,"ch":668.0,"dg":0.0,"fr":0.0,"lOct":668.0,"lNov":0,"ev":[[9,"C",668.0]],"dgch":false,"ch2":false},{"n":"SAFTU","cl":"A","ten":65,"mrr":2532.5,"ch":0.0,"dg":650.0,"fr":0.0,"lOct":650.0,"lNov":0,"ev":[[9,"D",650.0]],"dgch":false,"ch2":false},{"n":"STO Consulting","cl":"B","ten":37,"mrr":649.0,"ch":649.0,"dg":0.0,"fr":0.0,"lOct":649.0,"lNov":0,"ev":[[10,"C",649.0]],"dgch":false,"ch2":false},{"n":"Shai","cl":"AAA","ten":127,"mrr":6650.0,"ch":0.0,"dg":625.0,"fr":0.0,"lOct":625.0,"lNov":0,"ev":[[1,"D",375.0],[7,"D",250.0]],"dgch":false,"ch2":false},{"n":"Industrias la cascada","cl":"AA","ten":42,"mrr":1599.0,"ch":0.0,"dg":620.0,"fr":0.0,"lOct":620.0,"lNov":0,"ev":[[10,"D",620.0]],"dgch":false,"ch2":false},{"n":"3DX","cl":"A","ten":45,"mrr":2023.0,"ch":0.0,"dg":607.0,"fr":0.0,"lOct":607.0,"lNov":0,"ev":[[7,"D",607.0]],"dgch":false,"ch2":false},{"n":"Jopident","cl":"A","ten":64,"mrr":1407.0,"ch":0.0,"dg":605.0,"fr":0.0,"lOct":605.0,"lNov":0,"ev":[[2,"D",467.0],[3,"D",138.0]],"dgch":false,"ch2":false},{"n":"DATA SMART INFORMATIC","cl":"B","ten":83,"mrr":799.0,"ch":0.0,"dg":604.0,"fr":0.0,"lOct":604.0,"lNov":0,"ev":[[9,"D",604.0]],"dgch":false,"ch2":false},{"n":"Plennia Global","cl":"AA","ten":20,"mrr":5599.0,"ch":0.0,"dg":598.0,"fr":0.0,"lOct":598.0,"lNov":0,"ev":[[5,"D",598.0]],"dgch":false,"ch2":false,"cons":"Z60","asesor":"Fátima","cid":"171225"},{"n":"KUMON LA PRADERA","cl":"B","ten":10,"mrr":597.0,"ch":597.0,"dg":0.0,"fr":0.0,"lOct":597.0,"lNov":0,"ev":[[5,"C",597.0]],"dgch":false,"ch2":false},{"n":"GRUPO DICAE  SA DE CV","cl":"B","ten":22,"mrr":596.0,"ch":596.0,"dg":0.0,"fr":0.0,"lOct":596.0,"lNov":0,"ev":[[1,"C",596.0]],"dgch":false,"ch2":false},{"n":"IntegraObra","cl":"B","ten":3,"mrr":579.0,"ch":579.0,"dg":15.0,"fr":0.0,"lOct":594.0,"lNov":0,"ev":[[1,"D",15.0],[4,"C",579.0]],"dgch":true,"ch2":false},{"n":"KW - Pedregal","cl":"AA","ten":97,"mrr":6184.0,"ch":0.0,"dg":594.0,"fr":0.0,"lOct":594.0,"lNov":0,"ev":[[1,"D",198.0],[2,"D",99.0],[9,"D",297.0]],"dgch":false,"ch2":false,"cons":"D45","asesor":"Dan","cid":"3298"},{"n":"EMPODERA SALUD","cl":"AAA","ten":53,"mrr":14890.98,"ch":0.0,"dg":589.01,"fr":0.0,"lOct":589.01,"lNov":0,"ev":[[7,"D",589.01]],"dgch":false,"ch2":false,"cons":"D11","asesor":"Dan","cid":"114019"},{"n":"PAQUETERIA MATUS","cl":"A","ten":63,"mrr":1964.0,"ch":0.0,"dg":589.0,"fr":0.0,"lOct":589.0,"lNov":0,"ev":[[4,"D",490.0],[7,"D",99.0]],"dgch":false,"ch2":false},{"n":"Asmed","cl":"B","ten":102,"mrr":588.0,"ch":588.0,"dg":0.0,"fr":0.0,"lOct":588.0,"lNov":0,"ev":[[2,"C",588.0]],"dgch":false,"ch2":false},{"n":"Centro Evaluador Klaster House","cl":"B","ten":17,"mrr":0.0,"ch":588.0,"dg":0.0,"fr":0.0,"lOct":588.0,"lNov":0,"ev":[[10,"C",588.0]],"dgch":false,"ch2":false},{"n":"Cole Majzner arquitectos","cl":"B","ten":40,"mrr":588.0,"ch":489.0,"dg":99.0,"fr":0.0,"lOct":588.0,"lNov":0,"ev":[[6,"D",99.0],[10,"C",489.0]],"dgch":true,"ch2":false},{"n":"LUNAH ECO-RESORTS","cl":"B","ten":51,"mrr":588.0,"ch":588.0,"dg":0.0,"fr":0.0,"lOct":588.0,"lNov":0,"ev":[[10,"C",588.0]],"dgch":false,"ch2":false},{"n":"RI Networks","cl":"B","ten":68,"mrr":588.0,"ch":588.0,"dg":0.0,"fr":0.0,"lOct":588.0,"lNov":0,"ev":[[3,"C",588.0]],"dgch":false,"ch2":false},{"n":"Reec Agency","cl":"B","ten":55,"mrr":0.0,"ch":783.0,"dg":0.0,"fr":0.0,"lOct":588.0,"lNov":195.0,"ev":[[4,"C",588.0],[11,"C",195.0]],"dgch":false,"ch2":false},{"n":"TechMahindra","cl":"B","ten":83,"mrr":588.0,"ch":588.0,"dg":0.0,"fr":0.0,"lOct":588.0,"lNov":0,"ev":[[8,"C",588.0]],"dgch":false,"ch2":false},{"n":"Traducción Simultánea Especializada","cl":"B","ten":35,"mrr":588.0,"ch":588.0,"dg":0.0,"fr":0.0,"lOct":588.0,"lNov":0,"ev":[[1,"C",588.0]],"dgch":false,"ch2":false},{"n":"Kite Logistics SAPI de CV","cl":"B","ten":100,"mrr":0.0,"ch":1274.78,"dg":0.0,"fr":0.0,"lOct":587.78,"lNov":687.0,"ev":[[2,"C",587.78],[11,"C",687.0]],"dgch":false,"ch2":false},{"n":"CUBIA FLEXIA","cl":"B","ten":5,"mrr":0.0,"ch":579.0,"dg":0.0,"fr":0.0,"lOct":579.0,"lNov":0,"ev":[[8,"C",579.0]],"dgch":false,"ch2":false},{"n":"Royal Armored Vehicles","cl":"B","ten":20,"mrr":0.0,"ch":579.0,"dg":0.0,"fr":0.0,"lOct":579.0,"lNov":0,"ev":[[4,"C",579.0]],"dgch":false,"ch2":false},{"n":"SOLAR POWER AMERICA","cl":"B","ten":56,"mrr":0.0,"ch":579.0,"dg":0.0,"fr":0.0,"lOct":579.0,"lNov":0,"ev":[[7,"C",579.0]],"dgch":false,"ch2":false},{"n":"si Propiedades","cl":"B","ten":42,"mrr":579.0,"ch":579.0,"dg":0.0,"fr":0.0,"lOct":579.0,"lNov":0,"ev":[[5,"C",579.0]],"dgch":false,"ch2":false},{"n":"Virket - EnDigital","cl":"AAA","ten":128,"mrr":6730.57,"ch":0.0,"dg":572.53,"fr":0.0,"lOct":572.53,"lNov":0,"ev":[[1,"D",458.47],[2,"D",56.47],[4,"D",12.89],[5,"D",19.8],[8,"D",24.9]],"dgch":false,"ch2":false,"cons":"D56","asesor":"Dan","cid":"472"},{"n":"Remax Unlimited","cl":"B","ten":85,"mrr":979.0,"ch":0.0,"dg":560.0,"fr":0.0,"lOct":560.0,"lNov":0,"ev":[[3,"D",560.0]],"dgch":false,"ch2":false},{"n":"NDGAGE","cl":"B","ten":3,"mrr":0.0,"ch":549.0,"dg":0.0,"fr":0.0,"lOct":549.0,"lNov":0,"ev":[[5,"C",549.0]],"dgch":false,"ch2":false},{"n":"GS Trackme - Sercurezza","cl":"B","ten":58,"mrr":548.0,"ch":548.0,"dg":0.0,"fr":0.0,"lOct":548.0,"lNov":0,"ev":[[7,"C",548.0]],"dgch":false,"ch2":false},{"n":"SPARKGAM","cl":"B","ten":2,"mrr":0.0,"ch":0.0,"dg":539.0,"fr":0.0,"lOct":539.0,"lNov":0,"ev":[[10,"D",539.0]],"dgch":false,"ch2":false},{"n":"Envíosperros","cl":"B","ten":48,"mrr":957.0,"ch":0.0,"dg":613.2,"fr":0.0,"lOct":527.4,"lNov":85.8,"ev":[[2,"D",428.4],[9,"D",99.0],[11,"D",85.8]],"dgch":false,"ch2":false},{"n":"Altius Group","cl":"C","ten":17,"mrr":499.0,"ch":522.0,"dg":0.0,"fr":0.0,"lOct":522.0,"lNov":0,"ev":[[2,"C",522.0]],"dgch":false,"ch2":false},{"n":"CRISTAL SERVICIOS","cl":"B","ten":0,"mrr":0.0,"ch":519.0,"dg":0.0,"fr":0.0,"lOct":519.0,"lNov":0,"ev":[[10,"C",519.0]],"dgch":false,"ch2":false},{"n":"FOBE","cl":"B","ten":1,"mrr":0.0,"ch":519.0,"dg":0.0,"fr":0.0,"lOct":519.0,"lNov":0,"ev":[[10,"C",519.0]],"dgch":false,"ch2":false},{"n":"Grupo Altiora","cl":"B","ten":0,"mrr":0.0,"ch":519.0,"dg":0.0,"fr":0.0,"lOct":519.0,"lNov":0,"ev":[[9,"C",519.0]],"dgch":false,"ch2":false},{"n":"INTERHOME GJ","cl":"B","ten":0,"mrr":0.0,"ch":519.0,"dg":0.0,"fr":0.0,"lOct":519.0,"lNov":0,"ev":[[9,"C",519.0]],"dgch":false,"ch2":false},{"n":"MIZAR HEALTH MEXICO","cl":"B","ten":0,"mrr":0.0,"ch":519.0,"dg":0.0,"fr":0.0,"lOct":519.0,"lNov":0,"ev":[[10,"C",519.0]],"dgch":false,"ch2":false},{"n":"SOLUCIONES QC","cl":"B","ten":0,"mrr":0.0,"ch":519.0,"dg":0.0,"fr":0.0,"lOct":519.0,"lNov":0,"ev":[[10,"C",519.0]],"dgch":false,"ch2":false},{"n":"ferreclimas","cl":"B","ten":0,"mrr":0.0,"ch":519.0,"dg":0.0,"fr":0.0,"lOct":519.0,"lNov":0,"ev":[[10,"C",519.0]],"dgch":false,"ch2":false},{"n":"Plotters MX International","cl":"C","ten":105,"mrr":489.0,"ch":0.0,"dg":517.24,"fr":0.0,"lOct":517.24,"lNov":0,"ev":[[8,"D",517.24]],"dgch":false,"ch2":false},{"n":"AT AUTOMATION","cl":"B","ten":101,"mrr":989.0,"ch":0.0,"dg":500.0,"fr":0.0,"lOct":500.0,"lNov":0,"ev":[[2,"D",500.0]],"dgch":false,"ch2":false},{"n":"Administracion Inmobiliaria y Servicios Legales","cl":"B","ten":90,"mrr":1187.0,"ch":0.0,"dg":500.0,"fr":0.0,"lOct":500.0,"lNov":0,"ev":[[1,"D",500.0]],"dgch":false,"ch2":false},{"n":"Neek Tulum","cl":"B","ten":55,"mrr":500.0,"ch":500.0,"dg":0.0,"fr":0.0,"lOct":500.0,"lNov":0,"ev":[[4,"C",500.0]],"dgch":false,"ch2":false},{"n":"PEST CONTROL","cl":"B","ten":39,"mrr":588.0,"ch":0.0,"dg":500.0,"fr":0.0,"lOct":500.0,"lNov":0,"ev":[[6,"D",500.0]],"dgch":false,"ch2":false},{"n":"Burs AI","cl":"B","ten":25,"mrr":0.0,"ch":499.0,"dg":0.0,"fr":0.0,"lOct":499.0,"lNov":0,"ev":[[10,"C",499.0]],"dgch":false,"ch2":false},{"n":"AGROMASTER","cl":"A","ten":6,"mrr":0.0,"ch":0.0,"dg":495.0,"fr":0.0,"lOct":495.0,"lNov":0,"ev":[[6,"D",495.0]],"dgch":false,"ch2":false},{"n":"Inmobilia Town Square","cl":"A","ten":101,"mrr":1787.0,"ch":1292.0,"dg":495.0,"fr":0.0,"lOct":495.0,"lNov":1292.0,"ev":[[5,"D",495.0],[11,"C",1292.0]],"dgch":false,"ch2":false},{"n":"KW - Vistahermosa","cl":"AA","ten":130,"mrr":1281.0,"ch":0.0,"dg":495.0,"fr":0.0,"lOct":495.0,"lNov":0,"ev":[[1,"D",99.0],[3,"D",396.0]],"dgch":false,"ch2":false},{"n":"ZD - Zenco","cl":"A","ten":13,"mrr":2058.0,"ch":0.0,"dg":495.0,"fr":0.0,"lOct":495.0,"lNov":0,"ev":[[3,"D",495.0]],"dgch":false,"ch2":false},{"n":"360 Chem","cl":"B","ten":68,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"A&A Bienes Raíces","cl":"C","ten":59,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[5,"C",489.0]],"dgch":false,"ch2":false},{"n":"ALTIORA INMOBILIARIA","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"ANCANA LIVING","cl":"C","ten":39,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[3,"C",489.0]],"dgch":false,"ch2":false},{"n":"APEX Capital México","cl":"C","ten":2,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"AUTOMOTRIZ TECNOLOGIA DE TABASCO","cl":"C","ten":7,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[10,"C",489.0]],"dgch":false,"ch2":false},{"n":"Alcius Grupo Consultor","cl":"C","ten":4,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[5,"C",489.0]],"dgch":false,"ch2":false},{"n":"Alcon Construcciones","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[3,"C",489.0]],"dgch":false,"ch2":false},{"n":"Altiora Capital","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[5,"C",489.0]],"dgch":false,"ch2":false},{"n":"Alux Capital","cl":"C","ten":51,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[10,"C",489.0]],"dgch":false,"ch2":false},{"n":"Annova Logistics","cl":"C","ten":29,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[10,"C",489.0]],"dgch":false,"ch2":false},{"n":"Avezado Abogados Penales","cl":"C","ten":8,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[10,"C",489.0]],"dgch":false,"ch2":false},{"n":"Aviaxa","cl":"B","ten":70,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"B. A. I. E.","cl":"C","ten":38,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[9,"C",489.0]],"dgch":false,"ch2":false},{"n":"BLACK TRUST MÉXICO","cl":"C","ten":57,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[6,"C",489.0]],"dgch":false,"ch2":false},{"n":"Bajio 360","cl":"C","ten":5,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[5,"C",489.0]],"dgch":false,"ch2":false},{"n":"Benefits4U","cl":"C","ten":13,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[9,"C",489.0]],"dgch":false,"ch2":false},{"n":"Biotechgraft de Mexico","cl":"C","ten":9,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"Bioteracel","cl":"C","ten":2,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[2,"C",489.0]],"dgch":false,"ch2":false},{"n":"Boma Coaching & Analysis","cl":"C","ten":9,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"Braille International","cl":"B","ten":76,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[1,"C",489.0]],"dgch":false,"ch2":false},{"n":"Brida IT Services","cl":"C","ten":88,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[5,"C",489.0]],"dgch":false,"ch2":false},{"n":"Bsafe","cl":"C","ten":7,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[7,"C",489.0]],"dgch":false,"ch2":false},{"n":"CARSA","cl":"C","ten":48,"mrr":169.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[7,"C",489.0]],"dgch":false,"ch2":false},{"n":"CITTÁ VIURE","cl":"C","ten":57,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"CITUR","cl":"C","ten":7,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"COMERCIALIZADORA GHJM","cl":"C","ten":74,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"COMERCIALIZADORA SIN FRONTERAS","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"CONSTRUYE","cl":"C","ten":6,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[2,"C",489.0]],"dgch":false,"ch2":false},{"n":"Caribean D","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[5,"C",489.0]],"dgch":false,"ch2":false},{"n":"Centro de Capacitación y Resultados","cl":"B","ten":70,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[7,"C",489.0]],"dgch":false,"ch2":false},{"n":"Centro integral infantil prisma","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[3,"C",489.0]],"dgch":false,"ch2":false},{"n":"Cimarrones de Queretaro","cl":"C","ten":6,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[6,"C",489.0]],"dgch":false,"ch2":false},{"n":"Clarivate Lifescience by Insudempre","cl":"C","ten":9,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"Comercial Regasa","cl":"C","ten":3,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[6,"C",489.0]],"dgch":false,"ch2":false},{"n":"Corazón de Malta","cl":"B","ten":83,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[3,"C",489.0]],"dgch":false,"ch2":false},{"n":"Correduria Pública 5 de Quintana Roo","cl":"C","ten":44,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[3,"C",489.0]],"dgch":false,"ch2":false},{"n":"Covive","cl":"C","ten":17,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"Crescloud","cl":"C","ten":6,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"DECKGRUPO INTEGRAL","cl":"C","ten":27,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"DISENSA FC","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"DISTRIBUIDORA MEDICA ONCOPHARMAX SA DE CV","cl":"B","ten":31,"mrr":639.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[9,"C",489.0]],"dgch":false,"ch2":false},{"n":"Diagnóstico Medico a Domicilio","cl":"C","ten":27,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[3,"C",489.0]],"dgch":false,"ch2":false},{"n":"Dios Del Aire CLN","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[7,"C",489.0]],"dgch":false,"ch2":false},{"n":"ELECTRONICOS INTMEX","cl":"C","ten":16,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[6,"C",489.0]],"dgch":false,"ch2":false},{"n":"ENTREPISOS","cl":"C","ten":11,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[6,"C",489.0]],"dgch":false,"ch2":false},{"n":"ENVIRONET TELECOMUNICACIONES","cl":"C","ten":24,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[7,"C",489.0]],"dgch":false,"ch2":false},{"n":"Equipatec Tecnol","cl":"C","ten":32,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[10,"C",489.0]],"dgch":false,"ch2":false},{"n":"Equipos y Consumibles Xerox","cl":"C","ten":4,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[5,"C",489.0]],"dgch":false,"ch2":false},{"n":"Equipos y Desarrollos Informaticos","cl":"C","ten":18,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[5,"C",489.0]],"dgch":false,"ch2":false},{"n":"Estradata","cl":"C","ten":14,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"FOLLOW ME BRAND","cl":"C","ten":8,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"Flash Visas","cl":"C","ten":6,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[1,"C",489.0]],"dgch":false,"ch2":false},{"n":"Flor de Luna","cl":"C","ten":18,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[10,"C",489.0]],"dgch":false,"ch2":false},{"n":"Frente Cardenista de Coahuila A C","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"GMRV Consultoría Administrativa","cl":"A","ten":90,"mrr":1098.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[7,"C",489.0]],"dgch":false,"ch2":false},{"n":"GoLogo","cl":"C","ten":46,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[3,"C",489.0]],"dgch":false,"ch2":false},{"n":"Grand Shuttle Cancun","cl":"C","ten":12,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"Grupo Altive","cl":"C","ten":1,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[1,"C",489.0]],"dgch":false,"ch2":false},{"n":"Grupo CBCA","cl":"C","ten":40,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[7,"C",489.0]],"dgch":false,"ch2":false},{"n":"Grupo Jaran","cl":"C","ten":56,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[1,"C",489.0]],"dgch":false,"ch2":false},{"n":"Grupo Mas 6","cl":"C","ten":17,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[5,"C",489.0]],"dgch":false,"ch2":false},{"n":"Grupo NIID AIR SA","cl":"C","ten":2,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[9,"C",489.0]],"dgch":false,"ch2":false},{"n":"Grupo Sirob","cl":"C","ten":23,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[7,"C",489.0]],"dgch":false,"ch2":false},{"n":"Grupo sigma mas TM","cl":"C","ten":7,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[3,"C",489.0]],"dgch":false,"ch2":false},{"n":"Habefic","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[5,"C",489.0]],"dgch":false,"ch2":false},{"n":"Hecasoft Technologies","cl":"C","ten":4,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[2,"C",489.0]],"dgch":false,"ch2":false},{"n":"Host Tax","cl":"C","ten":7,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[3,"C",489.0]],"dgch":false,"ch2":false},{"n":"Humane International School","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"INMODEHOGAR SA DE CV","cl":"C","ten":19,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"INTEDA","cl":"C","ten":11,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[6,"C",489.0]],"dgch":false,"ch2":false},{"n":"ITTSM","cl":"C","ten":13,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[3,"C",489.0]],"dgch":false,"ch2":false},{"n":"Incubnt","cl":"C","ten":26,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[1,"C",489.0]],"dgch":false,"ch2":false},{"n":"Inmomento Real Estate","cl":"C","ten":34,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"JOLIE PEEL","cl":"C","ten":12,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[5,"C",489.0]],"dgch":false,"ch2":false},{"n":"Juguetes y novedades Carlangas","cl":"C","ten":34,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[1,"C",489.0]],"dgch":false,"ch2":false},{"n":"KR33 SOLUTIONS","cl":"C","ten":36,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[7,"C",489.0]],"dgch":false,"ch2":false},{"n":"Kawiil Mx","cl":"C","ten":21,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[1,"C",489.0]],"dgch":false,"ch2":false},{"n":"LEADERS real estate","cl":"C","ten":10,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[3,"C",489.0]],"dgch":false,"ch2":false},{"n":"Laboratorio Kima","cl":"C","ten":3,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[2,"C",489.0]],"dgch":false,"ch2":false},{"n":"Logos-Corp México","cl":"C","ten":25,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[10,"C",489.0]],"dgch":false,"ch2":false},{"n":"Luber ingenieria","cl":"C","ten":4,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[6,"C",489.0]],"dgch":false,"ch2":false},{"n":"MA-AR TRANSPORTE LOGISTICO","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[7,"C",489.0]],"dgch":false,"ch2":false},{"n":"MACC Aviation","cl":"C","ten":23,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[3,"C",489.0]],"dgch":false,"ch2":false},{"n":"MB","cl":"C","ten":31,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[3,"C",489.0]],"dgch":false,"ch2":false},{"n":"MENDOZA BRAVO CONSULTORES","cl":"C","ten":32,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[2,"C",489.0]],"dgch":false,"ch2":false},{"n":"MG&A ABOGADOS","cl":"C","ten":28,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[7,"C",489.0]],"dgch":false,"ch2":false},{"n":"MI MUDANCERO","cl":"C","ten":24,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[1,"C",489.0]],"dgch":false,"ch2":false},{"n":"Maxter Super Carpinterias","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[3,"C",489.0]],"dgch":false,"ch2":false},{"n":"MeryLor Internacional","cl":"C","ten":83,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"Mexi frida","cl":"C","ten":51,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[9,"C",489.0]],"dgch":false,"ch2":false},{"n":"Mobiliario Médico Nacional","cl":"B","ten":110,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[7,"C",489.0]],"dgch":false,"ch2":false},{"n":"Modo Fiesta","cl":"C","ten":26,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[10,"C",489.0]],"dgch":false,"ch2":false},{"n":"Movimiento Ciudadano Rio Bravo","cl":"C","ten":2,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"MuebliDoctor","cl":"C","ten":95,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"NTGroup","cl":"C","ten":67,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[10,"C",489.0]],"dgch":false,"ch2":false},{"n":"NomadZ","cl":"C","ten":19,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[10,"C",489.0]],"dgch":false,"ch2":false},{"n":"Námbulo","cl":"C","ten":2,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[1,"C",489.0]],"dgch":false,"ch2":false},{"n":"Operadora Del Norte","cl":"C","ten":11,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[9,"C",489.0]],"dgch":false,"ch2":false},{"n":"Optigrup","cl":"C","ten":83,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[2,"C",489.0]],"dgch":false,"ch2":false},{"n":"PROFESIONALES DE EMPQUE DG","cl":"C","ten":65,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"PRYSE DE MEXICO S.A DE C.V","cl":"C","ten":13,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"Plasticomercial","cl":"C","ten":11,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[10,"C",489.0]],"dgch":false,"ch2":false},{"n":"Price Logistics","cl":"C","ten":20,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"Primera Clase","cl":"C","ten":0,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[1,"C",489.0]],"dgch":false,"ch2":false},{"n":"Promociones Sotto Restaurante","cl":"C","ten":41,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"Pure Clean","cl":"C","ten":16,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[10,"C",489.0]],"dgch":false,"ch2":false},{"n":"Quality Lema","cl":"B","ten":158,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"REMAX Contacto","cl":"B","ten":25,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[1,"C",489.0]],"dgch":false,"ch2":false},{"n":"RESTA TOOLS","cl":"C","ten":94,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[6,"C",489.0]],"dgch":false,"ch2":false},{"n":"Racks y soluciones de entrega","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[5,"C",489.0]],"dgch":false,"ch2":false},{"n":"Rüstung Blindajes","cl":"C","ten":7,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[3,"C",489.0]],"dgch":false,"ch2":false},{"n":"SOLUCIONES DIGITALES WEB","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[2,"C",489.0]],"dgch":false,"ch2":false},{"n":"Schimer","cl":"C","ten":18,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[10,"C",489.0]],"dgch":false,"ch2":false},{"n":"Servicios Industriales del Bajio","cl":"C","ten":3,"mrr":0.0,"ch":195.0,"dg":294.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[5,"D",294.0],[6,"C",195.0]],"dgch":true,"ch2":false},{"n":"Shipclick","cl":"C","ten":67,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[2,"C",489.0]],"dgch":false,"ch2":false},{"n":"Sistemas Secuencia","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"Sky Gate","cl":"C","ten":8,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[5,"C",489.0]],"dgch":false,"ch2":false},{"n":"Smart Drinks Distribution","cl":"C","ten":35,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[1,"C",489.0]],"dgch":false,"ch2":false},{"n":"Sport and Therapy","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"TLG","cl":"C","ten":50,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[10,"C",489.0]],"dgch":false,"ch2":false},{"n":"TW Foods Solutions","cl":"C","ten":4,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[3,"C",489.0]],"dgch":false,"ch2":false},{"n":"Talenthia","cl":"C","ten":6,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[6,"C",489.0]],"dgch":false,"ch2":false},{"n":"Taxis Unidos Camargo","cl":"C","ten":1,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[6,"C",489.0]],"dgch":false,"ch2":false},{"n":"TinyMex","cl":"C","ten":28,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[1,"C",489.0]],"dgch":false,"ch2":false},{"n":"Torre Himalaya 24","cl":"C","ten":1,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[7,"C",489.0]],"dgch":false,"ch2":false},{"n":"TrackChain","cl":"C","ten":74,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"Tropicalia","cl":"B","ten":52,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[7,"C",489.0]],"dgch":false,"ch2":false},{"n":"Usko Inc","cl":"C","ten":4,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[9,"C",489.0]],"dgch":false,"ch2":false},{"n":"Veramar","cl":"C","ten":1,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[4,"C",489.0]],"dgch":false,"ch2":false},{"n":"WALT AND MACON","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[6,"C",489.0]],"dgch":false,"ch2":false},{"n":"Yates Dinka","cl":"C","ten":2,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[8,"C",489.0]],"dgch":false,"ch2":false},{"n":"ZD - Zebra","cl":"A","ten":25,"mrr":2058.0,"ch":0.0,"dg":489.0,"fr":0.0,"lOct":489.0,"lNov":0,"ev":[[10,"D",489.0]],"dgch":false,"ch2":false},{"n":"PlastilinaBTl","cl":"C","ten":67,"mrr":587.0,"ch":0.0,"dg":488.0,"fr":0.0,"lOct":488.0,"lNov":0,"ev":[[5,"D",488.0]],"dgch":false,"ch2":false},{"n":"Fundación Priscilla Guillen AC","cl":"C","ten":23,"mrr":477.0,"ch":477.0,"dg":0.0,"fr":0.0,"lOct":477.0,"lNov":0,"ev":[[1,"C",477.0]],"dgch":false,"ch2":false},{"n":"Technotrade México","cl":"A","ten":64,"mrr":1078.0,"ch":0.0,"dg":470.0,"fr":0.0,"lOct":470.0,"lNov":0,"ev":[[9,"D",470.0]],"dgch":false,"ch2":false},{"n":"Integras mas","cl":"A","ten":64,"mrr":1148.0,"ch":0.0,"dg":466.36,"fr":0.0,"lOct":466.36,"lNov":0,"ev":[[4,"D",0.28],[6,"D",465.8],[10,"D",0.28]],"dgch":false,"ch2":false},{"n":"Aire y Climas","cl":"A","ten":81,"mrr":1645.0,"ch":0.0,"dg":458.0,"fr":0.0,"lOct":458.0,"lNov":0,"ev":[[9,"D",458.0]],"dgch":false,"ch2":false},{"n":"Mantenal Industrial","cl":"C","ten":20,"mrr":0.0,"ch":445.0,"dg":5.0,"fr":0.0,"lOct":450.0,"lNov":0,"ev":[[3,"D",5.0],[9,"C",445.0]],"dgch":true,"ch2":false},{"n":"LG Innotek","cl":"A","ten":24,"mrr":449.0,"ch":449.0,"dg":0.0,"fr":0.0,"lOct":449.0,"lNov":0,"ev":[[1,"C",449.0]],"dgch":false,"ch2":false},{"n":"Crowe Gossler","cl":"B","ten":9,"mrr":0.0,"ch":0.0,"dg":445.0,"fr":0.0,"lOct":445.0,"lNov":0,"ev":[[3,"D",445.0]],"dgch":false,"ch2":false},{"n":"Smart Plan Agente de Seguros y Fianzas","cl":"B","ten":70,"mrr":1794.0,"ch":0.0,"dg":734.0,"fr":0.0,"lOct":435.0,"lNov":299.0,"ev":[[2,"D",435.0],[11,"D",299.0]],"dgch":false,"ch2":false},{"n":"Cima VIP","cl":"A","ten":86,"mrr":1796.0,"ch":0.0,"dg":426.59,"fr":0.0,"lOct":426.59,"lNov":0,"ev":[[5,"D",2.59],[6,"D",424.0]],"dgch":false,"ch2":false},{"n":"Welcome home Mexico","cl":"A","ten":56,"mrr":1179.0,"ch":0.0,"dg":425.0,"fr":0.0,"lOct":425.0,"lNov":0,"ev":[[5,"D",425.0]],"dgch":false,"ch2":false},{"n":"Estradata MH","cl":"C","ten":59,"mrr":415.65,"ch":415.65,"dg":0.0,"fr":0.0,"lOct":415.65,"lNov":0,"ev":[[4,"C",415.65]],"dgch":false,"ch2":false},{"n":"HomiRent","cl":"AAA","ten":54,"mrr":11998.0,"ch":0.0,"dg":407.32,"fr":0.0,"lOct":407.32,"lNov":0,"ev":[[6,"D",407.32]],"dgch":false,"ch2":false,"cons":"F23","asesor":"Fátima","cid":"112607"},{"n":"Allwaze Global","cl":"A","ten":14,"mrr":1120.0,"ch":0.0,"dg":401.6,"fr":0.0,"lOct":401.6,"lNov":0,"ev":[[5,"D",353.6],[8,"D",48.0]],"dgch":false,"ch2":false},{"n":"INTEGRACION DE TECNOLOGIA MEDICA","cl":"A","ten":79,"mrr":1488.0,"ch":0.0,"dg":400.0,"fr":0.0,"lOct":400.0,"lNov":0,"ev":[[6,"D",400.0]],"dgch":false,"ch2":false},{"n":"VERITest","cl":"A","ten":33,"mrr":1995.0,"ch":1596.0,"dg":399.0,"fr":0.0,"lOct":399.0,"lNov":1596.0,"ev":[[2,"D",399.0],[11,"C",1596.0]],"dgch":false,"ch2":false},{"n":"AQM tecnosoluciones","cl":"C","ten":67,"mrr":398.0,"ch":398.0,"dg":0.0,"fr":0.0,"lOct":398.0,"lNov":0,"ev":[[3,"C",398.0]],"dgch":false,"ch2":false},{"n":"Colegio San Charbel","cl":"B","ten":77,"mrr":816.5,"ch":418.5,"dg":398.0,"fr":0.0,"lOct":398.0,"lNov":418.5,"ev":[[9,"D",398.0],[11,"C",418.5]],"dgch":false,"ch2":false},{"n":"SERVICIO TECNICO MORELIA","cl":"AA","ten":96,"mrr":6180.0,"ch":5883.0,"dg":396.62,"fr":0.0,"lOct":396.62,"lNov":5883.0,"ev":[[3,"D",396.0],[5,"D",0.62],[11,"C",5883.0]],"dgch":false,"ch2":false},{"n":"Activo SEO","cl":"B","ten":34,"mrr":867.0,"ch":0.0,"dg":396.0,"fr":0.0,"lOct":396.0,"lNov":0,"ev":[[5,"D",99.0],[10,"D",297.0]],"dgch":false,"ch2":false},{"n":"Chipotle Ads","cl":"A","ten":52,"mrr":4569.0,"ch":0.0,"dg":396.0,"fr":0.0,"lOct":396.0,"lNov":0,"ev":[[7,"D",99.0],[10,"D",297.0]],"dgch":false,"ch2":false},{"n":"Citlali Amezcua","cl":"A","ten":53,"mrr":2159.0,"ch":0.0,"dg":396.0,"fr":0.0,"lOct":396.0,"lNov":0,"ev":[[7,"D",396.0]],"dgch":false,"ch2":false},{"n":"Servicios Residenciales","cl":"B","ten":52,"mrr":787.0,"ch":0.0,"dg":394.0,"fr":0.0,"lOct":394.0,"lNov":0,"ev":[[3,"D",99.0],[4,"D",295.0]],"dgch":false,"ch2":false},{"n":"Henko Inmueble","cl":"C","ten":12,"mrr":0.0,"ch":390.0,"dg":0.0,"fr":0.0,"lOct":390.0,"lNov":0,"ev":[[4,"C",195.0],[9,"C",195.0]],"dgch":false,"ch2":true},{"n":"ONEWATER S DE RL DE CV","cl":"A","ten":86,"mrr":389.0,"ch":389.0,"dg":0.0,"fr":0.0,"lOct":389.0,"lNov":0,"ev":[[1,"C",389.0]],"dgch":false,"ch2":false},{"n":"Blindaje Médico","cl":"A","ten":115,"mrr":2488.0,"ch":0.0,"dg":381.0,"fr":0.0,"lOct":381.0,"lNov":0,"ev":[[3,"D",381.0]],"dgch":false,"ch2":false},{"n":"SMA INVERSIONES INMOBILIARIAS","cl":"C","ten":31,"mrr":375.0,"ch":375.0,"dg":0.0,"fr":0.0,"lOct":375.0,"lNov":0,"ev":[[8,"C",375.0]],"dgch":false,"ch2":false},{"n":"compass4pl","cl":"A","ten":61,"mrr":3779.0,"ch":0.0,"dg":370.8,"fr":0.0,"lOct":370.8,"lNov":0,"ev":[[3,"D",370.8]],"dgch":false,"ch2":false},{"n":"Global Paper Holdings","cl":"C","ten":40,"mrr":369.0,"ch":369.0,"dg":0.0,"fr":0.0,"lOct":369.0,"lNov":0,"ev":[[1,"C",369.0]],"dgch":false,"ch2":false},{"n":"Grupo Alconher","cl":"C","ten":25,"mrr":0.0,"ch":364.0,"dg":0.0,"fr":0.0,"lOct":364.0,"lNov":0,"ev":[[3,"C",169.0],[8,"C",195.0]],"dgch":false,"ch2":true},{"n":"A reservar","cl":"C","ten":4,"mrr":0.0,"ch":359.0,"dg":0.0,"fr":0.0,"lOct":359.0,"lNov":0,"ev":[[8,"C",359.0]],"dgch":false,"ch2":false},{"n":"AC | Real Estate","cl":"C","ten":13,"mrr":359.0,"ch":359.0,"dg":0.0,"fr":0.0,"lOct":359.0,"lNov":0,"ev":[[5,"C",359.0]],"dgch":false,"ch2":false},{"n":"BFORWARD","cl":"C","ten":12,"mrr":359.0,"ch":359.0,"dg":0.0,"fr":0.0,"lOct":359.0,"lNov":0,"ev":[[8,"C",359.0]],"dgch":false,"ch2":false},{"n":"CECAES","cl":"C","ten":42,"mrr":359.0,"ch":359.0,"dg":0.0,"fr":0.0,"lOct":359.0,"lNov":0,"ev":[[1,"C",359.0]],"dgch":false,"ch2":false},{"n":"EXTIN-SON","cl":"C","ten":19,"mrr":398.0,"ch":359.0,"dg":0.0,"fr":0.0,"lOct":359.0,"lNov":0,"ev":[[4,"C",359.0]],"dgch":false,"ch2":false},{"n":"FOB LOGISTICS","cl":"C","ten":9,"mrr":359.0,"ch":359.0,"dg":0.0,"fr":0.0,"lOct":359.0,"lNov":0,"ev":[[5,"C",359.0]],"dgch":false,"ch2":false},{"n":"RH Soluciones","cl":"C","ten":24,"mrr":0.0,"ch":359.0,"dg":0.0,"fr":0.0,"lOct":359.0,"lNov":0,"ev":[[7,"C",359.0]],"dgch":false,"ch2":false},{"n":"Umbrella Consultores Seguros","cl":"C","ten":8,"mrr":0.0,"ch":359.0,"dg":0.0,"fr":0.0,"lOct":359.0,"lNov":0,"ev":[[10,"C",359.0]],"dgch":false,"ch2":false},{"n":"Viandas Industriales","cl":"C","ten":55,"mrr":0.0,"ch":359.0,"dg":0.0,"fr":0.0,"lOct":359.0,"lNov":0,"ev":[[6,"C",359.0]],"dgch":false,"ch2":false},{"n":"Mas clic","cl":"AAA","ten":101,"mrr":9099.99,"ch":0.0,"dg":421.95,"fr":0.0,"lOct":352.92,"lNov":69.03,"ev":[[6,"D",7.93],[10,"D",344.99],[11,"D",69.03]],"dgch":false,"ch2":false,"cons":"F33","asesor":"Fátima","cid":"10546"},{"n":"GASFERA","cl":"A","ten":64,"mrr":1339.0,"ch":0.0,"dg":350.0,"fr":0.0,"lOct":350.0,"lNov":0,"ev":[[6,"D",350.0]],"dgch":false,"ch2":false},{"n":"Lamarck Lab","cl":"A","ten":71,"mrr":1295.0,"ch":0.0,"dg":350.0,"fr":0.0,"lOct":350.0,"lNov":0,"ev":[[4,"D",350.0]],"dgch":false,"ch2":false},{"n":"DANTHEL","cl":"C","ten":20,"mrr":349.0,"ch":349.0,"dg":0.0,"fr":0.0,"lOct":349.0,"lNov":0,"ev":[[1,"C",349.0]],"dgch":false,"ch2":false},{"n":"Personae Consultores","cl":"B","ten":97,"mrr":1460.0,"ch":0.0,"dg":345.0,"fr":0.0,"lOct":345.0,"lNov":0,"ev":[[9,"D",345.0]],"dgch":false,"ch2":false},{"n":"Grupo Magno","cl":"AA","ten":59,"mrr":3445.0,"ch":0.0,"dg":689.0,"fr":0.0,"lOct":344.5,"lNov":344.5,"ev":[[10,"D",344.5],[11,"D",344.5]],"dgch":false,"ch2":false},{"n":"GeoSpectral","cl":"B","ten":61,"mrr":799.0,"ch":0.0,"dg":343.0,"fr":0.0,"lOct":343.0,"lNov":0,"ev":[[1,"D",310.0],[3,"D",33.0]],"dgch":false,"ch2":false},{"n":"Zuhma","cl":"C","ten":20,"mrr":149.0,"ch":0.0,"dg":340.0,"fr":0.0,"lOct":340.0,"lNov":0,"ev":[[8,"D",340.0]],"dgch":false,"ch2":false},{"n":"BAKELGROUP","cl":"C","ten":42,"mrr":489.0,"ch":0.0,"dg":320.0,"fr":0.0,"lOct":320.0,"lNov":0,"ev":[[7,"D",320.0]],"dgch":false,"ch2":false},{"n":"Cruz Vernet / Trade & Customs Law","cl":"A","ten":108,"mrr":279.0,"ch":0.0,"dg":638.0,"fr":0.0,"lOct":319.0,"lNov":319.0,"ev":[[9,"D",319.0],[11,"D",319.0]],"dgch":false,"ch2":false},{"n":"Datso","cl":"B","ten":99,"mrr":898.0,"ch":0.0,"dg":310.0,"fr":0.0,"lOct":310.0,"lNov":0,"ev":[[3,"D",310.0]],"dgch":false,"ch2":false},{"n":"GTC - INSUR","cl":"AAA","ten":9,"mrr":0.0,"ch":0.0,"dg":307.0,"fr":0.0,"lOct":307.0,"lNov":0,"ev":[[7,"D",307.0]],"dgch":false,"ch2":false},{"n":"GRUPO ALVI","cl":"A","ten":29,"mrr":1088.0,"ch":0.0,"dg":306.91,"fr":0.0,"lOct":306.91,"lNov":0,"ev":[[2,"D",306.91]],"dgch":false,"ch2":false},{"n":"3G SEGURIDAD INTEGRAL","cl":"C","ten":63,"mrr":299.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":299.0,"lNov":0,"ev":[[10,"C",299.0]],"dgch":false,"ch2":false},{"n":"Agencia Vanguardia","cl":"C","ten":93,"mrr":299.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":299.0,"lNov":0,"ev":[[2,"C",299.0]],"dgch":false,"ch2":false},{"n":"Apoyo Patrimonial y Empresarial","cl":"C","ten":70,"mrr":299.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":299.0,"lNov":0,"ev":[[10,"C",299.0]],"dgch":false,"ch2":false},{"n":"Aura Selectos","cl":"C","ten":47,"mrr":299.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":299.0,"lNov":0,"ev":[[6,"C",299.0]],"dgch":false,"ch2":false},{"n":"CLEAN MASTER HOME","cl":"C","ten":47,"mrr":299.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":299.0,"lNov":0,"ev":[[9,"C",299.0]],"dgch":false,"ch2":false},{"n":"Industrias Lowe","cl":"C","ten":44,"mrr":299.0,"ch":195.0,"dg":104.0,"fr":0.0,"lOct":299.0,"lNov":0,"ev":[[4,"D",104.0],[5,"C",195.0]],"dgch":true,"ch2":false},{"n":"MI ANTICIPO","cl":"C","ten":58,"mrr":299.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":299.0,"lNov":0,"ev":[[10,"C",299.0]],"dgch":false,"ch2":false},{"n":"MUEBLES MADEN","cl":"C","ten":40,"mrr":0.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":299.0,"lNov":0,"ev":[[3,"C",299.0]],"dgch":false,"ch2":false},{"n":"Metricas","cl":"B","ten":60,"mrr":299.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":299.0,"lNov":0,"ev":[[5,"C",299.0]],"dgch":false,"ch2":false},{"n":"Prax","cl":"C","ten":44,"mrr":299.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":299.0,"lNov":0,"ev":[[4,"C",299.0]],"dgch":false,"ch2":false},{"n":"RETBUSINESS","cl":"C","ten":68,"mrr":299.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":299.0,"lNov":0,"ev":[[3,"C",299.0]],"dgch":false,"ch2":false},{"n":"Retiro 73","cl":"C","ten":67,"mrr":299.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":299.0,"lNov":0,"ev":[[1,"C",299.0]],"dgch":false,"ch2":false},{"n":"SEAN Mexico","cl":"C","ten":70,"mrr":299.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":299.0,"lNov":0,"ev":[[2,"C",299.0]],"dgch":false,"ch2":false},{"n":"Recinto Funeral López","cl":"A","ten":19,"mrr":1660.0,"ch":0.0,"dg":298.87,"fr":0.0,"lOct":298.87,"lNov":0,"ev":[[3,"D",298.87]],"dgch":false,"ch2":false},{"n":"BATTERY MART","cl":"AA","ten":75,"mrr":5504.0,"ch":0.0,"dg":297.0,"fr":0.0,"lOct":297.0,"lNov":0,"ev":[[5,"D",297.0]],"dgch":false,"ch2":false,"cons":"F40","asesor":"Fátima","cid":"48866"},{"n":"Omega Drone","cl":"A","ten":101,"mrr":2098.0,"ch":0.0,"dg":297.0,"fr":0.0,"lOct":297.0,"lNov":0,"ev":[[4,"D",51.0],[5,"D",246.0]],"dgch":false,"ch2":false},{"n":"satvpafc","cl":"A","ten":36,"mrr":1771.0,"ch":0.0,"dg":297.0,"fr":0.0,"lOct":297.0,"lNov":0,"ev":[[10,"D",297.0]],"dgch":false,"ch2":false},{"n":"Visualizza","cl":"C","ten":71,"mrr":0.0,"ch":195.0,"dg":295.0,"fr":0.0,"lOct":295.0,"lNov":195.0,"ev":[[6,"D",295.0],[11,"C",195.0]],"dgch":false,"ch2":false},{"n":"CASBA CONSULTORIA, SEGURIDAD E HIGIENE LABORAL Y SALUD OCUPACIONAL","cl":"C","ten":31,"mrr":489.0,"ch":0.0,"dg":294.0,"fr":0.0,"lOct":294.0,"lNov":0,"ev":[[7,"D",294.0]],"dgch":false,"ch2":false},{"n":"Michi Care Beauty Spa","cl":"C","ten":37,"mrr":489.0,"ch":0.0,"dg":294.0,"fr":0.0,"lOct":294.0,"lNov":0,"ev":[[4,"D",294.0]],"dgch":false,"ch2":false},{"n":"Visitas Guiadas","cl":"B","ten":49,"mrr":777.0,"ch":0.0,"dg":294.0,"fr":0.0,"lOct":294.0,"lNov":0,"ev":[[8,"D",294.0]],"dgch":false,"ch2":false},{"n":"Medicstat Salud Integral","cl":"B","ten":22,"mrr":490.0,"ch":0.0,"dg":291.0,"fr":0.0,"lOct":291.0,"lNov":0,"ev":[[10,"D",291.0]],"dgch":false,"ch2":false},{"n":"Mr. Clean","cl":"A","ten":34,"mrr":1890.0,"ch":0.0,"dg":291.0,"fr":0.0,"lOct":291.0,"lNov":0,"ev":[[4,"D",291.0]],"dgch":false,"ch2":false},{"n":"Ikan experience","cl":"A","ten":49,"mrr":1469.0,"ch":0.0,"dg":290.0,"fr":0.0,"lOct":290.0,"lNov":0,"ev":[[5,"D",290.0]],"dgch":false,"ch2":false},{"n":"David Beas","cl":"C","ten":6,"mrr":0.0,"ch":0.0,"dg":280.0,"fr":0.0,"lOct":280.0,"lNov":0,"ev":[[9,"D",280.0]],"dgch":false,"ch2":false},{"n":"10 Experiences Tour","cl":"C","ten":64,"mrr":279.0,"ch":279.0,"dg":0.0,"fr":0.0,"lOct":279.0,"lNov":0,"ev":[[4,"C",279.0]],"dgch":false,"ch2":false},{"n":"Digicaster","cl":"C","ten":102,"mrr":279.0,"ch":279.0,"dg":0.0,"fr":0.0,"lOct":279.0,"lNov":0,"ev":[[9,"C",279.0]],"dgch":false,"ch2":false},{"n":"Grupo Gopar","cl":"A","ten":30,"mrr":1657.0,"ch":0.0,"dg":279.0,"fr":0.0,"lOct":279.0,"lNov":0,"ev":[[2,"D",279.0]],"dgch":false,"ch2":false},{"n":"HR Consultores","cl":"C","ten":73,"mrr":279.0,"ch":279.0,"dg":0.0,"fr":0.0,"lOct":279.0,"lNov":0,"ev":[[4,"C",279.0]],"dgch":false,"ch2":false},{"n":"MASTERSAFE BLINDAJES","cl":"C","ten":52,"mrr":299.0,"ch":279.0,"dg":0.0,"fr":0.0,"lOct":279.0,"lNov":0,"ev":[[3,"C",279.0]],"dgch":false,"ch2":false},{"n":"Rivera y Asociados","cl":"C","ten":51,"mrr":0.0,"ch":279.0,"dg":0.0,"fr":0.0,"lOct":279.0,"lNov":0,"ev":[[2,"C",279.0]],"dgch":false,"ch2":false},{"n":"Tubepol","cl":"C","ten":62,"mrr":279.0,"ch":279.0,"dg":0.0,"fr":0.0,"lOct":279.0,"lNov":0,"ev":[[1,"C",279.0]],"dgch":false,"ch2":false},{"n":"Grupo Biancco","cl":"C","ten":53,"mrr":268.0,"ch":169.0,"dg":99.0,"fr":0.0,"lOct":268.0,"lNov":0,"ev":[[1,"D",99.0],[9,"C",169.0]],"dgch":true,"ch2":false},{"n":"Andres y Cia","cl":"AAA","ten":34,"mrr":7047.0,"ch":0.0,"dg":261.0,"fr":0.0,"lOct":261.0,"lNov":0,"ev":[[9,"D",261.0]],"dgch":false,"ch2":false,"cons":"D29","asesor":"Dan","cid":"152037"},{"n":"Xolo","cl":"A","ten":41,"mrr":2397.0,"ch":0.0,"dg":792.0,"fr":0.0,"lOct":252.0,"lNov":540.0,"ev":[[9,"D",252.0],[11,"D",540.0]],"dgch":false,"ch2":false},{"n":"INGENIERIA BIOMEDICA DE OCCIDENTE","cl":"B","ten":34,"mrr":639.0,"ch":0.0,"dg":249.0,"fr":0.0,"lOct":249.0,"lNov":0,"ev":[[4,"D",249.0]],"dgch":false,"ch2":false},{"n":"Probemedic Farmacias","cl":"A","ten":6,"mrr":0.0,"ch":0.0,"dg":247.0,"fr":0.0,"lOct":247.0,"lNov":0,"ev":[[8,"D",247.0]],"dgch":false,"ch2":false},{"n":"FLETES ESPECIALIZADOS TOFRA","cl":"A","ten":13,"mrr":2043.0,"ch":0.0,"dg":236.6,"fr":0.0,"lOct":236.6,"lNov":0,"ev":[[3,"D",230.0],[5,"D",6.6]],"dgch":false,"ch2":false},{"n":"Maim","cl":"AAA","ten":37,"mrr":9299.98,"ch":0.0,"dg":232.01,"fr":0.0,"lOct":232.01,"lNov":0,"ev":[[8,"D",50.72],[9,"D",181.29]],"dgch":false,"ch2":false,"cons":"F29","asesor":"Fátima","cid":"145071"},{"n":"Comaudi","cl":"A","ten":39,"mrr":1507.0,"ch":0.0,"dg":230.31,"fr":0.0,"lOct":230.31,"lNov":0,"ev":[[6,"D",10.97],[9,"D",219.34]],"dgch":false,"ch2":false},{"n":"Corporativo Videci","cl":"A","ten":61,"mrr":1959.0,"ch":0.0,"dg":230.0,"fr":0.0,"lOct":230.0,"lNov":0,"ev":[[8,"D",230.0]],"dgch":false,"ch2":false},{"n":"INANET","cl":"A","ten":77,"mrr":1959.0,"ch":0.0,"dg":230.0,"fr":0.0,"lOct":230.0,"lNov":0,"ev":[[7,"D",230.0]],"dgch":false,"ch2":false},{"n":"AMIIPA","cl":"C","ten":42,"mrr":0.0,"ch":229.0,"dg":0.0,"fr":0.0,"lOct":229.0,"lNov":0,"ev":[[3,"C",229.0]],"dgch":false,"ch2":false},{"n":"ASISTEC","cl":"C","ten":38,"mrr":229.0,"ch":229.0,"dg":0.0,"fr":0.0,"lOct":229.0,"lNov":0,"ev":[[5,"C",229.0]],"dgch":false,"ch2":false},{"n":"Studio Creativo","cl":"C","ten":27,"mrr":229.0,"ch":458.0,"dg":0.0,"fr":0.0,"lOct":229.0,"lNov":229.0,"ev":[[5,"C",229.0],[11,"C",229.0]],"dgch":false,"ch2":false},{"n":"imkt publicidad","cl":"C","ten":52,"mrr":0.0,"ch":229.0,"dg":0.0,"fr":0.0,"lOct":229.0,"lNov":0,"ev":[[5,"C",229.0]],"dgch":false,"ch2":false},{"n":"Smart Center Mx","cl":"A","ten":2,"mrr":0.0,"ch":1348.0,"dg":219.9,"fr":0.0,"lOct":219.9,"lNov":1348.0,"ev":[[10,"D",219.9],[11,"C",1348.0]],"dgch":false,"ch2":false},{"n":"Recotecnia","cl":"A","ten":32,"mrr":2064.0,"ch":0.0,"dg":219.0,"fr":0.0,"lOct":219.0,"lNov":0,"ev":[[2,"D",219.0]],"dgch":false,"ch2":false},{"n":"origen","cl":"C","ten":33,"mrr":0.0,"ch":724.0,"dg":214.5,"fr":0.0,"lOct":214.5,"lNov":724.0,"ev":[[10,"D",214.5],[11,"C",724.0]],"dgch":false,"ch2":false},{"n":"Quiron Prevencion","cl":"C","ten":47,"mrr":213.0,"ch":169.0,"dg":44.0,"fr":0.0,"lOct":213.0,"lNov":0,"ev":[[1,"D",44.0],[9,"C",169.0]],"dgch":true,"ch2":false},{"n":"Rentería Flow& Axis Consulting","cl":"C","ten":0,"mrr":0.0,"ch":209.0,"dg":0.0,"fr":0.0,"lOct":209.0,"lNov":0,"ev":[[9,"C",209.0]],"dgch":false,"ch2":false},{"n":"ARDE NAWI","cl":"A","ten":60,"mrr":2159.0,"ch":1959.0,"dg":200.0,"fr":0.0,"lOct":200.0,"lNov":1959.0,"ev":[[8,"D",200.0],[11,"C",1959.0]],"dgch":false,"ch2":false},{"n":"Bravo Manzo Abogados","cl":"A","ten":80,"mrr":1589.0,"ch":0.0,"dg":200.0,"fr":0.0,"lOct":200.0,"lNov":0,"ev":[[1,"D",200.0]],"dgch":false,"ch2":false},{"n":"Grupo Aserti","cl":"AA","ten":4,"mrr":0.0,"ch":0.0,"dg":200.0,"fr":0.0,"lOct":200.0,"lNov":0,"ev":[[9,"D",200.0]],"dgch":false,"ch2":false},{"n":"Oscorp International","cl":"B","ten":99,"mrr":986.0,"ch":0.0,"dg":200.0,"fr":0.0,"lOct":200.0,"lNov":0,"ev":[[6,"D",200.0]],"dgch":false,"ch2":false},{"n":"VIAJES EDUCACIONALES DE ALTA CULTURA","cl":"B","ten":82,"mrr":881.1,"ch":0.0,"dg":200.0,"fr":0.0,"lOct":200.0,"lNov":0,"ev":[[9,"D",200.0]],"dgch":false,"ch2":false},{"n":"AQUA VITA","cl":"C","ten":54,"mrr":199.0,"ch":199.0,"dg":0.0,"fr":0.0,"lOct":199.0,"lNov":0,"ev":[[8,"C",199.0]],"dgch":false,"ch2":false},{"n":"Urban Capital","cl":"A","ten":114,"mrr":2257.0,"ch":2058.0,"dg":199.0,"fr":0.0,"lOct":199.0,"lNov":2058.0,"ev":[[4,"D",199.0],[11,"C",2058.0]],"dgch":false,"ch2":false},{"n":"Computecnicos","cl":"A","ten":118,"mrr":1385.0,"ch":0.0,"dg":198.0,"fr":0.0,"lOct":198.0,"lNov":0,"ev":[[9,"D",99.0],[10,"D",99.0]],"dgch":false,"ch2":false},{"n":"ENCAMINO","cl":"A","ten":74,"mrr":1177.0,"ch":0.0,"dg":198.0,"fr":0.0,"lOct":198.0,"lNov":0,"ev":[[10,"D",198.0]],"dgch":false,"ch2":false},{"n":"Inverdental","cl":"AAA","ten":77,"mrr":10384.04,"ch":0.0,"dg":198.0,"fr":0.0,"lOct":198.0,"lNov":0,"ev":[[5,"D",198.0]],"dgch":false,"ch2":false,"cons":"F9","asesor":"Fátima","cid":"44162"},{"n":"MexEnvios","cl":"B","ten":66,"mrr":398.0,"ch":0.0,"dg":198.0,"fr":0.0,"lOct":198.0,"lNov":0,"ev":[[9,"D",198.0]],"dgch":false,"ch2":false},{"n":"Odontoprev ATC","cl":"AAA","ten":20,"mrr":17428.0,"ch":0.0,"dg":198.0,"fr":0.0,"lOct":198.0,"lNov":0,"ev":[[10,"D",198.0]],"dgch":false,"ch2":false,"cons":"C13","asesor":"Erick","cid":"162545"},{"n":"Prospect Factory","cl":"A","ten":182,"mrr":1348.0,"ch":0.0,"dg":198.0,"fr":0.0,"lOct":198.0,"lNov":0,"ev":[[7,"D",198.0]],"dgch":false,"ch2":false},{"n":"REYSE Maquinaria","cl":"B","ten":37,"mrr":675.0,"ch":1177.0,"dg":198.0,"fr":0.0,"lOct":198.0,"lNov":1177.0,"ev":[[9,"D",198.0],[11,"C",1177.0]],"dgch":false,"ch2":false},{"n":"Valadés & Co.","cl":"C","ten":68,"mrr":279.0,"ch":0.0,"dg":198.0,"fr":0.0,"lOct":198.0,"lNov":0,"ev":[[4,"D",99.0],[7,"D",99.0]],"dgch":false,"ch2":false},{"n":"ADASI FT GROUP","cl":"C","ten":5,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[3,"C",195.0]],"dgch":false,"ch2":false},{"n":"Alivio Capital","cl":"C","ten":10,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[4,"C",195.0]],"dgch":false,"ch2":false},{"n":"BASCO SERVICIOS Y TRANSPORTES","cl":"C","ten":12,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[9,"C",195.0]],"dgch":false,"ch2":false},{"n":"BRAMBILA Y CAMARENA","cl":"C","ten":54,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[10,"C",195.0]],"dgch":false,"ch2":false},{"n":"CEO Mexico","cl":"C","ten":41,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[4,"C",195.0]],"dgch":false,"ch2":false},{"n":"Conexiones ADY","cl":"C","ten":18,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[1,"C",195.0]],"dgch":false,"ch2":false},{"n":"Creativa","cl":"C","ten":3,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[7,"C",195.0]],"dgch":false,"ch2":false},{"n":"Denver Medical","cl":"C","ten":0,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[8,"C",195.0]],"dgch":false,"ch2":false},{"n":"Despacho Ruiz","cl":"C","ten":0,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[6,"C",195.0]],"dgch":false,"ch2":false},{"n":"Dr. Michael Rod","cl":"C","ten":12,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[9,"C",195.0]],"dgch":false,"ch2":false},{"n":"ESG Servicios Migratorios","cl":"C","ten":11,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[8,"C",195.0]],"dgch":false,"ch2":false},{"n":"Estrategia y Soporte Digital Anylú","cl":"C","ten":10,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[6,"C",195.0]],"dgch":false,"ch2":false},{"n":"Farmacias Uruapan","cl":"C","ten":1,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[1,"C",195.0]],"dgch":false,"ch2":false},{"n":"Grupo Vinnicom","cl":"C","ten":11,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[3,"C",195.0]],"dgch":false,"ch2":false},{"n":"INNOVATRACK GPS","cl":"C","ten":33,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[3,"C",195.0]],"dgch":false,"ch2":false},{"n":"Inmobiliaria Gess 2.17","cl":"C","ten":1,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[8,"C",195.0]],"dgch":false,"ch2":false},{"n":"KINDEMEX","cl":"C","ten":3,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[4,"C",195.0]],"dgch":false,"ch2":false},{"n":"Kinha Experience","cl":"C","ten":1,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[6,"C",195.0]],"dgch":false,"ch2":false},{"n":"MULTIPLEX","cl":"B","ten":55,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[1,"C",195.0]],"dgch":false,"ch2":false},{"n":"MkDigital10","cl":"C","ten":1,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[6,"C",195.0]],"dgch":false,"ch2":false},{"n":"Molina Market","cl":"C","ten":3,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[7,"C",195.0]],"dgch":false,"ch2":false},{"n":"Novedades EdgarMHMx","cl":"C","ten":64,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[1,"C",195.0]],"dgch":false,"ch2":false},{"n":"PLAN3","cl":"C","ten":0,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[2,"C",195.0]],"dgch":false,"ch2":false},{"n":"Persianas Marais","cl":"C","ten":1,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[6,"C",195.0]],"dgch":false,"ch2":false},{"n":"Pharma MD","cl":"C","ten":43,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[9,"C",195.0]],"dgch":false,"ch2":false},{"n":"Punto Inmobiliaria Querétaro","cl":"C","ten":76,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[4,"C",195.0]],"dgch":false,"ch2":false},{"n":"Roal Travel","cl":"C","ten":11,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[6,"C",195.0]],"dgch":false,"ch2":false},{"n":"SGI MEXICO","cl":"C","ten":0,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[8,"C",195.0]],"dgch":false,"ch2":false},{"n":"Servicios técnicos y profesionales","cl":"C","ten":1,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[6,"C",195.0]],"dgch":false,"ch2":false},{"n":"Shot & Drink","cl":"C","ten":43,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[9,"C",195.0]],"dgch":false,"ch2":false},{"n":"Smart Solutions","cl":"C","ten":31,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[1,"C",195.0]],"dgch":false,"ch2":false},{"n":"Tauriel Shantal y Tauriel Shantal Jiménez Téllez","cl":"C","ten":0,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[4,"C",195.0]],"dgch":false,"ch2":false},{"n":"Time 4 Branding","cl":"C","ten":17,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[5,"C",195.0]],"dgch":false,"ch2":false},{"n":"Universidad Ducens","cl":"C","ten":10,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[2,"C",195.0]],"dgch":false,"ch2":false},{"n":"Óptica On Global","cl":"C","ten":6,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":195.0,"lNov":0,"ev":[[7,"C",195.0]],"dgch":false,"ch2":false},{"n":"Elevadores EV Internacional","cl":"A","ten":49,"mrr":1088.0,"ch":0.0,"dg":189.93,"fr":0.0,"lOct":189.93,"lNov":0,"ev":[[8,"D",189.93]],"dgch":false,"ch2":false},{"n":"GTC - MG LOMAS","cl":"AAA","ten":9,"mrr":0.0,"ch":0.0,"dg":186.43,"fr":0.0,"lOct":186.43,"lNov":0,"ev":[[7,"D",186.43]],"dgch":false,"ch2":false},{"n":"CONAIP","cl":"A","ten":89,"mrr":5222.98,"ch":0.0,"dg":180.0,"fr":0.0,"lOct":180.0,"lNov":0,"ev":[[8,"D",180.0]],"dgch":false,"ch2":false,"cons":"Z28","asesor":"Fátima","cid":"23220"},{"n":"Place2Work","cl":"B","ten":27,"mrr":849.0,"ch":0.0,"dg":180.0,"fr":0.0,"lOct":180.0,"lNov":0,"ev":[[1,"D",180.0]],"dgch":false,"ch2":false},{"n":"GVA - República Dominicana","cl":"AA","ten":34,"mrr":3802.54,"ch":0.0,"dg":178.97,"fr":0.0,"lOct":178.97,"lNov":0,"ev":[[2,"D",178.97]],"dgch":false,"ch2":false,"cons":"Z50","asesor":"Fátima","cid":"150369"},{"n":"Neo Motor Egza","cl":"A","ten":34,"mrr":1552.0,"ch":0.0,"dg":176.1,"fr":0.0,"lOct":176.1,"lNov":0,"ev":[[7,"D",122.1],[10,"D",54.0]],"dgch":false,"ch2":false},{"n":"ACG Soluciones Aduanales","cl":"C","ten":47,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[10,"C",169.0]],"dgch":false,"ch2":false},{"n":"ALCACIO","cl":"C","ten":47,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[8,"C",169.0]],"dgch":false,"ch2":false},{"n":"ASYA","cl":"C","ten":58,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[3,"C",169.0]],"dgch":false,"ch2":false},{"n":"Astronauta Emocional","cl":"C","ten":58,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[3,"C",169.0]],"dgch":false,"ch2":false},{"n":"BDM LAB","cl":"C","ten":38,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[3,"C",169.0]],"dgch":false,"ch2":false},{"n":"Branding Lab","cl":"C","ten":42,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[3,"C",169.0]],"dgch":false,"ch2":false},{"n":"CECADI Toluca","cl":"C","ten":49,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[10,"C",169.0]],"dgch":false,"ch2":false},{"n":"Cultura Global","cl":"C","ten":44,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[3,"C",169.0]],"dgch":false,"ch2":false},{"n":"DELEMONT SAS","cl":"C","ten":65,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[1,"C",169.0]],"dgch":false,"ch2":false},{"n":"Delthamed Ambulancias","cl":"C","ten":28,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[9,"C",169.0]],"dgch":false,"ch2":false},{"n":"GMG Inmuebles","cl":"C","ten":48,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[9,"C",169.0]],"dgch":false,"ch2":false},{"n":"Global Solutions","cl":"C","ten":48,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[8,"C",169.0]],"dgch":false,"ch2":false},{"n":"Gran Alianza","cl":"C","ten":47,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[6,"C",169.0]],"dgch":false,"ch2":false},{"n":"Grupo Inmobiliario Dali","cl":"C","ten":45,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[8,"C",169.0]],"dgch":false,"ch2":false},{"n":"Hause Arq.","cl":"C","ten":44,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[7,"C",169.0]],"dgch":false,"ch2":false},{"n":"Inmuebles Anzuz","cl":"C","ten":37,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[3,"C",169.0]],"dgch":false,"ch2":false},{"n":"Integra 713","cl":"C","ten":49,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[9,"C",169.0]],"dgch":false,"ch2":false},{"n":"MC Inmobiliaria","cl":"C","ten":54,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[3,"C",169.0]],"dgch":false,"ch2":false},{"n":"MURO Abogados","cl":"C","ten":52,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[3,"C",169.0]],"dgch":false,"ch2":false},{"n":"Mexico Development Center","cl":"C","ten":72,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[9,"C",169.0]],"dgch":false,"ch2":false},{"n":"Orion","cl":"C","ten":48,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[9,"C",169.0]],"dgch":false,"ch2":false},{"n":"PAYME","cl":"C","ten":36,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[6,"C",169.0]],"dgch":false,"ch2":false},{"n":"Quimicos XY","cl":"C","ten":46,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[6,"C",169.0]],"dgch":false,"ch2":false},{"n":"REMAX Mid","cl":"C","ten":36,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[10,"C",169.0]],"dgch":false,"ch2":false},{"n":"Re-inmobiliaria","cl":"C","ten":39,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[9,"C",169.0]],"dgch":false,"ch2":false},{"n":"Red Box Mexico","cl":"C","ten":50,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[8,"C",169.0]],"dgch":false,"ch2":false},{"n":"Reestrena","cl":"C","ten":21,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[1,"C",169.0]],"dgch":false,"ch2":false},{"n":"Rodolfo Guerrero Scott","cl":"C","ten":45,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[6,"C",169.0]],"dgch":false,"ch2":false},{"n":"STB Blindaje","cl":"C","ten":45,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[4,"C",169.0]],"dgch":false,"ch2":false},{"n":"Sanchez Olguín Servicios de Consultoría","cl":"C","ten":37,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[7,"C",169.0]],"dgch":false,"ch2":false},{"n":"Seguridad SMSM","cl":"C","ten":45,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[4,"C",169.0]],"dgch":false,"ch2":false},{"n":"Tiendavideovigilancia.mx","cl":"C","ten":31,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[5,"C",169.0]],"dgch":false,"ch2":false},{"n":"UROLOGICA","cl":"C","ten":49,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[10,"C",169.0]],"dgch":false,"ch2":false},{"n":"Visium Supplies","cl":"C","ten":50,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[9,"C",169.0]],"dgch":false,"ch2":false},{"n":"codebay","cl":"C","ten":45,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[6,"C",169.0]],"dgch":false,"ch2":false},{"n":"do leaders","cl":"C","ten":41,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[2,"C",169.0]],"dgch":false,"ch2":false},{"n":"ramm00","cl":"C","ten":47,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[8,"C",169.0]],"dgch":false,"ch2":false},{"n":"safeguardmx","cl":"C","ten":42,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[4,"C",169.0]],"dgch":false,"ch2":false},{"n":"seo en mexico","cl":"C","ten":50,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":169.0,"lNov":0,"ev":[[9,"C",169.0]],"dgch":false,"ch2":false},{"n":"GVA - México","cl":"AAA","ten":24,"mrr":8067.85,"ch":7899.55,"dg":168.3,"fr":0.0,"lOct":168.3,"lNov":7899.55,"ev":[[7,"D",168.3],[11,"C",7899.55]],"dgch":false,"ch2":false,"cons":"F56","asesor":"Dan","cid":"164875"},{"n":"ucan","cl":"B","ten":52,"mrr":725.31,"ch":0.0,"dg":160.15,"fr":0.0,"lOct":160.15,"lNov":0,"ev":[[1,"D",160.15]],"dgch":false,"ch2":false},{"n":"CHASS INGENIEROS ELECTRICOS","cl":"C","ten":3,"mrr":0.0,"ch":0.0,"dg":160.0,"fr":0.0,"lOct":160.0,"lNov":0,"ev":[[10,"D",160.0]],"dgch":false,"ch2":false},{"n":"Pauliu","cl":"C","ten":11,"mrr":150.87,"ch":150.87,"dg":0.0,"fr":0.0,"lOct":150.87,"lNov":0,"ev":[[7,"C",150.87]],"dgch":false,"ch2":false},{"n":"Diprosa","cl":"B","ten":32,"mrr":687.0,"ch":0.0,"dg":150.0,"fr":0.0,"lOct":150.0,"lNov":0,"ev":[[8,"D",150.0]],"dgch":false,"ch2":false},{"n":"Rip Mosquito","cl":"B","ten":69,"mrr":950.0,"ch":0.0,"dg":150.0,"fr":0.0,"lOct":150.0,"lNov":0,"ev":[[10,"D",150.0]],"dgch":false,"ch2":false},{"n":"Casa Santiago","cl":"C","ten":27,"mrr":299.0,"ch":0.0,"dg":149.5,"fr":0.0,"lOct":149.5,"lNov":0,"ev":[[8,"D",149.5]],"dgch":false,"ch2":false},{"n":"ADG Proctel Ferreteros","cl":"C","ten":11,"mrr":149.0,"ch":149.0,"dg":0.0,"fr":0.0,"lOct":149.0,"lNov":0,"ev":[[7,"C",149.0]],"dgch":false,"ch2":false},{"n":"Comercializadora Hook","cl":"C","ten":11,"mrr":149.0,"ch":149.0,"dg":0.0,"fr":0.0,"lOct":149.0,"lNov":0,"ev":[[7,"C",149.0]],"dgch":false,"ch2":false},{"n":"Facturiva","cl":"C","ten":5,"mrr":0.0,"ch":149.0,"dg":0.0,"fr":0.0,"lOct":149.0,"lNov":0,"ev":[[10,"C",149.0]],"dgch":false,"ch2":false},{"n":"GGA PROCUREMENT","cl":"C","ten":11,"mrr":149.0,"ch":149.0,"dg":0.0,"fr":0.0,"lOct":149.0,"lNov":0,"ev":[[7,"C",149.0]],"dgch":false,"ch2":false},{"n":"Grupo Rofel de Occidente","cl":"C","ten":11,"mrr":149.0,"ch":149.0,"dg":0.0,"fr":0.0,"lOct":149.0,"lNov":0,"ev":[[3,"C",149.0]],"dgch":false,"ch2":false},{"n":"HYPEROX","cl":"C","ten":55,"mrr":149.0,"ch":149.0,"dg":0.0,"fr":0.0,"lOct":149.0,"lNov":0,"ev":[[1,"C",149.0]],"dgch":false,"ch2":false},{"n":"Martin Tours","cl":"C","ten":11,"mrr":149.0,"ch":149.0,"dg":0.0,"fr":0.0,"lOct":149.0,"lNov":0,"ev":[[7,"C",149.0]],"dgch":false,"ch2":false},{"n":"Oliver Dreams","cl":"C","ten":14,"mrr":149.0,"ch":149.0,"dg":0.0,"fr":0.0,"lOct":149.0,"lNov":0,"ev":[[1,"C",149.0]],"dgch":false,"ch2":false},{"n":"PIN BAG MEXICO","cl":"C","ten":16,"mrr":149.0,"ch":149.0,"dg":0.0,"fr":0.0,"lOct":149.0,"lNov":0,"ev":[[7,"C",149.0]],"dgch":false,"ch2":false},{"n":"The WorkHub Querétaro","cl":"C","ten":101,"mrr":149.0,"ch":149.0,"dg":0.0,"fr":0.0,"lOct":149.0,"lNov":0,"ev":[[9,"C",149.0]],"dgch":false,"ch2":false},{"n":"Emporio Inmobiliario","cl":"B","ten":56,"mrr":1743.67,"ch":0.0,"dg":144.67,"fr":0.0,"lOct":144.67,"lNov":0,"ev":[[1,"D",144.67]],"dgch":false,"ch2":false},{"n":"Grupo Colision","cl":"AA","ten":5,"mrr":0.0,"ch":0.0,"dg":133.07,"fr":0.0,"lOct":133.07,"lNov":0,"ev":[[10,"D",133.07]],"dgch":false,"ch2":false},{"n":"Estech","cl":"C","ten":47,"mrr":129.31,"ch":129.31,"dg":0.0,"fr":0.0,"lOct":129.31,"lNov":0,"ev":[[7,"C",129.31]],"dgch":false,"ch2":false},{"n":"Sebsa Industrial","cl":"C","ten":42,"mrr":129.31,"ch":129.31,"dg":0.0,"fr":0.0,"lOct":129.31,"lNov":0,"ev":[[1,"C",129.31]],"dgch":false,"ch2":false},{"n":"Virtu Office","cl":"A","ten":36,"mrr":1681.03,"ch":0.0,"dg":129.31,"fr":0.0,"lOct":129.31,"lNov":0,"ev":[[3,"D",129.31]],"dgch":false,"ch2":false},{"n":"Fogui","cl":"B","ten":34,"mrr":358.0,"ch":0.0,"dg":119.6,"fr":0.0,"lOct":119.6,"lNov":0,"ev":[[3,"D",119.6]],"dgch":false,"ch2":false},{"n":"HAUS","cl":"B","ten":34,"mrr":607.0,"ch":896.0,"dg":105.97,"fr":0.0,"lOct":105.97,"lNov":896.0,"ev":[[8,"D",105.97],[11,"C",896.0]],"dgch":false,"ch2":false},{"n":"Mouty joyeria","cl":"A","ten":13,"mrr":979.0,"ch":0.0,"dg":105.6,"fr":0.0,"lOct":105.6,"lNov":0,"ev":[[7,"D",105.6]],"dgch":false,"ch2":false},{"n":"Property Solutions","cl":"C","ten":25,"mrr":299.0,"ch":0.0,"dg":113.9,"fr":0.0,"lOct":104.0,"lNov":9.9,"ev":[[6,"D",104.0],[11,"D",9.9]],"dgch":false,"ch2":false},{"n":"Cepdi","cl":"A","ten":68,"mrr":2694.0,"ch":0.0,"dg":100.0,"fr":0.0,"lOct":100.0,"lNov":0,"ev":[[6,"D",100.0]],"dgch":false,"ch2":false},{"n":"CLUSTER DE CAPACITACIÓN","cl":"B","ten":85,"mrr":1083.0,"ch":984.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":984.0,"ev":[[1,"D",99.0],[11,"C",984.0]],"dgch":false,"ch2":false},{"n":"Chirá","cl":"B","ten":27,"mrr":588.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[8,"D",99.0]],"dgch":false,"ch2":false},{"n":"FERCO","cl":"C","ten":67,"mrr":578.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[8,"D",99.0]],"dgch":false,"ch2":false},{"n":"Grupo Ja Estudio","cl":"C","ten":53,"mrr":268.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[8,"D",99.0]],"dgch":false,"ch2":false},{"n":"ICYTEG","cl":"A","ten":52,"mrr":2355.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[7,"D",99.0]],"dgch":false,"ch2":false},{"n":"Innovación Hidráulica","cl":"AAA","ten":51,"mrr":7287.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[7,"D",99.0]],"dgch":false,"ch2":false,"cons":"C27","asesor":"Erick","cid":"117127"},{"n":"Interventio Abogados","cl":"C","ten":69,"mrr":268.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[4,"D",99.0]],"dgch":false,"ch2":false},{"n":"JMC CORPORATIVO REAL ESTATE","cl":"B","ten":41,"mrr":786.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[2,"D",99.0]],"dgch":false,"ch2":false},{"n":"Jazper Tech","cl":"A","ten":1,"mrr":99.0,"ch":99.0,"dg":0.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[1,"C",99.0]],"dgch":false,"ch2":false},{"n":"Liceo Humanista","cl":"A","ten":11,"mrr":1078.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[3,"D",99.0]],"dgch":false,"ch2":false},{"n":"MADE PRO INTERNATIONAL","cl":"C","ten":46,"mrr":398.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[4,"D",99.0]],"dgch":false,"ch2":false},{"n":"Nacid","cl":"A","ten":112,"mrr":1949.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[2,"D",99.0]],"dgch":false,"ch2":false},{"n":"OMEDIC","cl":"A","ten":46,"mrr":2387.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[1,"D",99.0]],"dgch":false,"ch2":false},{"n":"PROMOTORA BARRACUDA","cl":"B","ten":26,"mrr":588.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[4,"D",99.0]],"dgch":false,"ch2":false},{"n":"Petroil - GASCYTSA","cl":"B","ten":34,"mrr":1015.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[3,"D",99.0]],"dgch":false,"ch2":false},{"n":"Reference Check","cl":"A","ten":118,"mrr":1668.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[2,"D",99.0]],"dgch":false,"ch2":false},{"n":"Remax Consulting","cl":"AA","ten":97,"mrr":4695.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[10,"D",99.0]],"dgch":false,"ch2":false},{"n":"Remax Inter","cl":"A","ten":115,"mrr":2497.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[10,"D",99.0]],"dgch":false,"ch2":false},{"n":"STM Inyección de Plástico","cl":"A","ten":82,"mrr":1341.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[2,"D",99.0]],"dgch":false,"ch2":false},{"n":"ViTrust","cl":"A","ten":112,"mrr":1242.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[3,"D",99.0]],"dgch":false,"ch2":false},{"n":"Workloft Coworking","cl":"A","ten":91,"mrr":2466.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[2,"D",99.0]],"dgch":false,"ch2":false},{"n":"Xentral","cl":"A","ten":121,"mrr":1276.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[7,"D",99.0]],"dgch":false,"ch2":false},{"n":"quintum","cl":"B","ten":54,"mrr":885.0,"ch":0.0,"dg":99.0,"fr":0.0,"lOct":99.0,"lNov":0,"ev":[[9,"D",99.0]],"dgch":false,"ch2":false},{"n":"Médica Santa Carmen","cl":"A","ten":32,"mrr":2942.0,"ch":0.0,"dg":97.96,"fr":0.0,"lOct":97.96,"lNov":0,"ev":[[6,"D",8.89],[10,"D",89.07]],"dgch":false,"ch2":false},{"n":"Ecocentenario","cl":"AAA","ten":39,"mrr":2454.0,"ch":0.0,"dg":90.0,"fr":0.0,"lOct":90.0,"lNov":0,"ev":[[6,"D",90.0]],"dgch":false,"ch2":false,"cons":"C57","asesor":"Fátima","cid":"142996"},{"n":"Floreria Suspiros","cl":"B","ten":48,"mrr":0.0,"ch":0.0,"dg":90.0,"fr":0.0,"lOct":90.0,"lNov":0,"ev":[[9,"D",90.0]],"dgch":false,"ch2":false},{"n":"Maplin GPS","cl":"B","ten":58,"mrr":1159.0,"ch":0.0,"dg":90.0,"fr":0.0,"lOct":90.0,"lNov":0,"ev":[[7,"D",90.0]],"dgch":false,"ch2":false},{"n":"Nueve 09","cl":"A","ten":50,"mrr":1069.0,"ch":0.0,"dg":90.0,"fr":0.0,"lOct":90.0,"lNov":0,"ev":[[7,"D",90.0]],"dgch":false,"ch2":false},{"n":"Soluciones GAM","cl":"A","ten":59,"mrr":1189.0,"ch":0.0,"dg":90.0,"fr":0.0,"lOct":90.0,"lNov":0,"ev":[[2,"D",90.0]],"dgch":false,"ch2":false},{"n":"ROAL TRANSPORTES","cl":"B","ten":16,"mrr":777.0,"ch":0.0,"dg":85.79,"fr":0.0,"lOct":85.79,"lNov":0,"ev":[[6,"D",46.2],[8,"D",39.59]],"dgch":false,"ch2":false},{"n":"Power Street","cl":"AAA","ten":152,"mrr":15500.0,"ch":0.0,"dg":83.0,"fr":0.0,"lOct":83.0,"lNov":0,"ev":[[1,"D",10.0],[2,"D",28.5],[4,"D",8.0],[5,"D",10.0],[7,"D",3.5],[8,"D",0.5],[9,"D",22.5]],"dgch":false,"ch2":false,"cons":"C7","asesor":"Erick","cid":"261"},{"n":"Global Data Center","cl":"B","ten":41,"mrr":0.0,"ch":0.0,"dg":79.21,"fr":0.0,"lOct":79.21,"lNov":0,"ev":[[8,"D",79.21]],"dgch":false,"ch2":false},{"n":"Weddings Riviera","cl":"A","ten":78,"mrr":2037.0,"ch":0.0,"dg":72.6,"fr":0.0,"lOct":72.6,"lNov":0,"ev":[[5,"D",72.6]],"dgch":false,"ch2":false},{"n":"JAC Celaya","cl":"A","ten":16,"mrr":989.0,"ch":0.0,"dg":66.7,"fr":0.0,"lOct":66.7,"lNov":0,"ev":[[6,"D",66.7]],"dgch":false,"ch2":false},{"n":"KigoChem","cl":"A","ten":78,"mrr":3799.0,"ch":0.0,"dg":65.0,"fr":0.0,"lOct":65.0,"lNov":0,"ev":[[3,"D",65.0]],"dgch":false,"ch2":false},{"n":"Corporación Sayula","cl":"B","ten":16,"mrr":489.0,"ch":0.0,"dg":63.0,"fr":0.0,"lOct":63.0,"lNov":0,"ev":[[7,"D",63.0]],"dgch":false,"ch2":false},{"n":"SIMAGASMEX","cl":"AAA","ten":11,"mrr":8272.0,"ch":0.0,"dg":60.35,"fr":0.0,"lOct":60.35,"lNov":0,"ev":[[7,"D",60.35]],"dgch":false,"ch2":false,"cons":"F65","asesor":"Erick","cid":"177363"},{"n":"GIT-TV","cl":"A","ten":35,"mrr":1691.0,"ch":0.0,"dg":59.7,"fr":0.0,"lOct":59.7,"lNov":0,"ev":[[5,"D",59.7]],"dgch":false,"ch2":false},{"n":"Cachorros y Mas Cachorros","cl":"B","ten":127,"mrr":294.0,"ch":0.0,"dg":54.5,"fr":0.0,"lOct":54.5,"lNov":0,"ev":[[1,"D",54.5]],"dgch":false,"ch2":false},{"n":"Vive Mermejita","cl":"A","ten":6,"mrr":0.0,"ch":0.0,"dg":52.8,"fr":0.0,"lOct":52.8,"lNov":0,"ev":[[6,"D",52.8]],"dgch":false,"ch2":false},{"n":"SEDELCON","cl":"B","ten":6,"mrr":0.0,"ch":0.0,"dg":49.8,"fr":0.0,"lOct":49.8,"lNov":0,"ev":[[8,"D",49.8]],"dgch":false,"ch2":false},{"n":"REMAXProHogar","cl":"A","ten":4,"mrr":0.0,"ch":0.0,"dg":49.5,"fr":0.0,"lOct":49.5,"lNov":0,"ev":[[8,"D",49.5]],"dgch":false,"ch2":false},{"n":"SERATA BANQUETES","cl":"B","ten":7,"mrr":0.0,"ch":1078.0,"dg":49.5,"fr":0.0,"lOct":49.5,"lNov":1078.0,"ev":[[9,"D",49.5],[11,"C",1078.0]],"dgch":false,"ch2":false},{"n":"Bosque Eterno","cl":"A","ten":74,"mrr":2379.48,"ch":0.0,"dg":47.58,"fr":0.0,"lOct":47.58,"lNov":0,"ev":[[1,"D",41.48],[3,"D",6.1]],"dgch":false,"ch2":false},{"n":"FIRMA DE ABOGADOS F&K","cl":"B","ten":6,"mrr":0.0,"ch":0.0,"dg":52.8,"fr":0.0,"lOct":46.2,"lNov":6.6,"ev":[[7,"D",46.2],[11,"D",6.6]],"dgch":false,"ch2":false},{"n":"Ojeda y Caro  Abogados","cl":"C","ten":12,"mrr":0.0,"ch":0.0,"dg":46.0,"fr":0.0,"lOct":46.0,"lNov":0,"ev":[[4,"D",46.0]],"dgch":false,"ch2":false},{"n":"Clinica Digital","cl":"AA","ten":58,"mrr":5691.0,"ch":0.0,"dg":38.6,"fr":0.0,"lOct":38.6,"lNov":0,"ev":[[2,"D",38.6]],"dgch":false,"ch2":false,"cons":"D43","asesor":"Dan","cid":"97357"},{"n":"Gateway Fabrication","cl":"AAA","ten":45,"mrr":11169.0,"ch":0.0,"dg":37.9,"fr":0.0,"lOct":37.9,"lNov":0,"ev":[[8,"D",37.9]],"dgch":false,"ch2":false,"cons":"F30","asesor":"Fátima","cid":"123860"},{"n":"MY NEXT STEP","cl":"AAA","ten":50,"mrr":6784.0,"ch":7293.0,"dg":33.34,"fr":0.0,"lOct":33.34,"lNov":7293.0,"ev":[[4,"D",33.34],[11,"C",7293.0]],"dgch":false,"ch2":false,"cons":"F36","asesor":"Fátima","cid":"121883"},{"n":"CAPTIVO","cl":"A","ten":43,"mrr":1189.0,"ch":0.0,"dg":33.0,"fr":0.0,"lOct":33.0,"lNov":0,"ev":[[5,"D",33.0]],"dgch":false,"ch2":false},{"n":"NAALA MIRROR TECHNOLOGY","cl":"C","ten":84,"mrr":489.0,"ch":0.0,"dg":33.0,"fr":0.0,"lOct":33.0,"lNov":0,"ev":[[3,"D",33.0]],"dgch":false,"ch2":false},{"n":"Numsam Tecnologia","cl":"A","ten":61,"mrr":1796.0,"ch":0.0,"dg":30.0,"fr":0.0,"lOct":30.0,"lNov":0,"ev":[[9,"D",30.0]],"dgch":false,"ch2":false},{"n":"Mederix","cl":"C","ten":51,"mrr":169.0,"ch":0.0,"dg":29.7,"fr":0.0,"lOct":29.7,"lNov":0,"ev":[[3,"D",29.7]],"dgch":false,"ch2":false},{"n":"Línea mujer","cl":"A","ten":16,"mrr":2059.0,"ch":0.0,"dg":25.4,"fr":0.0,"lOct":25.4,"lNov":0,"ev":[[7,"D",25.4]],"dgch":false,"ch2":false},{"n":"Hope Medical Center","cl":"A","ten":8,"mrr":0.0,"ch":0.0,"dg":23.34,"fr":0.0,"lOct":23.34,"lNov":0,"ev":[[8,"D",23.34]],"dgch":false,"ch2":false},{"n":"TTW Dinamica Humana y Negocios","cl":"C","ten":62,"mrr":169.0,"ch":0.0,"dg":23.09,"fr":0.0,"lOct":23.09,"lNov":0,"ev":[[6,"D",23.09]],"dgch":false,"ch2":false},{"n":"Mas Mantenimiento","cl":"A","ten":65,"mrr":3274.0,"ch":0.0,"dg":20.91,"fr":0.0,"lOct":20.91,"lNov":0,"ev":[[9,"D",20.91]],"dgch":false,"ch2":false},{"n":"Conroe Soluciones","cl":"A","ten":68,"mrr":1189.0,"ch":0.0,"dg":670.0,"fr":0.0,"lOct":19.8,"lNov":650.2,"ev":[[10,"D",19.8],[11,"D",650.2]],"dgch":false,"ch2":false},{"n":"Inmuebles Banregio","cl":"A","ten":46,"mrr":1078.0,"ch":0.0,"dg":19.8,"fr":0.0,"lOct":19.8,"lNov":0,"ev":[[3,"D",19.8]],"dgch":false,"ch2":false},{"n":"SISDASA","cl":"B","ten":13,"mrr":687.0,"ch":0.0,"dg":19.8,"fr":0.0,"lOct":19.8,"lNov":0,"ev":[[6,"D",19.8]],"dgch":false,"ch2":false},{"n":"Hemel Unidad de Valuación","cl":"C","ten":91,"mrr":489.0,"ch":0.0,"dg":19.79,"fr":0.0,"lOct":19.79,"lNov":0,"ev":[[8,"D",19.79]],"dgch":false,"ch2":false},{"n":"Adventech Logística","cl":"C","ten":78,"mrr":489.0,"ch":0.0,"dg":16.5,"fr":0.0,"lOct":16.5,"lNov":0,"ev":[[5,"D",16.5]],"dgch":false,"ch2":false},{"n":"Armonmex","cl":"A","ten":6,"mrr":0.0,"ch":0.0,"dg":16.5,"fr":0.0,"lOct":16.5,"lNov":0,"ev":[[6,"D",16.5]],"dgch":false,"ch2":false},{"n":"Sermedi Mx","cl":"A","ten":13,"mrr":1288.0,"ch":1387.0,"dg":16.5,"fr":0.0,"lOct":16.5,"lNov":1387.0,"ev":[[10,"D",16.5],[11,"C",1387.0]],"dgch":false,"ch2":false},{"n":"Corporativo Vegamas","cl":"B","ten":92,"mrr":489.0,"ch":0.0,"dg":13.2,"fr":0.0,"lOct":13.2,"lNov":0,"ev":[[4,"D",6.6],[8,"D",6.6]],"dgch":false,"ch2":false},{"n":"Inmobiliarias MX","cl":"A","ten":71,"mrr":489.0,"ch":0.0,"dg":13.2,"fr":0.0,"lOct":13.2,"lNov":0,"ev":[[4,"D",13.2]],"dgch":false,"ch2":false},{"n":"Dr Jorge Francisco Herrera","cl":"B","ten":17,"mrr":489.0,"ch":0.0,"dg":10.0,"fr":0.0,"lOct":10.0,"lNov":0,"ev":[[9,"D",10.0]],"dgch":false,"ch2":false},{"n":"Kinney Bonded Warehouse","cl":"AA","ten":49,"mrr":3068.0,"ch":0.0,"dg":9.9,"fr":0.0,"lOct":9.9,"lNov":0,"ev":[[5,"D",9.9]],"dgch":false,"ch2":false},{"n":"Jump In","cl":"AA","ten":92,"mrr":7090.0,"ch":0.0,"dg":8.34,"fr":0.0,"lOct":8.34,"lNov":0,"ev":[[10,"D",8.34]],"dgch":false,"ch2":false,"cons":"C47","asesor":"Erick","cid":"552"},{"n":"Probemedic Distribuciones","cl":"AAA","ten":64,"mrr":21584.03,"ch":0.0,"dg":8.3,"fr":0.0,"lOct":8.3,"lNov":0,"ev":[[10,"D",8.3]],"dgch":false,"ch2":false,"cons":"F7","asesor":"Fátima","cid":"112478"},{"n":"AlquimiaPay","cl":"A","ten":67,"mrr":3592.0,"ch":0.0,"dg":6.6,"fr":0.0,"lOct":6.6,"lNov":0,"ev":[[8,"D",6.6]],"dgch":false,"ch2":false},{"n":"Remax Consultoria Inmobiliaria","cl":"B","ten":90,"mrr":979.0,"ch":0.0,"dg":3.45,"fr":0.0,"lOct":3.45,"lNov":0,"ev":[[6,"D",3.45]],"dgch":false,"ch2":false},{"n":"Nauta Global Trade","cl":"A","ten":15,"mrr":1119.0,"ch":0.0,"dg":3.41,"fr":0.0,"lOct":3.41,"lNov":0,"ev":[[10,"D",3.41]],"dgch":false,"ch2":false},{"n":"Grupo Transforma","cl":"A","ten":41,"mrr":1959.0,"ch":0.0,"dg":3.3,"fr":0.0,"lOct":3.3,"lNov":0,"ev":[[3,"D",3.3]],"dgch":false,"ch2":false},{"n":"Spakio","cl":"A","ten":36,"mrr":3016.0,"ch":0.0,"dg":3.3,"fr":0.0,"lOct":3.3,"lNov":0,"ev":[[3,"D",3.3]],"dgch":false,"ch2":false},{"n":"Saules","cl":"B","ten":9,"mrr":0.0,"ch":979.31,"dg":1.72,"fr":0.0,"lOct":1.72,"lNov":979.31,"ev":[[3,"D",0.86],[6,"D",0.86],[11,"C",979.31]],"dgch":false,"ch2":false},{"n":"Ravisa","cl":"C","ten":76,"mrr":489.0,"ch":0.0,"dg":1.67,"fr":0.0,"lOct":1.67,"lNov":0,"ev":[[10,"D",1.67]],"dgch":false,"ch2":false},{"n":"CRONOLOGISTICS MEXICO","cl":"B","ten":49,"mrr":490.0,"ch":0.0,"dg":1.0,"fr":0.0,"lOct":1.0,"lNov":0,"ev":[[1,"D",1.0]],"dgch":false,"ch2":false},{"n":"SEYSA","cl":"A","ten":82,"mrr":1179.0,"ch":0.0,"dg":1.0,"fr":0.0,"lOct":1.0,"lNov":0,"ev":[[6,"D",1.0]],"dgch":false,"ch2":false},{"n":"Ingeniería Consulado","cl":"C","ten":51,"mrr":489.0,"ch":489.0,"dg":0.66,"fr":0.0,"lOct":0.66,"lNov":489.0,"ev":[[5,"D",0.52],[8,"D",0.14],[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"CLIMAHORRO","cl":"A","ten":29,"mrr":1889.0,"ch":1888.97,"dg":0.63,"fr":0.0,"lOct":0.63,"lNov":1888.97,"ev":[[10,"D",0.63],[11,"C",1888.97]],"dgch":false,"ch2":false},{"n":"GS Trackme","cl":"AA","ten":72,"mrr":2288.62,"ch":0.0,"dg":0.62,"fr":0.0,"lOct":0.62,"lNov":0,"ev":[[2,"D",0.62]],"dgch":false,"ch2":false,"cons":"C70","asesor":"Erick","cid":"56655"},{"n":"Remax Plus","cl":"A","ten":75,"mrr":2398.0,"ch":0.0,"dg":0.59,"fr":0.0,"lOct":0.59,"lNov":0,"ev":[[4,"D",0.59]],"dgch":false,"ch2":false},{"n":"SWSUPPLY","cl":"A","ten":49,"mrr":2906.0,"ch":0.0,"dg":0.55,"fr":0.0,"lOct":0.55,"lNov":0,"ev":[[8,"D",0.55]],"dgch":false,"ch2":false},{"n":"Soluciones Médicas","cl":"AA","ten":33,"mrr":4179.0,"ch":0.0,"dg":0.55,"fr":0.0,"lOct":0.55,"lNov":0,"ev":[[1,"D",0.55]],"dgch":false,"ch2":false},{"n":"Mallorca Residence","cl":"B","ten":45,"mrr":979.0,"ch":0.0,"dg":0.52,"fr":0.0,"lOct":0.52,"lNov":0,"ev":[[9,"D",0.52]],"dgch":false,"ch2":false},{"n":"Quality AAA","cl":"B","ten":96,"mrr":848.48,"ch":0.0,"dg":0.52,"fr":0.0,"lOct":0.52,"lNov":0,"ev":[[4,"D",0.52]],"dgch":false,"ch2":false},{"n":"MOTO PARADISE","cl":"A","ten":9,"mrr":0.0,"ch":0.0,"dg":0.36,"fr":0.0,"lOct":0.36,"lNov":0,"ev":[[7,"D",0.36]],"dgch":false,"ch2":false},{"n":"ilexlu","cl":"C","ten":53,"mrr":169.0,"ch":0.0,"dg":0.31,"fr":0.0,"lOct":0.31,"lNov":0,"ev":[[5,"D",0.31]],"dgch":false,"ch2":false},{"n":"Clear Intelligence","cl":"A","ten":62,"mrr":1177.0,"ch":0.0,"dg":0.26,"fr":0.0,"lOct":0.26,"lNov":0,"ev":[[7,"D",0.26]],"dgch":false,"ch2":false},{"n":"Exaris","cl":"C","ten":123,"mrr":489.25,"ch":0.0,"dg":0.25,"fr":0.0,"lOct":0.25,"lNov":0,"ev":[[1,"D",0.12],[5,"D",0.13]],"dgch":false,"ch2":false},{"n":"REMAX Be","cl":"B","ten":101,"mrr":979.0,"ch":0.0,"dg":0.21,"fr":0.0,"lOct":0.21,"lNov":0,"ev":[[9,"D",0.21]],"dgch":false,"ch2":false},{"n":"AESA","cl":"AA","ten":53,"mrr":2097.69,"ch":2295.69,"dg":0.0,"fr":0.0,"lOct":0,"lNov":2295.69,"ev":[[11,"C",2295.69]],"dgch":false,"ch2":false},{"n":"AGORA Arquitectos","cl":"C","ten":66,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"AIRE","cl":"A","ten":30,"mrr":0.0,"ch":0.0,"dg":350.0,"fr":0.0,"lOct":0,"lNov":350.0,"ev":[[11,"D",350.0]],"dgch":false,"ch2":false},{"n":"ALFAPROM","cl":"C","ten":94,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"ARIM","cl":"A","ten":2,"mrr":0.0,"ch":1029.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1029.0,"ev":[[11,"C",1029.0]],"dgch":false,"ch2":false},{"n":"Alianza Multimarca","cl":"AAA","ten":35,"mrr":26594.0,"ch":26594.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":26594.0,"ev":[[11,"C",26594.0]],"dgch":false,"ch2":false,"cons":"D4","asesor":"Dan","cid":"149651"},{"n":"Almavios","cl":"C","ten":49,"mrr":169.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":195.0,"ev":[[11,"C",195.0]],"dgch":false,"ch2":false},{"n":"Alquileres La Perla","cl":"B","ten":31,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":979.0,"ev":[[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"Amevie Instituto Educativo Profesional","cl":"A","ten":12,"mrr":1218.0,"ch":1317.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1317.0,"ev":[[11,"C",1317.0]],"dgch":false,"ch2":false},{"n":"Arro Transportes","cl":"C","ten":51,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"Asesoría internacional","cl":"C","ten":0,"mrr":0.0,"ch":0.0,"dg":0.0,"fr":489.0,"lOct":0.0,"lNov":0,"ev":[[4,"C",0.0]],"dgch":false,"ch2":false},{"n":"Asian Pumps","cl":"B","ten":41,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":979.0,"ev":[[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"BATTERY MART","cl":"AAA","ten":0,"mrr":0.0,"ch":7024.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":7024.0,"ev":[[11,"C",7024.0]],"dgch":false,"ch2":false,"cons":"F40","asesor":"Fátima","cid":"48866"},{"n":"BCG CONSULTORIA","cl":"A","ten":15,"mrr":1179.0,"ch":1179.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1179.0,"ev":[[11,"C",1179.0]],"dgch":false,"ch2":false},{"n":"BOKATTO","cl":"C","ten":58,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":195.0,"ev":[[11,"C",195.0]],"dgch":false,"ch2":false},{"n":"BOSCUS","cl":"AA","ten":3,"mrr":0.0,"ch":3204.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":3204.0,"ev":[[11,"C",3204.0]],"dgch":false,"ch2":false},{"n":"BRAXIS SISTEMAS","cl":"C","ten":0,"mrr":0.0,"ch":209.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":209.0,"ev":[[11,"C",209.0]],"dgch":false,"ch2":false},{"n":"Barron Autotanques","cl":"C","ten":0,"mrr":0.0,"ch":0.0,"dg":0.0,"fr":489.0,"lOct":0.0,"lNov":0,"ev":[[2,"C",0.0]],"dgch":false,"ch2":false},{"n":"Benemas","cl":"A","ten":113,"mrr":1078.0,"ch":1177.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1177.0,"ev":[[11,"C",1177.0]],"dgch":false,"ch2":false},{"n":"Berri Inmobiliaria","cl":"B","ten":6,"mrr":0.0,"ch":989.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":989.0,"ev":[[11,"C",989.0]],"dgch":false,"ch2":false},{"n":"Blueservices","cl":"AAA","ten":45,"mrr":24516.98,"ch":0.0,"dg":18399.03,"fr":0.0,"lOct":0,"lNov":18399.03,"ev":[[11,"D",18399.03]],"dgch":false,"ch2":false,"cons":"C35","asesor":"Erick","cid":"135456"},{"n":"Bonilla Gonzalez y Asociados","cl":"A","ten":61,"mrr":1088.0,"ch":1088.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1088.0,"ev":[[11,"C",1088.0]],"dgch":false,"ch2":false},{"n":"Branding Lab","cl":"C","ten":4,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Bridgepoint Bienes Raices","cl":"C","ten":76,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"C21 PREMIUM LIFE","cl":"A","ten":0,"mrr":0.0,"ch":1344.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1344.0,"ev":[[11,"C",1344.0]],"dgch":false,"ch2":false},{"n":"CALCULALO","cl":"C","ten":86,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"CASA CASTILLO","cl":"A","ten":30,"mrr":1119.0,"ch":1119.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1119.0,"ev":[[11,"C",1119.0]],"dgch":false,"ch2":false},{"n":"CASTDIM","cl":"AAA","ten":2,"mrr":0.0,"ch":0.0,"dg":4500.0,"fr":0.0,"lOct":0,"lNov":4500.0,"ev":[[11,"D",4500.0]],"dgch":false,"ch2":false},{"n":"CH Desarrollos","cl":"A","ten":73,"mrr":0.0,"ch":6342.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":6342.0,"ev":[[11,"C",6342.0]],"dgch":false,"ch2":false,"cons":"C34","asesor":"Erick","cid":"52196"},{"n":"CLÍNICA MONTZERRAT","cl":"C","ten":23,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"COESPRO","cl":"B","ten":58,"mrr":579.0,"ch":9880.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":9880.0,"ev":[[11,"C",9880.0]],"dgch":false,"ch2":false},{"n":"COLEGIO NACIONAL DE LICENCIADOS EN ADMINISTRACIÓN DE ENSENADA","cl":"C","ten":58,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"CORPORATIVO ASAD","cl":"C","ten":23,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"CYEEM","cl":"A","ten":76,"mrr":1069.0,"ch":1069.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1069.0,"ev":[[11,"C",1069.0]],"dgch":false,"ch2":false},{"n":"Casa Tres Toros","cl":"C","ten":6,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Casa del Sol Apartments","cl":"AAA","ten":0,"mrr":0.0,"ch":5160.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":5160.0,"ev":[[11,"C",5160.0]],"dgch":false,"ch2":false,"cons":"C67","asesor":"Fátima","cid":"167834"},{"n":"Celis & Acosta Abogados","cl":"B","ten":37,"mrr":687.0,"ch":687.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":687.0,"ev":[[11,"C",687.0]],"dgch":false,"ch2":false},{"n":"Climas Toluca","cl":"C","ten":122,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Colibri Turquesa","cl":"A","ten":0,"mrr":0.0,"ch":1029.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1029.0,"ev":[[11,"C",1029.0]],"dgch":false,"ch2":false},{"n":"Comercial Quimica Poblana","cl":"B","ten":1,"mrr":0.0,"ch":895.2,"dg":0.0,"fr":0.0,"lOct":0,"lNov":895.2,"ev":[[11,"C",895.2]],"dgch":false,"ch2":false},{"n":"Consejo Mexicano de Neurociencias","cl":"C","ten":90,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Contenedores Mas","cl":"AA","ten":53,"mrr":2812.0,"ch":2812.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":2812.0,"ev":[[11,"C",2812.0]],"dgch":false,"ch2":false,"cons":"Z39","asesor":"Erick","cid":"110588"},{"n":"Corporación Niva","cl":"B","ten":104,"mrr":678.0,"ch":678.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":678.0,"ev":[[11,"C",678.0]],"dgch":false,"ch2":false},{"n":"Corporativo Contable Fiscal MMF","cl":"C","ten":44,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Crealtor Vanguardia","cl":"A","ten":1,"mrr":0.0,"ch":0.0,"dg":9.91,"fr":0.0,"lOct":0,"lNov":9.91,"ev":[[11,"D",9.91]],"dgch":false,"ch2":false},{"n":"Cuenta Allianze","cl":"A","ten":34,"mrr":1659.0,"ch":1659.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1659.0,"ev":[[11,"C",1659.0]],"dgch":false,"ch2":false},{"n":"Cuidarte Pachhuca","cl":"C","ten":13,"mrr":195.0,"ch":419.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":419.0,"ev":[[11,"C",419.0]],"dgch":false,"ch2":false},{"n":"Custodias RJ","cl":"A","ten":8,"mrr":0.0,"ch":2920.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":2920.0,"ev":[[11,"C",2920.0]],"dgch":false,"ch2":false},{"n":"DARMA WHEELS","cl":"A","ten":23,"mrr":1546.0,"ch":1546.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1546.0,"ev":[[11,"C",1546.0]],"dgch":false,"ch2":false},{"n":"DESARROLLADORA ROAI","cl":"AA","ten":1,"mrr":0.0,"ch":3349.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":3349.0,"ev":[[11,"C",3349.0]],"dgch":false,"ch2":false},{"n":"DIGITALPROMO ARICULOS PROMOCIONALES","cl":"C","ten":66,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"DMA MEXICO BIENES RAICES","cl":"C","ten":53,"mrr":298.0,"ch":298.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":298.0,"ev":[[11,"C",298.0]],"dgch":false,"ch2":false},{"n":"DO ALL MEXICANA","cl":"AAA","ten":52,"mrr":10853.97,"ch":0.0,"dg":2391.97,"fr":0.0,"lOct":0,"lNov":2391.97,"ev":[[11,"D",2391.97]],"dgch":false,"ch2":false,"cons":"F21","asesor":"Fátima","cid":"120038"},{"n":"Datasafe","cl":"C","ten":3,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Delince","cl":"A","ten":26,"mrr":1260.0,"ch":0.0,"dg":25.3,"fr":0.0,"lOct":0,"lNov":25.3,"ev":[[11,"D",25.3]],"dgch":false,"ch2":false},{"n":"Dentology","cl":"C","ten":88,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Domik Inmobiliaria","cl":"C","ten":72,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"Electrónicos y Más","cl":"A","ten":97,"mrr":2189.0,"ch":2189.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":2189.0,"ev":[[11,"C",2189.0]],"dgch":false,"ch2":false},{"n":"Elevadores EV Internacional","cl":"A","ten":0,"mrr":0.0,"ch":1237.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1237.0,"ev":[[11,"C",1237.0]],"dgch":false,"ch2":false},{"n":"Espacio Mexico","cl":"C","ten":51,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"Etival","cl":"A","ten":66,"mrr":1400.0,"ch":1400.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1400.0,"ev":[[11,"C",1400.0]],"dgch":false,"ch2":false},{"n":"Everest Evaristo S.A.S de C.V.","cl":"C","ten":2,"mrr":0.0,"ch":0.0,"dg":220.0,"fr":0.0,"lOct":0,"lNov":220.0,"ev":[[11,"D",220.0]],"dgch":false,"ch2":false},{"n":"FONDO DINMARK","cl":"C","ten":9,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Ferjer soluciones","cl":"B","ten":6,"mrr":0.0,"ch":989.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":989.0,"ev":[[11,"C",989.0]],"dgch":false,"ch2":false},{"n":"Ferreteria Osito","cl":"A","ten":16,"mrr":2859.0,"ch":0.0,"dg":900.0,"fr":0.0,"lOct":0,"lNov":900.0,"ev":[[11,"D",900.0]],"dgch":false,"ch2":false},{"n":"Finsus Growth","cl":"AAA","ten":41,"mrr":62631.0,"ch":0.0,"dg":0.0,"fr":121500.0,"lOct":0.0,"lNov":0,"ev":[[6,"D",0.0]],"dgch":false,"ch2":false,"cons":"F1","asesor":"Fátima","cid":"139590"},{"n":"Fundación 4huellitas","cl":"C","ten":14,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":195.0,"ev":[[11,"C",195.0]],"dgch":false,"ch2":false},{"n":"GA Asistencia Vial","cl":"A","ten":2,"mrr":0.0,"ch":1749.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1749.0,"ev":[[11,"C",1749.0]],"dgch":false,"ch2":false},{"n":"GAM BETA","cl":"C","ten":0,"mrr":0.0,"ch":0.0,"dg":0.0,"fr":489.0,"lOct":0.0,"lNov":0,"ev":[[2,"C",0.0]],"dgch":false,"ch2":false},{"n":"GANA A.C.","cl":"C","ten":34,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"GCA Consultores","cl":"B","ten":23,"mrr":989.0,"ch":989.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":989.0,"ev":[[11,"C",989.0]],"dgch":false,"ch2":false},{"n":"GRUPO CGBS S A DE C V","cl":"C","ten":1,"mrr":0.0,"ch":379.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":379.0,"ev":[[11,"C",379.0]],"dgch":false,"ch2":false},{"n":"GRUPO CREQUIMSA","cl":"C","ten":63,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"GRUPO PRAXIO","cl":"C","ten":0,"mrr":0.0,"ch":0.0,"dg":0.0,"fr":195.0,"lOct":0.0,"lNov":0,"ev":[[3,"C",0.0]],"dgch":false,"ch2":false},{"n":"GTC - CARRANZA","cl":"AAA","ten":5,"mrr":0.0,"ch":0.0,"dg":0.0,"fr":17875.43,"lOct":0.0,"lNov":0,"ev":[[8,"C",0.0]],"dgch":false,"ch2":false},{"n":"GTC - LOMAS","cl":"AAA","ten":5,"mrr":0.0,"ch":0.0,"dg":0.0,"fr":10955.57,"lOct":0.0,"lNov":0,"ev":[[7,"D",0.0],[8,"C",0.0]],"dgch":false,"ch2":false},{"n":"GTC - Oleksei","cl":"AAA","ten":17,"mrr":189341.0,"ch":0.0,"dg":0.0,"fr":189440.0,"lOct":0.0,"lNov":0,"ev":[[2,"C",0.0]],"dgch":false,"ch2":false},{"n":"Gabriela Martinez","cl":"C","ten":52,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"Gallardo y Asociados","cl":"C","ten":68,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Gamer Soccer Association","cl":"C","ten":0,"mrr":0.0,"ch":209.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":209.0,"ev":[[11,"C",209.0]],"dgch":false,"ch2":false},{"n":"Geek Innovation","cl":"C","ten":28,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"GeoUAV Suministros","cl":"A","ten":2,"mrr":0.0,"ch":2599.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":2599.0,"ev":[[11,"C",2599.0]],"dgch":false,"ch2":false},{"n":"Global Digital","cl":"AAA","ten":20,"mrr":59820.14,"ch":0.0,"dg":0.0,"fr":60517.14,"lOct":0.0,"lNov":0,"ev":[[6,"C",0.0]],"dgch":false,"ch2":false,"cons":"F2","asesor":"Fátima","cid":"163915"},{"n":"Global IPE","cl":"C","ten":67,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"Global Trust Solutions EZQ","cl":"AAA","ten":6,"mrr":9974.0,"ch":0.0,"dg":0.0,"fr":9974.0,"lOct":0.0,"lNov":0,"ev":[[1,"D",0.0],[5,"C",0.0]],"dgch":false,"ch2":false,"cons":"F62","asesor":"Fátima","cid":"176345"},{"n":"Grupo GECH","cl":"B","ten":5,"mrr":0.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":979.0,"ev":[[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"Grupo Guía","cl":"A","ten":90,"mrr":1857.0,"ch":0.0,"dg":2400.0,"fr":0.0,"lOct":0,"lNov":2400.0,"ev":[[11,"D",2400.0]],"dgch":false,"ch2":false},{"n":"Grupo Hodaya - Club Náutico","cl":"A","ten":80,"mrr":1078.0,"ch":1078.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1078.0,"ev":[[11,"C",1078.0]],"dgch":false,"ch2":false},{"n":"Grupo Inmobiliario Imas","cl":"C","ten":96,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Grupo SPH","cl":"A","ten":14,"mrr":2773.0,"ch":0.0,"dg":2392.0,"fr":0.0,"lOct":0,"lNov":2392.0,"ev":[[11,"D",2392.0]],"dgch":false,"ch2":false},{"n":"Grupo Suma","cl":"AAA","ten":19,"mrr":7190.0,"ch":7190.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":7190.0,"ev":[[11,"C",7190.0]],"dgch":false,"ch2":false,"cons":"D28","asesor":"Dan","cid":"168741"},{"n":"Grupo Tavira","cl":"C","ten":75,"mrr":149.0,"ch":149.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":149.0,"ev":[[11,"C",149.0]],"dgch":false,"ch2":false},{"n":"Grupo Wallibeisher Mexico","cl":"C","ten":0,"mrr":0.0,"ch":209.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":209.0,"ev":[[11,"C",209.0]],"dgch":false,"ch2":false},{"n":"Gs Bebidas","cl":"C","ten":22,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"HH Real Estate","cl":"C","ten":6,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Haussmann Grupo Inmobiliario","cl":"B","ten":0,"mrr":0.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":979.0,"ev":[[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"Herrajes Imperio","cl":"A","ten":39,"mrr":2189.0,"ch":2189.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":2189.0,"ev":[[11,"C",2189.0]],"dgch":false,"ch2":false},{"n":"Hospital Santa Rosa","cl":"AAA","ten":61,"mrr":18345.0,"ch":18345.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":18345.0,"ev":[[11,"C",18345.0]],"dgch":false,"ch2":false,"cons":"C4","asesor":"Erick","cid":"81735"},{"n":"Hotel cumbres","cl":"A","ten":73,"mrr":0.0,"ch":2779.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":2779.0,"ev":[[11,"C",2779.0]],"dgch":false,"ch2":false},{"n":"Housebook Real Estate","cl":"B","ten":35,"mrr":832.0,"ch":733.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":733.0,"ev":[[11,"C",733.0]],"dgch":false,"ch2":false},{"n":"Human E","cl":"C","ten":52,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"IMPULSA ESTRATEGIAS PUBLICITARIAS","cl":"A","ten":51,"mrr":1288.0,"ch":1288.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1288.0,"ev":[[11,"C",1288.0]],"dgch":false,"ch2":false},{"n":"INMOBILIUM","cl":"C","ten":0,"mrr":0.0,"ch":99.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":99.0,"ev":[[11,"C",99.0]],"dgch":false,"ch2":false},{"n":"IT GAS B2B","cl":"C","ten":65,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"Ingeniera Mantenimiento y Desarrollo Informatico","cl":"C","ten":0,"mrr":0.0,"ch":209.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":209.0,"ev":[[11,"C",209.0]],"dgch":false,"ch2":false},{"n":"Innovación Gráfica","cl":"C","ten":72,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Inside Tech","cl":"C","ten":72,"mrr":0.0,"ch":285.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":285.0,"ev":[[11,"C",285.0]],"dgch":false,"ch2":false},{"n":"Internegociosglobales","cl":"C","ten":62,"mrr":268.0,"ch":367.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":367.0,"ev":[[11,"C",367.0]],"dgch":false,"ch2":false},{"n":"JAC San Luis Potosi","cl":"C","ten":0,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"José García Tomás","cl":"C","ten":0,"mrr":0.0,"ch":379.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":379.0,"ev":[[11,"C",379.0]],"dgch":false,"ch2":false},{"n":"JrIntercontrol","cl":"AA","ten":0,"mrr":0.0,"ch":3439.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":3439.0,"ev":[[11,"C",3439.0]],"dgch":false,"ch2":false},{"n":"KW Andares","cl":"A","ten":116,"mrr":2280.0,"ch":2280.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":2280.0,"ev":[[11,"C",2280.0]],"dgch":false,"ch2":false},{"n":"Kinnovations Mexico 800","cl":"B","ten":51,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Krezekapital","cl":"C","ten":1,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":195.0,"ev":[[11,"C",195.0]],"dgch":false,"ch2":false},{"n":"Kukamonga","cl":"A","ten":49,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":979.0,"ev":[[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"LEAH Inmobiliaria","cl":"B","ten":43,"mrr":418.5,"ch":418.5,"dg":0.0,"fr":0.0,"lOct":0,"lNov":418.5,"ev":[[11,"C",418.5]],"dgch":false,"ch2":false},{"n":"LEGALIS Abogados","cl":"C","ten":37,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"Leasing de Querétaro","cl":"B","ten":44,"mrr":898.0,"ch":0.0,"dg":297.0,"fr":0.0,"lOct":0,"lNov":297.0,"ev":[[11,"D",297.0]],"dgch":false,"ch2":false},{"n":"Lineacel","cl":"AAA","ten":5,"mrr":0.0,"ch":37222.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":37222.0,"ev":[[11,"C",37222.0]],"dgch":false,"ch2":false,"cons":"C","asesor":"Erick","cid":"180969"},{"n":"Lunah Eco-resorts CDMX","cl":"C","ten":44,"mrr":367.0,"ch":0.0,"dg":73.33,"fr":0.0,"lOct":0,"lNov":73.33,"ev":[[11,"D",73.33]],"dgch":false,"ch2":false},{"n":"M2 Ingeniería de costos","cl":"B","ten":16,"mrr":489.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":979.0,"ev":[[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"MEVI BIENES RAÍCES","cl":"C","ten":90,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"MRT","cl":"A","ten":85,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":979.0,"ev":[[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"Magnus Group Mx","cl":"C","ten":67,"mrr":294.0,"ch":294.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":294.0,"ev":[[11,"C",294.0]],"dgch":false,"ch2":false},{"n":"Manolo Fribur","cl":"A","ten":0,"mrr":0.0,"ch":1179.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1179.0,"ev":[[11,"C",1179.0]],"dgch":false,"ch2":false},{"n":"Maqsar","cl":"A","ten":3,"mrr":0.0,"ch":2029.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":2029.0,"ev":[[11,"C",2029.0]],"dgch":false,"ch2":false},{"n":"Maria del RocíoMacías Lopez","cl":"C","ten":4,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":195.0,"ev":[[11,"C",195.0]],"dgch":false,"ch2":false},{"n":"Marmoles del Bajio","cl":"C","ten":53,"mrr":268.0,"ch":268.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":268.0,"ev":[[11,"C",268.0]],"dgch":false,"ch2":false},{"n":"Mavare Legal","cl":"C","ten":0,"mrr":0.0,"ch":209.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":209.0,"ev":[[11,"C",209.0]],"dgch":false,"ch2":false},{"n":"Mecderma clínica láser","cl":"B","ten":4,"mrr":0.0,"ch":700.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":700.0,"ev":[[11,"C",700.0]],"dgch":false,"ch2":false},{"n":"Medica Casley","cl":"A","ten":64,"mrr":1740.0,"ch":1740.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1740.0,"ev":[[11,"C",1740.0]],"dgch":false,"ch2":false},{"n":"Medios Nacionales","cl":"B","ten":96,"mrr":817.0,"ch":1167.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1167.0,"ev":[[11,"C",1167.0]],"dgch":false,"ch2":false},{"n":"MerColima","cl":"B","ten":2,"mrr":0.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":979.0,"ev":[[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"Mexivan","cl":"B","ten":83,"mrr":854.0,"ch":854.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":854.0,"ev":[[11,"C",854.0]],"dgch":false,"ch2":false},{"n":"Mezcalería Santo Gusano","cl":"A","ten":20,"mrr":1218.0,"ch":1218.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1218.0,"ev":[[11,"C",1218.0]],"dgch":false,"ch2":false},{"n":"Mil Luces","cl":"AAA","ten":17,"mrr":5405.0,"ch":5405.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":5405.0,"ev":[[11,"C",5405.0]],"dgch":false,"ch2":false,"cons":"D49","asesor":"Dan","cid":"168204"},{"n":"Multi Aislamientos Termicos de Mexico","cl":"C","ten":69,"mrr":299.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":299.0,"ev":[[11,"C",299.0]],"dgch":false,"ch2":false},{"n":"Municipio de Teoloyucan","cl":"A","ten":21,"mrr":0.0,"ch":3290.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":3290.0,"ev":[[11,"C",3290.0]],"dgch":false,"ch2":false},{"n":"Mérida y Asociados. Despacho de Abogados","cl":"C","ten":13,"mrr":195.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":195.0,"ev":[[11,"C",195.0]],"dgch":false,"ch2":false},{"n":"NORVEX","cl":"B","ten":1,"mrr":0.0,"ch":519.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":519.0,"ev":[[11,"C",519.0]],"dgch":false,"ch2":false},{"n":"NUCLEO DIGITAL","cl":"A","ten":0,"mrr":0.0,"ch":1088.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1088.0,"ev":[[11,"C",1088.0]],"dgch":false,"ch2":false},{"n":"NXG TECHNOLOGIES","cl":"A","ten":19,"mrr":2756.0,"ch":0.0,"dg":689.0,"fr":0.0,"lOct":0,"lNov":689.0,"ev":[[11,"D",689.0]],"dgch":false,"ch2":false},{"n":"Nano Care America","cl":"A","ten":71,"mrr":1377.0,"ch":2357.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":2357.0,"ev":[[11,"C",2357.0]],"dgch":false,"ch2":false},{"n":"Nanopeutix","cl":"B","ten":67,"mrr":588.0,"ch":687.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":687.0,"ev":[[11,"C",687.0]],"dgch":false,"ch2":false},{"n":"Nanuk","cl":"B","ten":36,"mrr":989.0,"ch":989.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":989.0,"ev":[[11,"C",989.0]],"dgch":false,"ch2":false},{"n":"Ncubo Capital","cl":"AA","ten":43,"mrr":3169.0,"ch":3169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":3169.0,"ev":[[11,"C",3169.0]],"dgch":false,"ch2":false},{"n":"Neruc Sede Central","cl":"AAA","ten":66,"mrr":12772.0,"ch":0.0,"dg":0.0,"fr":24467.97,"lOct":0.0,"lNov":0,"ev":[[6,"O",0.0],[9,"D",0.0]],"dgch":false,"ch2":false,"cons":"C9","asesor":"Erick","cid":"73660"},{"n":"Nexus group","cl":"C","ten":0,"mrr":0.0,"ch":209.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":209.0,"ev":[[11,"C",209.0]],"dgch":false,"ch2":false},{"n":"Nibele Residencial","cl":"A","ten":22,"mrr":1771.0,"ch":1771.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1771.0,"ev":[[11,"C",1771.0]],"dgch":false,"ch2":false},{"n":"Nido Fertility S.A.P.I. de C.V.","cl":"A","ten":12,"mrr":1179.0,"ch":1179.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1179.0,"ev":[[11,"C",1179.0]],"dgch":false,"ch2":false},{"n":"Noktos","cl":"B","ten":72,"mrr":1740.0,"ch":0.0,"dg":1221.0,"fr":0.0,"lOct":0,"lNov":1221.0,"ev":[[11,"D",1221.0]],"dgch":false,"ch2":false},{"n":"Onilog","cl":"A","ten":57,"mrr":2779.0,"ch":0.0,"dg":3538.0,"fr":0.0,"lOct":0,"lNov":3538.0,"ev":[[11,"D",3538.0]],"dgch":false,"ch2":false},{"n":"PIZZERÍA NOLITA","cl":"B","ten":66,"mrr":489.0,"ch":0.0,"dg":75.0,"fr":0.0,"lOct":0,"lNov":75.0,"ev":[[11,"D",75.0]],"dgch":false,"ch2":false},{"n":"PROPASTOS SINTETICOS","cl":"C","ten":4,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"PSE","cl":"B","ten":50,"mrr":588.0,"ch":588.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":588.0,"ev":[[11,"C",588.0]],"dgch":false,"ch2":false},{"n":"Pamplona Recolector","cl":"A","ten":96,"mrr":3500.0,"ch":3500.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":3500.0,"ev":[[11,"C",3500.0]],"dgch":false,"ch2":false},{"n":"Perifoneo Creativo","cl":"A","ten":98,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":979.0,"ev":[[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"Pinal Magico","cl":"C","ten":48,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"Planeta Fiscal","cl":"A","ten":81,"mrr":1959.0,"ch":1959.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1959.0,"ev":[[11,"C",1959.0]],"dgch":false,"ch2":false},{"n":"Plastitabla","cl":"C","ten":1,"mrr":0.0,"ch":0.0,"dg":56.1,"fr":0.0,"lOct":0,"lNov":56.1,"ev":[[11,"D",56.1]],"dgch":false,"ch2":false},{"n":"Pr1meroTuSalud","cl":"A","ten":82,"mrr":1069.0,"ch":1069.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1069.0,"ev":[[11,"C",1069.0]],"dgch":false,"ch2":false},{"n":"Profet","cl":"A","ten":59,"mrr":1218.0,"ch":1218.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1218.0,"ev":[[11,"C",1218.0]],"dgch":false,"ch2":false},{"n":"Prosanté México","cl":"B","ten":78,"mrr":989.0,"ch":989.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":989.0,"ev":[[11,"C",989.0]],"dgch":false,"ch2":false},{"n":"Quartux","cl":"A","ten":0,"mrr":0.0,"ch":1945.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1945.0,"ev":[[11,"C",1945.0]],"dgch":false,"ch2":false},{"n":"Quiero Flores","cl":"A","ten":100,"mrr":1869.0,"ch":1869.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1869.0,"ev":[[11,"C",1869.0]],"dgch":false,"ch2":false},{"n":"RALTA INDUSTRIAL","cl":"C","ten":50,"mrr":299.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":299.0,"ev":[[11,"C",299.0]],"dgch":false,"ch2":false},{"n":"RANCH MART","cl":"A","ten":88,"mrr":4572.5,"ch":4770.5,"dg":0.0,"fr":0.0,"lOct":0,"lNov":4770.5,"ev":[[11,"C",4770.5]],"dgch":false,"ch2":false,"cons":"Z29","asesor":"Dan","cid":"23459"},{"n":"RE/MAX Delta","cl":"B","ten":40,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":979.0,"ev":[[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"REFLEXUM","cl":"A","ten":71,"mrr":675.0,"ch":0.0,"dg":396.0,"fr":0.0,"lOct":0,"lNov":396.0,"ev":[[11,"D",396.0]],"dgch":false,"ch2":false},{"n":"REMAX CITY","cl":"A","ten":5,"mrr":0.0,"ch":0.0,"dg":620.0,"fr":0.0,"lOct":0,"lNov":620.0,"ev":[[11,"D",620.0]],"dgch":false,"ch2":false},{"n":"Radcasa","cl":"B","ten":96,"mrr":849.0,"ch":849.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":849.0,"ev":[[11,"C",849.0]],"dgch":false,"ch2":false},{"n":"Real del Bosque","cl":"B","ten":0,"mrr":0.0,"ch":849.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":849.0,"ev":[[11,"C",849.0]],"dgch":false,"ch2":false},{"n":"Real del Cimatario","cl":"A","ten":90,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":979.0,"ev":[[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"Recaudia","cl":"C","ten":71,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"Refacciones y reparaciones del norte","cl":"B","ten":21,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":979.0,"ev":[[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"Remax Puerta de Hierro","cl":"A","ten":65,"mrr":1959.0,"ch":1959.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1959.0,"ev":[[11,"C",1959.0]],"dgch":false,"ch2":false},{"n":"Remax de la Rosa","cl":"AA","ten":87,"mrr":4094.0,"ch":0.0,"dg":109.27,"fr":0.0,"lOct":0,"lNov":109.27,"ev":[[11,"D",109.27]],"dgch":false,"ch2":false},{"n":"Remedial End","cl":"A","ten":15,"mrr":2379.0,"ch":2478.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":2478.0,"ev":[[11,"C",2478.0]],"dgch":false,"ch2":false},{"n":"Ritmo Show DF","cl":"C","ten":50,"mrr":299.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":299.0,"ev":[[11,"C",299.0]],"dgch":false,"ch2":false},{"n":"Roca Real Estate","cl":"C","ten":12,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Rodcal Group Bienes Raíces","cl":"B","ten":9,"mrr":0.0,"ch":733.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":733.0,"ev":[[11,"C",733.0]],"dgch":false,"ch2":false},{"n":"SD DIGITALES","cl":"C","ten":36,"mrr":199.0,"ch":199.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":199.0,"ev":[[11,"C",199.0]],"dgch":false,"ch2":false},{"n":"SEGUROTOTAL","cl":"C","ten":63,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"SERVICIOS TECNOLOGICOS CONTABLES FISCALES Y ADMINSITRATIVOS DE MEXICO","cl":"A","ten":58,"mrr":1884.0,"ch":1884.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1884.0,"ev":[[11,"C",1884.0]],"dgch":false,"ch2":false},{"n":"SICOMRED","cl":"C","ten":53,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"SIMESA","cl":"B","ten":0,"mrr":0.0,"ch":588.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":588.0,"ev":[[11,"C",588.0]],"dgch":false,"ch2":false},{"n":"SMUM México","cl":"C","ten":2,"mrr":0.0,"ch":209.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":209.0,"ev":[[11,"C",209.0]],"dgch":false,"ch2":false},{"n":"SOLIFOOD","cl":"C","ten":7,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"SOLUCIONES EN ENERGIA CORNELL","cl":"A","ten":57,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":979.0,"ev":[[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"SPRAVA","cl":"B","ten":36,"mrr":588.0,"ch":588.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":588.0,"ev":[[11,"C",588.0]],"dgch":false,"ch2":false},{"n":"Sadasi","cl":"A","ten":90,"mrr":1959.0,"ch":1959.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1959.0,"ev":[[11,"C",1959.0]],"dgch":false,"ch2":false},{"n":"Salón Tenampa","cl":"A","ten":36,"mrr":2398.0,"ch":2398.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":2398.0,"ev":[[11,"C",2398.0]],"dgch":false,"ch2":false},{"n":"Servicios Aduanales del Bajio","cl":"C","ten":3,"mrr":0.0,"ch":359.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":359.0,"ev":[[11,"C",359.0]],"dgch":false,"ch2":false},{"n":"Sharpen Studio","cl":"C","ten":41,"mrr":418.5,"ch":418.5,"dg":0.0,"fr":0.0,"lOct":0,"lNov":418.5,"ev":[[11,"C",418.5]],"dgch":false,"ch2":false},{"n":"Sienity Solutions","cl":"C","ten":44,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Sinergia Digital","cl":"C","ten":6,"mrr":0.0,"ch":195.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":195.0,"ev":[[11,"C",195.0]],"dgch":false,"ch2":false},{"n":"Soldatek","cl":"B","ten":30,"mrr":579.0,"ch":0.0,"dg":453.0,"fr":0.0,"lOct":0,"lNov":453.0,"ev":[[11,"D",453.0]],"dgch":false,"ch2":false},{"n":"Soluciones Marva","cl":"C","ten":49,"mrr":299.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":299.0,"ev":[[11,"C",299.0]],"dgch":false,"ch2":false},{"n":"SunBlinds","cl":"A","ten":72,"mrr":2408.0,"ch":2408.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":2408.0,"ev":[[11,"C",2408.0]],"dgch":false,"ch2":false},{"n":"TAQUERIA EL PARIENTE","cl":"A","ten":88,"mrr":3500.0,"ch":3500.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":3500.0,"ev":[[11,"C",3500.0]],"dgch":false,"ch2":false,"cons":"C49","asesor":"Erick","cid":"23381"},{"n":"TC Apps","cl":"C","ten":50,"mrr":169.0,"ch":169.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":169.0,"ev":[[11,"C",169.0]],"dgch":false,"ch2":false},{"n":"TELEFONIA MOVIL MEXICO","cl":"B","ten":12,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":979.0,"ev":[[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"TRACK SPEQ","cl":"A","ten":31,"mrr":1980.0,"ch":1980.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1980.0,"ev":[[11,"C",1980.0]],"dgch":false,"ch2":false},{"n":"TSV México","cl":"C","ten":104,"mrr":299.0,"ch":0.0,"dg":16.5,"fr":0.0,"lOct":0,"lNov":16.5,"ev":[[11,"D",16.5]],"dgch":false,"ch2":false},{"n":"Tec Gurus","cl":"A","ten":59,"mrr":2398.0,"ch":0.0,"dg":719.0,"fr":0.0,"lOct":0,"lNov":719.0,"ev":[[11,"D",719.0]],"dgch":false,"ch2":false},{"n":"Tecnoiglesia","cl":"B","ten":74,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":979.0,"ev":[[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"Tendencia IM","cl":"C","ten":51,"mrr":299.0,"ch":299.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":299.0,"ev":[[11,"C",299.0]],"dgch":false,"ch2":false},{"n":"The Golf Member","cl":"C","ten":24,"mrr":268.0,"ch":268.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":268.0,"ev":[[11,"C",268.0]],"dgch":false,"ch2":false},{"n":"The Yacht Experiences","cl":"A","ten":90,"mrr":1577.0,"ch":0.0,"dg":86.66,"fr":0.0,"lOct":0,"lNov":86.66,"ev":[[11,"D",86.66]],"dgch":false,"ch2":false},{"n":"Track One","cl":"C","ten":49,"mrr":358.0,"ch":384.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":384.0,"ev":[[11,"C",384.0]],"dgch":false,"ch2":false},{"n":"Transmisor","cl":"C","ten":50,"mrr":268.0,"ch":268.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":268.0,"ev":[[11,"C",268.0]],"dgch":false,"ch2":false},{"n":"Trustworthy Business Services","cl":"AAA","ten":1,"mrr":6735.0,"ch":0.0,"dg":0.0,"fr":7234.0,"lOct":0.0,"lNov":0,"ev":[[2,"C",0.0]],"dgch":false,"ch2":false,"cons":"F64","asesor":"Fátima","cid":"177360"},{"n":"UNITEL","cl":"C","ten":79,"mrr":149.0,"ch":149.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":149.0,"ev":[[11,"C",149.0]],"dgch":false,"ch2":false},{"n":"Uno Suministros","cl":"AA","ten":72,"mrr":1758.0,"ch":1759.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1759.0,"ev":[[11,"C",1759.0]],"dgch":false,"ch2":false},{"n":"VEV Travels","cl":"A","ten":1,"mrr":0.0,"ch":1029.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1029.0,"ev":[[11,"C",1029.0]],"dgch":false,"ch2":false},{"n":"VRE México","cl":"B","ten":88,"mrr":979.0,"ch":979.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":979.0,"ev":[[11,"C",979.0]],"dgch":false,"ch2":false},{"n":"Vehículos Japoneses Zapata","cl":"AAA","ten":2,"mrr":0.0,"ch":0.0,"dg":0.0,"fr":445.0,"lOct":0.0,"lNov":0,"ev":[[10,"D",0.0]],"dgch":false,"ch2":false},{"n":"Vitamina online","cl":"C","ten":24,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Vonda","cl":"B","ten":22,"mrr":588.0,"ch":588.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":588.0,"ev":[[11,"C",588.0]],"dgch":false,"ch2":false},{"n":"Vulcano","cl":"C","ten":7,"mrr":0.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"WHOSIN","cl":"C","ten":49,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"Walther Trowal México","cl":"C","ten":35,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"We Build","cl":"A","ten":61,"mrr":1474.0,"ch":0.0,"dg":1474.0,"fr":0.0,"lOct":0,"lNov":1474.0,"ev":[[11,"D",1474.0]],"dgch":false,"ch2":false},{"n":"WiFiTech","cl":"A","ten":79,"mrr":2871.0,"ch":0.0,"dg":480.0,"fr":0.0,"lOct":0,"lNov":480.0,"ev":[[11,"D",480.0]],"dgch":false,"ch2":false},{"n":"World Trade Center","cl":"A","ten":51,"mrr":1300.0,"ch":1300.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1300.0,"ev":[[11,"C",1300.0]],"dgch":false,"ch2":false},{"n":"World Wide Admin Solutions","cl":"A","ten":1,"mrr":0.0,"ch":0.0,"dg":0.0,"fr":2245.0,"lOct":0.0,"lNov":0,"ev":[[5,"C",0.0]],"dgch":false,"ch2":false},{"n":"YGane.mx","cl":"B","ten":21,"mrr":589.0,"ch":588.97,"dg":0.0,"fr":0.0,"lOct":0,"lNov":588.97,"ev":[[11,"C",588.97]],"dgch":false,"ch2":false},{"n":"ZD - Chapur","cl":"A","ten":2,"mrr":0.0,"ch":1767.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":1767.0,"ev":[[11,"C",1767.0]],"dgch":false,"ch2":false},{"n":"ZD - Midstorage","cl":"A","ten":25,"mrr":2751.0,"ch":0.0,"dg":198.0,"fr":0.0,"lOct":0,"lNov":198.0,"ev":[[11,"D",198.0]],"dgch":false,"ch2":false},{"n":"ZD-GR Master Brokers","cl":"A","ten":1,"mrr":0.0,"ch":0.0,"dg":29.7,"fr":0.0,"lOct":0,"lNov":29.7,"ev":[[11,"D",29.7]],"dgch":false,"ch2":false},{"n":"queplan","cl":"AA","ten":62,"mrr":4310.0,"ch":4310.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":4310.0,"ev":[[11,"C",4310.0]],"dgch":false,"ch2":false},{"n":"raul.vd","cl":"C","ten":67,"mrr":466.0,"ch":466.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":466.0,"ev":[[11,"C",466.0]],"dgch":false,"ch2":false},{"n":"woorx stuff","cl":"C","ten":52,"mrr":489.0,"ch":489.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":489.0,"ev":[[11,"C",489.0]],"dgch":false,"ch2":false},{"n":"ēndor","cl":"B","ten":67,"mrr":0.0,"ch":799.0,"dg":0.0,"fr":0.0,"lOct":0,"lNov":799.0,"ev":[[11,"C",799.0]],"dgch":false,"ch2":false}]
