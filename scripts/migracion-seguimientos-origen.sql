-- ============================================================================
-- seguimientos.origen — QUIÉN registró el contacto
-- 9 dic 2026
-- ============================================================================
--
-- EL PROBLEMA QUE CIERRA
-- ----------------------
-- Hoy `seguimientos` no distingue quién escribió la fila. Se midió: la columna
-- `asesor` sólo trae cuatro nombres —Fátima 223, Claudia 166, Dan 147, Erick
-- 80— que son los cuatro de la mesa. Todo lo que hay dentro es KAM.
--
-- Eso vale mientras sólo escriba la mesa. En el momento en que se registre ahí
-- un contacto de Soporte, de Ventas o del conector, **se apagarían solas las
-- alertas de silencio** de esas cuentas: el reloj de «días sin contacto» cuenta
-- cualquier fila de canal real, así que un ticket de soporte contestado se
-- leería como «el asesor habló con el cliente». La cuenta desaparecería de la
-- lista de llamadas sin que nadie la llamara.
--
-- Es la misma clase de fallo que la puerta DATA de Dormidas: no falla nada, no
-- hay error, y el tablero afirma algo que no pasó.
--
-- LO QUE **NO** HACE ESTA COLUMNA
-- -------------------------------
-- No oculta nada. Un contacto de Soporte sigue siendo un contacto real con el
-- cliente, y el asesor TIENE que verlo antes de llamar —es justo lo que dice el
-- panel de comunicaciones de la ficha—. Lo que no hace es reiniciar el reloj de
-- la mesa. Son dos preguntas distintas:
--
--   · ¿Habló ALGUIEN de Callpicker con el cliente?  → sí, cuenta Soporte.
--   · ¿Habló LA MESA con el cliente?                → no, no cuenta.
--
-- POR QUÉ `DEFAULT 'kam'` Y NO NULL
-- ---------------------------------
-- Porque las 616 filas que existen SON de la mesa, y eso está medido arriba, no
-- supuesto. Un NULL obligaría a cada lector a decidir qué hacer con «no sé», y
-- la respuesta correcta para estas 616 se conoce. Un `DEFAULT` que miente es
-- peor que un NULL; éste no miente.
--
-- Y el código funciona IGUAL antes y después de correr esto: `esDeLaMesa()`
-- trata la ausencia de la columna como `kam`, que para los datos de hoy es la
-- verdad. Si esta migración no se corre nunca, no se rompe nada — simplemente
-- sigue sin poder registrarse un contacto que no sea de la mesa.
--
-- LOS SEIS VALORES
-- ----------------
--   kam          la mesa de Customer Success. El reloj de silencio SÓLO mira éste.
--   soporte      la mesa de ayuda (Zoho Desk).
--   ventas       el equipo comercial.
--   facturacion  cobranza y facturación.
--   provision    altas, portabilidades y provisión técnica.
--   conector     lo que trae el Registro de comunicaciones, no una persona.
--
-- `conector` existe por una razón concreta: el día que el barrido se escriba en
-- la tabla en vez de leerse de un JSON, esas filas NO pueden reiniciar el reloj
-- del asesor. Dejar el hueco ahora cuesta una palabra; descubrirlo después
-- cuesta un tablero que afirma que se llamó a cuentas que nadie llamó.
--
-- CÓMO SE CORRE
-- -------------
-- Supabase → SQL Editor → pegar y Run. Es idempotente: se puede correr dos
-- veces sin romper nada.
--
-- CÓMO SE COMPRUEBA QUE ENTRÓ
--   npm run mide:origen-seguimientos
-- ============================================================================

ALTER TABLE seguimientos
  ADD COLUMN IF NOT EXISTS origen TEXT NOT NULL DEFAULT 'kam';

-- El CHECK se reescribe entero a propósito. Postgres no sabe añadir un valor a
-- una restricción existente, así que la forma de cambiarla es tirarla y
-- rehacerla — y por eso la lista de abajo tiene que llevar SIEMPRE todos los
-- valores vivos, no sólo los nuevos. Omitir uno lo prohibiría de golpe y
-- rompería lo que ya funcionaba.
ALTER TABLE seguimientos
  DROP CONSTRAINT IF EXISTS seguimientos_origen_check;

ALTER TABLE seguimientos
  ADD CONSTRAINT seguimientos_origen_check
  CHECK (origen IN ('kam', 'soporte', 'ventas', 'facturacion', 'provision', 'conector'));

-- El reloj de silencio filtra por `origen = 'kam'` sobre toda la tabla en cada
-- pasada del detector, así que el índice es por la columna que filtra.
CREATE INDEX IF NOT EXISTS idx_seguimientos_origen
  ON seguimientos (origen);

-- En UN solo literal a propósito. Partirlo en tres renglones funciona en
-- Postgres sólo si entre ellos hay un salto de línea, y es la clase de detalle
-- que se rompe al copiar y pegar en un editor que reflow'ea.
COMMENT ON COLUMN seguimientos.origen IS 'Quien registro el contacto. SOLO kam reinicia el reloj de silencio del asesor; los demas son contactos reales con el cliente que el asesor debe leer antes de llamar, pero que no cuentan como gestion suya. Ver scripts/migracion-seguimientos-origen.sql.';
