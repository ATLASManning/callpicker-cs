'use client'
import { useState, useEffect, useCallback } from 'react'
import {
  Calendar, Plus, X, Save, ChevronDown, Users, FileText,
  ArrowLeft, Trash2, RefreshCw, AlertTriangle, CheckCircle2,
  Database, Building2,
} from 'lucide-react'
import Link from 'next/link'
import CustomSelect from '@/components/CustomSelect'
import { hoyLocal } from '@/lib/fecha-local'
import { llevaCuenta, exigeCuenta, type TipoReunion } from '@/lib/reuniones-tipo'
import { TX_TENUE, tonoSobreOscuro } from '@/lib/contraste'
import { ASESORES_CON_CARTERA } from '@/lib/types'

/* Los rótulos de Acuerdos y Próximos Pasos van en color porque el color es lo
   que los distingue de un vistazo; se conserva el tono y se aclara hasta AA
   sobre la tarjeta. El cuerpo del texto NO lleva color: lo pinta la tinta de
   la tarjeta. La página es clara (#F5F8FB) y estas tarjetas son la isla
   oscura, que es justo por qué este bloque estaba escrito al revés. */
const AZUL_ACUERDOS = tonoSobreOscuro('#0057FF')
const VERDE_PASOS   = tonoSobreOscuro('#059669')

type Reunion = {
  id: string
  fecha: string
  tipo: TipoReunion
  titulo: string
  participantes: string
  resumen: string
  acuerdos: string
  proximos_pasos: string
  empresa?: string | null
  cuenta_id?: string | null
  cid?: string | null
  /** Lo que elige el combo: `cuenta:<uuid>` o `cid:<cid>`. Sólo del
   *  formulario — el servidor lo parte y guarda las columnas de arriba. */
  cuenta_valor?: string | null
  creado_en: string
}

/** Cuenta seleccionable: la cartera CS **y** el padrón de facturación. */
type OpcionCuenta = {
  valor: string; cuentaId: string | null; cid: string | null
  empresa: string; consecutivo: string | null; asesor: string | null; enCartera: boolean
}
type MetaCatalogo = {
  enCartera: number; soloFacturacion: number; total: number
  deduplicados: number; nombresEnConflicto: number; cortesLeidos: boolean
}

/* Los tonos son para la TARJETA OSCURA, que es donde se pintan estas
   pastillas. Iban con la paleta de página y tres de los cinco no se leían:
   Otro #202E3B daba 2.24:1, One To One #7C3AED 2.96:1 y Junta Semanal #0057FF
   3.04:1. Se aclaran los tres; «Con Cliente» y «Estrategia» ya cumplían y se
   quedan igual para no mover el código de color que el equipo ya reconoce.
   `TIPOS` es local de este archivo, así que el cambio no sale de aquí. */
const TIPOS: Record<TipoReunion, { label: string; color: string; bg: string }> = {
  junta_semanal: { label: 'Junta Semanal',  color: '#60A5FA', bg: 'rgba(0,87,255,0.08)' },
  one_on_one:    { label: 'One To One',     color: '#A78BFA', bg: 'rgba(124,58,237,0.08)' },
  cliente:       { label: 'Con Cliente',    color: '#059669', bg: 'rgba(5,150,105,0.08)' },
  estrategia:    { label: 'Estrategia',     color: '#D97706', bg: 'rgba(217,119,6,0.08)' },
  otro:          { label: 'Otro',           color: '#A8BACB', bg: 'rgba(71,85,105,0.08)' },
}

/* `llevaCuenta` y `exigeCuenta` viven en lib/reuniones-tipo.ts porque el
   servidor necesita la MISMA regla. Mientras estuvieron sólo aquí, la API tenía
   su propia copia (`tipo === 'cliente'`) y tiraba el vínculo de todo lo demás
   devolviendo 200. Ver el encabezado de ese archivo. */

const STORAGE_KEY = 'cp_reuniones'
/* En hora local, no UTC: después de las 18:00 en México toISOString()
   devolvía el día siguiente. Ver lib/fecha-local.ts. */
const hoy = () => hoyLocal()

const emptyForm = (): Omit<Reunion, 'id' | 'creado_en'> => ({
  fecha: hoy(), tipo: 'junta_semanal',
  titulo: '', participantes: '', resumen: '', acuerdos: '', proximos_pasos: '', empresa: '',
  cuenta_id: null, cid: null, cuenta_valor: null,
})

