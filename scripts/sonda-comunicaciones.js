/* LA SONDA DEL REGISTRO DE COMUNICACIONES — se pega en la consola del conector
 * ============================================================================
 *
 * Se ejecuta DENTRO de una pestaña ya navegada a
 *   https://n8n-gtc.connectors.callpicker.com/webhook/com-contexto?q=<CID>
 * con la sesión de Google de @callpicker.com ya iniciada.
 *
 * POR QUÉ NO SE PUEDE HACER CON `fetch`
 * -------------------------------------
 * Medido el 9 dic 2026: el contexto donde corre este script está *sandboxed*
 * sin `allow-same-origin`, así que tiene **origen opaco**. `document.cookie`
 * lanza SecurityError y `fetch(..., {credentials:'include'})` falla de plano;
 * con `'same-origin'` NO manda la cookie y el servidor devuelve la pantalla de
 * login con HTTP 200 y ~713 bytes.
 *
 * Eso significa que un barrido por `fetch` devuelve 227 pantallas de login
 * indistinguibles de 227 cuentas sin actividad. Hay que NAVEGAR cuenta por
 * cuenta. [[conector-comunicaciones]] [[feedback-cero-sin-medicion]]
 *
 * LO QUE DEVUELVE, Y LO QUE DELIBERADAMENTE NO
 * --------------------------------------------
 * Devuelve `r`, el rótulo CRUDO, sin interpretarlo. Importa porque el conector
 * tiene DOS formas de rotular y sólo una es un total:
 *
 *     «Comunicaciones (21)»                    → son 21. Es el total.
 *     «Comunicaciones (60, las más recientes)» → son AL MENOS 60. Es un TECHO.
 *
 * Un patrón un poco más flojo casa `60` en las dos, cuenta 60 ítems, **cuadra
 * perfectamente**, y registra un techo como si fuera una medición. Quien
 * decide cuál es cuál es el parser de Python, que ve el rótulo entero.
 *
 * NO devuelve el «Riesgo de cancelación %» del análisis IA. Es la etiqueta que
 * un modelo le puso a UNA llamada, no conocemos su fórmula, y ya hay
 * `health_score` y el motor de Alertas. Dos puntajes de riesgo calculados
 * distinto en la misma pantalla es como un tablero pierde autoridad.
 * [[feedback-metricas-derivadas-origen]]
 *
 * NO devuelve el contenido de las conversaciones: los `<details>` sólo traen
 * su propio `<summary>`, así que «7 intervenciones» es un conteo, no una
 * transcripción. Grabaciones y expedientes, enlace y nunca copia.
 */
(() => {
  const T = document.title, X = document.body.textContent;

  // ① ¿pantalla de login? NO MEDIBLE. Nunca un cero.
  if (/^Entrar$/i.test(T.trim()) || /Entra con tu cuenta de Google/i.test(X))
    return JSON.stringify({ e: 'login' });

  // ② El rótulo crudo. Sin él no hay ficha y no se adivina.
  const R = (X.match(/comunicaciones\s*\([^)]*\)/i) || [])[0] || null;
  if (!R)
    return JSON.stringify({
      e: /No encontr/i.test(X) ? 'sin-datos' : 'desconocido',
      t: T.slice(0, 60),
    });

  const MES = { ene:'01', feb:'02', mar:'03', abr:'04', may:'05', jun:'06',
                jul:'07', ago:'08', sep:'09', oct:'10', nov:'11', dic:'12' };
  const ISO = (s) => {
    const m = (s || '').match(/(\d{1,2})\s+([a-zA-Zé]{3})\.?\s+(\d{4})/);
    if (!m) return null;
    const mm = MES[m[2].toLowerCase().slice(0, 3)];
    return mm ? m[3] + '-' + mm + '-' + String(m[1]).padStart(2, '0') : null;
  };
  const ABIERTO = /^(Abierto|Pendiente|En espera|Escalado)$/i;
  const ESTADO  = /^(Abierto|Pendiente|En espera|Escalado|Cerrado)$/i;

  const I = [...document.querySelectorAll('div.it')].map((e) => {
    const h = ((e.querySelector('.h') || {}).textContent || '').trim();
    const c = [...e.querySelectorAll('span.ch')].map((z) => z.textContent.trim());
    const u = (((e.querySelector('h4') || {}).textContent) || '').trim();
    return {
      p: (h.split('·')[0] || '').trim(),
      f: ISO(h),
      s: c.find((z) => ESTADO.test(z)) || '',
      o: (u.match(/#(\d+)/) || [])[1] || '',
      u: u.replace(/^#\d+\s*·\s*/, '').slice(0, 62),
    };
  });

  const F = I.map((i) => i.f).filter(Boolean).sort();
  return JSON.stringify({
    e: 'ok',
    t: T.replace(/ · Contexto$/, ''),
    r: R,                      // CRUDO. El parser decide si es total o techo.
    n: I.length,               // para el cuadre contra lo declarado
    ul: F[F.length - 1] || null,
    pr: F[0] || null,
    mm: F.reduce((a, f) => { const k = f.slice(0, 7); a[k] = (a[k] || 0) + 1; return a; }, {}),
    tp: I.reduce((a, i) => { a[i.p] = (a[i.p] || 0) + 1; return a; }, {}),
    ab: I.filter((i) => ABIERTO.test(i.s)).map((i) => [i.o, i.s, i.f, i.u]),
  });
})()