/* ══════════════════════════════════════════════════════════════════════
   BANNER: tabla no existe aún
══════════════════════════════════════════════════════════════════════ */
const SQL_CREAR_TABLA = `CREATE TABLE IF NOT EXISTS public.reuniones (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  fecha DATE NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'junta_semanal',
  titulo TEXT NOT NULL,
  participantes TEXT DEFAULT '',
  resumen TEXT DEFAULT '',
  acuerdos TEXT DEFAULT '',
  proximos_pasos TEXT DEFAULT '',
  empresa TEXT DEFAULT NULL,
  creado_en TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
-- Si la tabla ya existe, agregar la columna empresa:
ALTER TABLE public.reuniones ADD COLUMN IF NOT EXISTS empresa TEXT DEFAULT NULL;`

function SetupBanner() {
  const [copied, setCopied] = useState(false)
  function copy() {
    navigator.clipboard.writeText(SQL_CREAR_TABLA)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className="mx-6 mb-5 rounded-2xl border-2 p-5"
      style={{ borderColor: '#FCD34D', background: 'rgba(253,230,138,0.12)' }}>
      <div className="flex items-start gap-3 mb-3">
        <AlertTriangle size={18} style={{ color: '#D97706', flexShrink: 0, marginTop: 1 }} />
        <div>
          <p className="font-bold text-sm" style={{ color: '#92400E' }}>
            Tabla de Reuniones no encontrada en Supabase
          </p>
          <p className="text-xs mt-1" style={{ color: '#78350F' }}>
            Ejecuta este SQL en Supabase Dashboard → SQL Editor para habilitar el almacenamiento compartido.
          </p>
        </div>
      </div>
      <div className="rounded-xl overflow-hidden border" style={{ borderColor: '#FCD34D' }}>
        <div className="flex items-center justify-between px-3 py-2"
          style={{ background: 'rgba(245,158,11,0.15)' }}>
          <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: '#92400E' }}>
            <Database size={11} className="inline mr-1" />SQL
          </span>
          <button onClick={copy}
            className="text-[11px] font-semibold px-3 py-1 rounded-lg transition-colors"
            style={{ background: copied ? '#059669' : '#D97706', color: '#fff' }}>
            {copied ? '✓ Copiado' : 'Copiar SQL'}
          </button>
        </div>
        <pre className="text-[11px] px-4 py-3 overflow-x-auto"
          style={{ background: 'rgba(255,255,255,0.7)', color: '#44403C', fontFamily: 'monospace' }}>
          {SQL_CREAR_TABLA}
        </pre>
      </div>
      <p className="text-[11px] mt-3" style={{ color: '#92400E' }}>
        Después de crear la tabla, recarga la página. Los datos migrados de este dispositivo se cargarán automáticamente.
      </p>
    </div>
  )
}

/* ══════════════════════════════════════════════════════════════════════
   PAGE
══════════════════════════════════════════════════════════════════════ */
export default function ReunionesPage() {
  const [reuniones,    setReuniones]    = useState<Reunion[]>([])
  const [loading,      setLoading]      = useState(true)
  const [saving,       setSaving]       = useState(false)
  const [showForm,     setShowForm]     = useState(false)
  const [form,         setForm]         = useState(emptyForm())
  const [expanded,     setExpanded]     = useState<string | null>(null)
  const [mesActivo,    setMesActivo]    = useState(() => hoy().slice(0, 7))
  const [tableExists,  setTableExists]  = useState<boolean | null>(null)
  const [migrated,     setMigrated]     = useState(false)
  const [cuentas,      setCuentas]      = useState<OpcionCuenta[]>([])
  const [catalogoMeta, setCatalogoMeta] = useState<MetaCatalogo | null>(null)
  const [catalogoAviso, setCatalogoAviso] = useState<string | null>(null)
  const [cuentasCargando, setCuentasCargando] = useState(false)
  const [cuentasError, setCuentasError] = useState(false)
  const [saveError,    setSaveError]    = useState<string | null>(null)
  const [migracionPendiente, setMigracionPendiente] = useState(0)

  /* ── Cargar desde Supabase ──────────────────────────────────────── */
  const loadFromServer = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/reuniones')
      const json = await res.json()
      setTableExists(json.tableExists ?? false)
      if (json.tableExists) {
        setReuniones((json.rows ?? []).sort((a: Reunion, b: Reunion) =>
          b.fecha.localeCompare(a.fecha)
        ))
      }
    } catch {
      setTableExists(false)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadFromServer() }, [loadFromServer])

  /* ── Catálogo de cuentas para el selector ─────────────────────────────
     Se cargan las vivas y las dormidas: una reunión puede ser justamente
     la de recuperación de una cuenta dormida.

     Y desde el 5 nov 2026, TAMBIÉN las que sólo están en facturación. Antes
     esto pedía `/api/cuentas` —las 224 de la cartera— y una reunión con un
     cliente fuera de ella no se podía registrar: el combo no lo ofrecía y la
     cuenta es obligatoria en cuatro de los cinco tipos. Son 2,556 clientes,
     y el catálogo pasa de 224 a 2,780.
     La unión la hace `lib/catalogo-cuentas.ts`. */
  useEffect(() => {
    let cancelado = false
    setCuentasCargando(true)
    setCuentasError(false)
    fetch('/api/catalogo-cuentas')
      .then(r => {
        if (!r.ok) throw new Error(String(r.status))
        return r.json()
      })
      .then((j: { opciones?: OpcionCuenta[]; meta?: MetaCatalogo; aviso?: string | null }) => {
        if (cancelado) return
        if (!Array.isArray(j.opciones)) throw new Error('respuesta inesperada')
        setCuentas(j.opciones)
        setCatalogoMeta(j.meta ?? null)
        setCatalogoAviso(j.aviso ?? null)
      })
      /* Antes esto se tragaba el fallo con un comentario que decía «el
         guardado lo bloquea». Ahora la cuenta es obligatoria en cuatro de los
         cinco tipos, así que un catálogo vacío deja la pantalla inservible —
         y sin este estado, sin decir por qué. */
      .catch(() => { if (!cancelado) setCuentasError(true) })
      .finally(() => { if (!cancelado) setCuentasCargando(false) })
    return () => { cancelado = true }
  }, [])

  /* ── Auto-migrar localStorage → Supabase (una sola vez) ────────── */
  useEffect(() => {
    if (tableExists !== true || migrated) return
    setMigrated(true)

    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    let local: Reunion[] = []
    try { local = JSON.parse(raw) } catch { return }
    if (!local.length) return

    /* NO SE BORRA EL RESPALDO LOCAL SI EL SERVIDOR NO LO ACEPTÓ.
     *
     * Antes esto hacía `Promise.all(...).then(() => removeItem())`. Como
     * `fetch` NO rechaza ante un 400, la promesa se cumplía igual y el
     * localStorage se vaciaba aunque el servidor hubiera rechazado cada POST:
     * pérdida permanente y en silencio.
     *
     * Hasta hoy casi no mordía, porque la API sólo rechazaba las de tipo
     * cliente. Al volver obligatoria la cuenta, este cuerpo —que nunca manda
     * `cuenta_id`— pasó a recibir 400 en los cuatro tipos que no son One To
     * One, o sea en prácticamente todo el histórico local.
     *
     * Ahora se revisa `res.ok` una por una y sólo se borra lo que el servidor
     * confirmó. Lo rechazado se queda en el respaldo y se avisa en pantalla,
     * porque una migración a medias que nadie ve es indistinguible de una
     * completa. */
    Promise.all(
      local.map(r =>
        fetch('/api/reuniones', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fecha: r.fecha, tipo: r.tipo, titulo: r.titulo,
            participantes: r.participantes, resumen: r.resumen,
            acuerdos: r.acuerdos, proximos_pasos: r.proximos_pasos,
            // El respaldo local nació antes de que existiera el vínculo, así
            // que casi nunca lo trae; se manda si está para no perderlo.
            cuenta_id: r.cuenta_id ?? null, cid: r.cid ?? null, empresa: r.empresa ?? null,
          }),
        }).then(res => ({ r, ok: res.ok })).catch(() => ({ r, ok: false }))
      )
    ).then(res => {
      const rechazadas = res.filter(x => !x.ok).map(x => x.r)
      if (rechazadas.length) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(rechazadas))
        setMigracionPendiente(rechazadas.length)
      } else {
        localStorage.removeItem(STORAGE_KEY)
      }
      loadFromServer()
    })
  }, [tableExists, migrated, loadFromServer])

  /* ── Guardar nueva reunión ──────────────────────────────────────── */
  async function guardar() {
    /* Estas dos guardas salían con un `return` mudo: el botón Guardar no hacía
       nada y no aparecía ningún mensaje. Con la cuenta obligatoria en cuatro
       de los cinco tipos, eso pasó de rareza a botón roto. */
    if (!form.titulo.trim()) {
      setSaveError('Falta el título de la reunión.')
      return
    }
    // Se exige la CUENTA, no un nombre escrito: un texto libre no vincula nada.
    if (exigeCuenta(form.tipo) && !form.cuenta_valor) {
      setSaveError(`Falta la cuenta. Es obligatoria en ${TIPOS[form.tipo].label}; `
        + 'sólo las de One To One se guardan sin ella.')
      return
    }
    setSaving(true)
    setSaveError(null)
    try {
      const res = await fetch('/api/reuniones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      /* SESIÓN CADUCADA: NO LLEGA UN 401, LLEGA EL LOGIN CON HTTP 200.
         El `res.status === 401 || res.status === 302` de abajo no mordía nunca,
         porque el middleware de este proyecto sirve la pantalla de acceso con
         200 y `text/html`; lo que reventaba era el `res.json()` de más abajo.
         Lo que distingue el caso es el content-type. [[lib/respuesta-json.ts]] */
      if (!(res.headers.get('content-type') ?? '').toLowerCase().includes('json')) {
        setSaveError('Tu sesión expiró. Recarga la página e ingresa de nuevo.')
        return
      }

      if (!res.ok) {
        let msg = `Error ${res.status}`
        // `mensaje` es la explicación redactada; `error` suele ser un código de
        // máquina («migracion_pendiente»). Antes se mostraba el código.
        try { const j = await res.json(); msg = j.mensaje ?? j.error ?? msg } catch {}
        setSaveError(msg)
        return
      }

      const json = await res.json()
      if (json.row) {
        const nueva = json.row as Reunion
        setReuniones(prev => [nueva, ...prev].sort((a, b) => b.fecha.localeCompare(a.fecha)))
        setExpanded(nueva.id)
        setMesActivo(nueva.fecha.slice(0, 7))
        setShowForm(false)
        setForm(emptyForm())
      } else {
        setSaveError('El servidor no confirmó el guardado. Recarga la página.')
      }
    } catch {
      setSaveError('Error de conexión. Verifica tu red y que la sesión esté activa.')
    } finally {
      setSaving(false)
    }
  }

  /* ── Eliminar reunión ────────────────────────────────────────────── */
  async function eliminar(id: string) {
    // Se revisa `res.ok`: antes se quitaba de la lista pasara lo que pasara,
    // así que un DELETE fallido se veía como borrado y reaparecía al recargar.
    let ok = false
    try {
      const res = await fetch(`/api/reuniones/${id}`, { method: 'DELETE' })
      ok = res.ok
    } catch { ok = false }
    if (!ok) {
      setSaveError('No se pudo eliminar la reunión. Sigue guardada; recarga e inténtalo de nuevo.')
      return
    }
    setReuniones(prev => prev.filter(r => r.id !== id))
    if (expanded === id) setExpanded(null)
  }

  /* ── Meses disponibles ──────────────────────────────────────────── */
  const meses = Array.from(new Set(reuniones.map(r => r.fecha.slice(0, 7)))).sort((a, b) => b.localeCompare(a))
  /* `mesActivo` arranca en el mes de HOY. El día 1, antes de capturar nada,
     ese mes no existe en `meses` y la pantalla salía vacía sin decir por qué
     —el estado vacío sólo se pinta si no hay NINGUNA reunión—. Si el mes
     elegido no tiene filas, se cae al más reciente que sí las tenga. */
  const mesVisible = meses.includes(mesActivo) ? mesActivo : (meses[0] ?? mesActivo)
  const reunionesMes = reuniones.filter(r => r.fecha.startsWith(mesVisible))

  function formatFecha(f: string) {
    return new Date(f + 'T12:00:00').toLocaleDateString('es-MX', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    })
  }
  function formatMes(m: string) {
    const [y, mo] = m.split('-')
    return new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString('es-MX', {
      month: 'long', year: 'numeric',
    })
  }

  /* ── Render ─────────────────────────────────────────────────────── */
  return (
    <div className="min-h-screen">
      <div className="px-6 pt-5 pb-0">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs mb-4"
          style={{ color: '#3D4B5C' }}>
          <ArrowLeft size={13} /> Volver al Dashboard
        </Link>
        <div className="flex items-center justify-between pb-4">
          <div>
            <div className="flex items-center gap-2">
              {/* Marino, no blanco: este encabezado va sobre el fondo claro de
                  la página —el enlace «Volver al Dashboard» de arriba ya usa
                  #3D4B5C—, así que en blanco el título no se veía. */}
              <h1 className="text-2xl font-extrabold" style={{ color: '#082742', letterSpacing: '-0.02em' }}>
                Reuniones
              </h1>
              {tableExists === true && (
                <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
                  style={{ background: 'rgba(5,150,105,0.1)', color: '#059669' }}>
                  <Database size={9} /> Supabase
                </span>
              )}
            </div>
            <p className="text-sm mt-0.5" style={{ color: '#202E3B' }}>
              Resúmenes, acuerdos y próximos pasos de cada meeting
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={loadFromServer}
              className="cp-btn cp-btn-ghost"
              title="Recargar">
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
            {tableExists !== false && (
              <button onClick={() => { setShowForm(true); setForm(emptyForm()); setSaveError(null) }}
                className="cp-btn cp-btn-primary">
                <Plus size={15} /> Nueva Reunión
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Banner setup si tabla no existe */}
      {tableExists === false && <SetupBanner />}

      {/* Una migración a medias que nadie ve es indistinguible de una completa.
          Lo rechazado SIGUE en el respaldo local; esto dice que está ahí. */}
      {migracionPendiente > 0 && (
        <div className="rounded-lg p-3 mb-4"
          style={{ background: 'rgba(217,119,6,0.08)', border: '1px solid rgba(217,119,6,0.35)' }}>
          <p className="text-xs" style={{ color: '#92400E' }}>
            <strong>{migracionPendiente} reunión{migracionPendiente !== 1 ? 'es' : ''} del respaldo
            local no se pudo guardar</strong> porque le falta la cuenta, que ahora es obligatoria.
            No se perdió: sigue en este navegador. Captúrala de nuevo eligiendo su cuenta.
          </p>
        </div>
      )}

      {/* Sin catálogo no se puede guardar nada salvo One To One. Decirlo. */}
      {cuentasError && (
        <div className="rounded-lg p-3 mb-4"
          style={{ background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.35)' }}>
          <p className="text-xs" style={{ color: '#991B1B' }}>
            <strong>No se pudo cargar el catálogo de cuentas.</strong> Sin él sólo puedes guardar
            reuniones de One To One, porque en los demás tipos la cuenta es obligatoria.
            Recarga la página; si sigue igual, la sesión pudo haber expirado.
          </p>
        </div>
      )}

      {/* Estado cargando */}
      {loading && (
        <div className="flex items-center justify-center py-16">
          {/* Azul de marca: #A8BACB sobre la página clara era casi invisible,
              y esto es lo ÚNICO que se ve mientras carga. */}
          <RefreshCw size={20} className="animate-spin" style={{ color: '#10355D' }} />
        </div>
      )}

      {/* Modal formulario */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(15,23,42,0.5)', backdropFilter: 'blur(4px)' }}>
          <div className="w-full max-w-2xl rounded-2xl p-6 space-y-4"
            style={{ background: '#ffffff', border: '1px solid #A8BACB', boxShadow: '0 20px 60px rgba(0,87,255,0.15)' }}>

            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold" style={{ color: '#082742' }}>Nueva Reunión</h2>
              <button onClick={() => setShowForm(false)} className="cp-icon-btn">
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: '#202E3B' }}>Fecha</label>
                <input type="date" value={form.fecha}
                  onChange={e => setForm(p => ({ ...p, fecha: e.target.value }))}
                  className="cp-input w-full" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: '#202E3B' }}>Tipo</label>
                {/* Al cambiar a un tipo que NO lleva cuenta se limpia la que
                    hubiera. Sin esto, elegir la cuenta en una Junta Semanal y
                    luego cambiar a One To One guardaba un One To One vinculado a
                    un cliente: el campo deja de verse, pero el valor sigue ahí y
                    se escribe igual. */}
                <CustomSelect value={form.tipo}
                  onChange={v => setForm(p => {
                    const tipo = v as TipoReunion
                    return llevaCuenta(tipo)
                      ? { ...p, tipo }
                      : { ...p, tipo, cuenta_id: null, cid: null, empresa: '', cuenta_valor: null }
                  })}
                  className="cp-select w-full"
                  options={Object.entries(TIPOS).map(([k, v]) => ({ value: k, label: v.label }))} />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: '#202E3B' }}>Título / Tema</label>
              <input type="text" placeholder="ej. Revisión semanal KAM · Mayo"
                value={form.titulo}
                onChange={e => setForm(p => ({ ...p, titulo: e.target.value }))}
                className="cp-input w-full" />
            </div>

            {llevaCuenta(form.tipo) && (
              <div>
                {/* Obligatoria en todos los tipos que la muestran. Dirección,
                    1 oct 2026: «todos los rubros a excepción de One To One,
                    todas tienen cliente». El asterisco ya no es condicional
                    porque la condición de mostrar y la de exigir son la misma. */}
                <label className="text-xs font-medium mb-1 flex items-center gap-1" style={{ color: '#059669' }}>
                  <Building2 size={12} /> Cuenta
                  <span style={{ color: '#ef4444' }}>*</span>
                </label>
                {/* Selector real contra el catálogo de cuentas. Antes esto era
                    texto libre y no vinculaba nada: "Neruc", "Grupo NERUC" y
                    "Neruc Sede Central" son la misma cuenta y no cruzaban. */}
                <CustomSelect
                  value={form.cuenta_valor ?? ''}
                  searchable
                  placeholder={cuentasCargando ? 'Cargando cuentas…' : 'Busca y selecciona la cuenta…'}
                  wrapperClassName="w-full"
                  className="cp-select w-full"
                  style={{ borderColor: form.cuenta_valor ? undefined : '#fca5a5' }}
                  onChange={v => {
                    const c = cuentas.find(x => x.valor === v)
                    setForm(p => ({
                      ...p,
                      cuenta_valor: v || null,
                      /* `cuenta_id` sólo existe para las de cartera. En las de
                         facturación va null a propósito: el amarre es el CID,
                         y poner ahí cualquier cosa rompería la llave foránea. */
                      cuenta_id: c?.cuentaId ?? null,
                      cid: c?.cid ?? null,
                      empresa: c?.empresa ?? '',
                    }))
                  }}
                  options={[
                    { value: '', label: '— Selecciona una cuenta —' },
                    ...cuentas.map(c => ({
                      value: c.valor,
                      label: c.enCartera
                        ? `${c.consecutivo ?? 's/c'} · ${c.empresa}${c.asesor ? ` · ${c.asesor}` : ''}`
                        : `${c.empresa} · CID ${c.cid} · facturación (fuera de cartera CS)`,
                    })),
                  ]} />
                {/* El color va en un <span> que declara `background`, no en el
                    <p>: esta tarjeta es `.cp-card` y esa clase fuerza a BLANCO
                    el texto de sus descendientes, así que un color puesto en
                    el párrafo se pierde y queda blanco sobre blanco. Es el
                    escape que el repo ya usa.
                    [[atlas-dashboard-contrast-architecture]] */}
                {catalogoMeta && (
                  <p className="text-[10px] mt-1">
                    <span style={{ background: 'transparent', color: '#A8BACB' }}>
                      {catalogoMeta.enCartera.toLocaleString('es-MX')} de la cartera CS ·{' '}
                      {catalogoMeta.soloFacturacion.toLocaleString('es-MX')} sólo en facturación ·{' '}
                      {catalogoMeta.total.toLocaleString('es-MX')} en total
                    </span>
                  </p>
                )}
                {catalogoAviso && (
                  <p className="text-[10px] mt-1">
                    <span style={{ background: 'transparent', color: '#fbbf24' }}>{catalogoAviso}</span>
                  </p>
                )}
                {/* Se pregunta por `cuenta_valor`, NO por `cuenta_id`: una
                    cuenta de facturación se elige igual pero no tiene uuid, y
                    mirar el uuid diría «falta la cuenta» con una ya elegida —
                    el usuario buscaría un error que no existe. Lo que cambia
                    con ella es lo que se promete abajo: sin ficha no hay
                    Health Score que alimentar, y prometerlo sería mentir. */}
                <p className="text-[10px] mt-1"
                   style={{ color: form.cuenta_valor ? '#A8BACB' : '#ef4444' }}>
                  {!form.cuenta_valor
                    ? 'Obligatorio: sin cuenta vinculada la reunión no aparece en la ficha de nadie.'
                    : form.cuenta_id
                      ? `Vinculada a ${form.empresa}${form.cid ? ` · CID ${form.cid}` : ''}. ${
                          form.tipo === 'cliente'
                            ? 'Contará en el relacionamiento y en el Health Score de la cuenta.'
                            : 'Aparecerá en la ficha de la cuenta como reunión interna. No suma al relacionamiento, que mide haber hablado CON el cliente.'}`
                      : `Vinculada a ${form.empresa} · CID ${form.cid} — cliente de facturación, `
                        + 'fuera de la cartera CS. Queda amarrada por su CID, pero NO tiene ficha, '
                        + 'así que no alimenta relacionamiento ni Health Score.'}
                </p>
              </div>
            )}

            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: '#202E3B' }}>
                <Users size={12} className="inline mr-1" />Participantes
              </label>
              {/* El ejemplo del placeholder sale del padrón: decía «Fátima,
                  Dan, Claudia» casi dos meses después de que la cartera de
                  Claudia pasara a Erick, y un marcador de posición es texto
                  que el usuario LEE. [[erick-sustituye-a-claudia]] */}
              <input type="text" placeholder={`${ASESORES_CON_CARTERA.join(', ')}, ...`}
                value={form.participantes}
                onChange={e => setForm(p => ({ ...p, participantes: e.target.value }))}
                className="cp-input w-full" />
            </div>

            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: '#202E3B' }}>
                <FileText size={12} className="inline mr-1" />Resumen de la reunión
              </label>
              <textarea rows={3} placeholder="¿De qué se habló? Principales temas discutidos..."
                value={form.resumen}
                onChange={e => setForm(p => ({ ...p, resumen: e.target.value }))}
                className="cp-input w-full resize-none" />
            </div>

            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: '#202E3B' }}>Acuerdos / Decisiones</label>
              <textarea rows={2} placeholder="¿Qué se acordó? ¿Qué decisiones se tomaron?"
                value={form.acuerdos}
                onChange={e => setForm(p => ({ ...p, acuerdos: e.target.value }))}
                className="cp-input w-full resize-none" />
            </div>

            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: '#202E3B' }}>Próximos pasos</label>
              <textarea rows={2} placeholder="Tareas y responsables para la próxima semana..."
                value={form.proximos_pasos}
                onChange={e => setForm(p => ({ ...p, proximos_pasos: e.target.value }))}
                className="cp-input w-full resize-none" />
            </div>

            {saveError && (
              <div className="flex items-start gap-2 rounded-xl px-4 py-3"
                style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}>
                <AlertTriangle size={14} style={{ color: '#EF4444', flexShrink: 0, marginTop: 1 }} />
                <p className="text-xs" style={{ color: '#B91C1C' }}>{saveError}</p>
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button onClick={guardar} disabled={saving}
                className="cp-btn cp-btn-primary flex-1 justify-center">
                {saving
                  ? <><RefreshCw size={13} className="animate-spin" /> Guardando...</>
                  : <><Save size={14} /> Guardar Reunión</>
                }
              </button>
              <button onClick={() => { setShowForm(false); setSaveError(null) }} className="cp-btn cp-btn-ghost">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contenido */}
      {!loading && (
        <div className="px-6 pb-6">
          {/* Filtro por mes */}
          {meses.length > 1 && (
            <div className="flex gap-2 mb-5 flex-wrap">
              {meses.map(m => (
                <button key={m} onClick={() => setMesActivo(m)}
                  className="cp-btn text-xs"
                  style={mesVisible === m
                    ? { background: '#0057FF', color: '#fff', border: '1px solid #003db3', boxShadow: '0 2px 8px rgba(0,87,255,0.3)' }
                    : { background: '#fff', color: '#202E3B', border: '1px solid #A8BACB' }}>
                  {formatMes(m)}
                </button>
              ))}
            </div>
          )}

          {/* Estado vacío */}
          {tableExists !== false && reuniones.length === 0 && (
            <div className="cp-card text-center py-16">
              <Calendar size={40} className="mx-auto mb-3" style={{ color: '#A8BACB' }} />
              <p className="font-semibold mb-1" style={{ color: '#fff' }}>Sin reuniones registradas</p>
              <p className="text-sm mb-4" style={{ color: TX_TENUE }}>
                Documenta el resumen de cada meeting del equipo
              </p>
              <button onClick={() => { setShowForm(true); setForm(emptyForm()); setSaveError(null) }}
                className="cp-btn cp-btn-primary mx-auto">
                <Plus size={14} /> Registrar primera reunión
              </button>
            </div>
          )}

          {/* Lista */}
          {reunionesMes.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-3">
                <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#3D4B5C' }}>
                  {formatMes(mesVisible)} · {reunionesMes.length} reunión{reunionesMes.length !== 1 ? 'es' : ''}
                </p>
                {tableExists && (
                  <span className="flex items-center gap-1 text-[9px] font-semibold px-1.5 py-0.5 rounded-full"
                    style={{ background: 'rgba(5,150,105,0.1)', color: '#059669' }}>
                    <CheckCircle2 size={8} /> sincronizado
                  </span>
                )}
              </div>

              {reunionesMes.map(r => {
                const cfg = TIPOS[r.tipo] ?? TIPOS.otro
                const open = expanded === r.id
                return (
                  <div key={r.id} className="cp-card" style={{ padding: 0, overflow: 'hidden' }}>
                    <button onClick={() => setExpanded(open ? null : r.id)}
                      className="w-full flex items-center gap-3 text-left"
                      style={{ padding: '16px 20px' }}>
                      <div className="flex-shrink-0 w-12 text-center rounded-xl py-1.5"
                        style={{ background: cfg.bg, border: `1px solid ${cfg.color}30` }}>
                        <p className="text-[10px] font-semibold uppercase" style={{ color: cfg.color }}>
                          {new Date(r.fecha + 'T12:00:00').toLocaleDateString('es-MX', { month: 'short' })}
                        </p>
                        <p className="text-lg font-bold leading-tight" style={{ color: cfg.color }}>
                          {new Date(r.fecha + 'T12:00:00').getDate()}
                        </p>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                            style={{ background: cfg.bg, color: cfg.color }}>
                            {cfg.label}
                          </span>
                          {/* La cuenta se muestra en CUALQUIER tipo que la
                              lleve. La condición era `r.tipo === 'cliente'`,
                              así que ahora que la cuenta es obligatoria en
                              estrategia, junta semanal y otro, el vínculo
                              quedaba invisible justo donde se captura. En
                              verde sólo cuando fue con el cliente; en gris
                              cuando es interna, para no sugerir contacto. */}
                          {r.empresa && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1"
                              style={r.tipo === 'cliente'
                                ? { background: 'rgba(5,150,105,0.1)', color: '#059669', border: '1px solid rgba(5,150,105,0.2)' }
                                /* `#202E3B` sobre el marino de la tarjeta era
                                   el peor de los ocho archivos: 2.08:1. Solo
                                   cambia la LETRA; el fondo y el borde grises
                                   se quedan, porque son los que dicen
                                   «interna» frente al verde de «con el
                                   cliente». */
                                : { background: 'rgba(100,116,139,0.12)', color: '#CBD5E1', border: '1px solid rgba(100,116,139,0.25)' }}>
                              <Building2 size={9} />{r.empresa}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold truncate" style={{ color: '#fff' }}>{r.titulo}</p>
                        {r.participantes && (
                          <p className="text-xs truncate mt-0.5" style={{ color: TX_TENUE }}>
                            <Users size={10} className="inline mr-1" />{r.participantes}
                          </p>
                        )}
                      </div>

                      <ChevronDown size={16} style={{
                        color: '#A8BACB',
                        transform: open ? 'rotate(180deg)' : 'none',
                        transition: 'transform 0.2s',
                        flexShrink: 0,
                      }} />
                    </button>

                    {open && (
                      <div style={{ borderTop: '1px solid #F5F8FB', padding: '0 20px 20px' }}>
                        <p className="text-[11px] mt-3 mb-3" style={{ color: '#A8BACB' }}>
                          {formatFecha(r.fecha)}
                        </p>

                        {r.resumen && (
                          <div className="mb-3">
                            {/* Este desplegable estaba escrito para fondo CLARO
                                dentro de una `.cp-card` oscura: el rótulo medía
                                1.71:1 y el cuerpo 1.10:1. Se leían porque
                                `globals.css` repinta `<p>` de blanco. El cuerpo
                                se queda SIN color para que lo pinte la tinta de
                                la tarjeta, y el rótulo pasa al token tenue. */}
                            <p className="text-[11px] font-semibold uppercase tracking-wide mb-1" style={{ color: TX_TENUE }}>Resumen</p>
                            <p className="text-sm whitespace-pre-wrap">{r.resumen}</p>
                          </div>
                        )}

                        {r.acuerdos && (
                          <div className="mb-3 p-3 rounded-xl"
                            style={{ background: 'rgba(0,87,255,0.04)', border: '1px solid rgba(0,87,255,0.1)' }}>
                            <p className="text-[11px] font-semibold uppercase tracking-wide mb-1" style={{ color: AZUL_ACUERDOS }}>Acuerdos</p>
                            <p className="text-sm whitespace-pre-wrap">{r.acuerdos}</p>
                          </div>
                        )}

                        {r.proximos_pasos && (
                          <div className="mb-3 p-3 rounded-xl"
                            style={{ background: 'rgba(5,150,105,0.04)', border: '1px solid rgba(5,150,105,0.12)' }}>
                            <p className="text-[11px] font-semibold uppercase tracking-wide mb-1" style={{ color: VERDE_PASOS }}>Próximos Pasos</p>
                            <p className="text-sm whitespace-pre-wrap">{r.proximos_pasos}</p>
                          </div>
                        )}

                        <button onClick={() => eliminar(r.id)}
                          className="cp-btn cp-btn-ghost text-xs mt-1"
                          style={{ color: '#EF4444', borderColor: '#FECACA' }}>
                          <Trash2 size={12} /> Eliminar
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
