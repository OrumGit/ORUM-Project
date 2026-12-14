'use client'

import { useActionState, useState } from 'react'
import { Save, Tag } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input, Textarea } from '@/components/ui/input'
import { SelectMenu } from '@/components/ui/select-menu'
import { ResumenErrores, useValidacion } from '@/components/ui/validacion'
import {
  fecha,
  largo,
  noAntesDe,
  obligatorio,
  porcentaje,
  precio,
  type Regla,
} from '@/lib/validacion/reglas'
import { Stack } from '@/components/ui/layout'
import { cuentaPrecio } from '@/lib/comercios/monto-fijo'
import { MAX_RESTRICCIONES } from '@/lib/comercios/restricciones-promocion'
import { useCerrarCuando, useCerrarOverlay } from '@/components/shell/overlay-ruta'
import {
  crearPromocion,
  editarPromocion,
  type PromocionState,
} from '../../../promociones-actions'
import styles from '@/styles/formulario.module.css'
import { CampoMontoFijo } from './campo-monto-fijo'
import { EditorFranjas } from './editor-franjas'
import { protegerAccion } from '@/lib/shared/accion-segura'

type TipoOpcion = { id: number; codigo: string; nombre: string }

type PromocionInicial = {
  id: number
  titulo: string
  descripcion: string | null
  tipo_beneficio_id: number
  valor: number | null
  fecha_inicio: string | null
  fecha_fin: string | null
  dias_semana: number[] | null
  restricciones: string | null
  /** Las franjas horarias tal como llegan de la base (o nada, sin la migración). */
  franjas_horarias?: unknown
  /** El precio final que ve el socio (o nada, sin la migración). */
  precio_socio?: number | null
}

const estadoInicial: PromocionState = {}

/** Tipos donde el beneficio no se expresa con un número. */
const TIPOS_SIN_VALOR = new Set(['dos_por_uno', 'regalo'])

const ETIQUETAS: Record<string, string> = {
  titulo: 'Título',
  descripcion: 'Descripción',
  restricciones: 'Condiciones y restricciones',
  tipo_beneficio_id: 'Tipo de beneficio',
  valor: 'Cuánto se descuenta',
  precio_normal: 'Precio normal',
  precio_socio: 'Precio para el socio',
  fecha_inicio: 'Fecha de inicio',
  fecha_fin: 'Fecha de fin',
}

/** «El precio final» elegido en un monto fijo (`CampoMontoFijo`). */
const conPrecioFinal = (todos: Record<string, string>) => todos.mostrar_al_socio === 'precio'

const precioNormal: Regla = (v, todos) => {
  if (!conPrecioFinal(todos)) return null
  return v.trim() === '' ? 'Escribe el precio normal.' : precio()(v, todos)
}

const precioSocio: Regla = (v, todos) => {
  if (!conPrecioFinal(todos)) return null
  if (v.trim() === '') return 'Escribe cuánto paga el socio.'
  const mal = precio()(v, todos)
  if (mal) return mal
  return cuentaPrecio(todos.precio_normal ?? '', v).tipo === 'no_es_menor'
    ? 'Tiene que ser menor que el precio normal.'
    : null
}

/** Las reglas dependen del tipo elegido: el valor se pide como porcentaje, como monto o no se pide. */
function reglasPara(tipos: TipoOpcion[]) {
  const valor: Regla = (v, todos) => {
    const tipo = tipos.find((t) => String(t.id) === todos.tipo_beneficio_id)
    if (!tipo || TIPOS_SIN_VALOR.has(tipo.codigo)) return null
    // Con el precio final, el descuento sale de la resta: no hay campo.
    if (conPrecioFinal(todos)) return null
    if (v.trim() === '') {
      return tipo.codigo === 'porcentaje' ? 'Escribe el porcentaje de descuento.' : 'Escribe cuánto se descuenta.'
    }
    return tipo.codigo === 'porcentaje' ? porcentaje(v, todos) : precio()(v, todos)
  }
  return {
    titulo: [obligatorio('Escribe el título de la promoción.'), largo(4, 80, 'El título')],
    descripcion: [largo(5, 280, 'La descripción')],
    restricciones: [largo(5, MAX_RESTRICCIONES, 'Las condiciones y restricciones')],
    tipo_beneficio_id: [obligatorio('Elige el tipo de beneficio.')],
    valor: [valor],
    precio_normal: [precioNormal],
    precio_socio: [precioSocio],
    fecha_inicio: [fecha],
    fecha_fin: [fecha, noAntesDe('fecha_inicio', 'La promoción no puede terminar antes de empezar.')],
  }
}

export function PromocionForm({
  comercioId,
  tipos,
  promocion,
}: {
  comercioId: number
  tipos: TipoOpcion[]
  promocion?: PromocionInicial
}) {
  const editando = Boolean(promocion)
  const [state, formAction, pending] = useActionState(
    protegerAccion(editando ? editarPromocion : crearPromocion),
    estadoInicial,
  )
  const cerrar = useCerrarOverlay()
  useCerrarCuando(state.ok)

  const [tipoId, setTipoId] = useState(
    String(promocion?.tipo_beneficio_id ?? tipos[0]?.id ?? ''),
  )

  const tipoSeleccionado = tipos.find((t) => String(t.id) === tipoId)
  const esPorcentaje = tipoSeleccionado?.codigo === 'porcentaje'

  // El campo cambia de forma según el tipo: un 2x1 no tiene número que pedir,
  // y un porcentaje no se introduce igual que un monto en pesos.
  const requiereValor = tipoSeleccionado
    ? !TIPOS_SIN_VALOR.has(tipoSeleccionado.codigo)
    : true

  // Controlado porque el monto fijo hace la cuenta con él (`CampoMontoFijo`).
  const [valor, setValor] = useState(
    promocion?.valor == null ? '' : promocion.valor.toLocaleString('es-CO'),
  )

  const sinTipos = tipos.length === 0
  const v = useValidacion(reglasPara(tipos))

  return (
    <>
      <form action={formAction} className={styles.formulario} {...v.propsFormulario}>
        {state.error && <Alert tone="danger">{state.error}</Alert>}
        <ResumenErrores errores={v.errores} etiquetas={ETIQUETAS} ir={v.ir} />

        {sinTipos && (
          <Alert tone="warning" title="No hay tipos de beneficio">
            Siembra al menos un tipo de beneficio en la base de datos antes de crear
            promociones.
          </Alert>
        )}

        <input type="hidden" name="comercio_id" value={comercioId} />
        {promocion && <input type="hidden" name="id" value={promocion.id} />}

        <Stack gap={5}>
          <Field
            label="Título"
            help="Corto: va junto al beneficio, como «10% de descuento · Brunch». Di en qué, no cuánto: el valor ya se muestra."
            error={v.error('titulo')}
          >
            <Input
              name="titulo"
              defaultValue={promocion?.titulo}
              required
              autoFocus
              placeholder="Brunch"
            />
          </Field>

          <Field label="Descripción" optional error={v.error('descripcion')}>
            <Input name="descripcion" defaultValue={promocion?.descripcion ?? ''} />
          </Field>

          <Field
            label="Condiciones y restricciones"
            optional
            help="Cuándo o cómo NO aplica. Lo ven el socio en su ficha y el cajero al cobrar."
            error={v.error('restricciones')}
          >
            <Textarea
              name="restricciones"
              rows={3}
              maxLength={MAX_RESTRICCIONES}
              defaultValue={promocion?.restricciones ?? ''}
              placeholder="No acumulable con otras promociones. No aplica en domicilios."
            />
          </Field>

          <Field label="Tipo de beneficio" error={v.error('tipo_beneficio_id')}>
            <SelectMenu
              name="tipo_beneficio_id"
              etiqueta="Tipo de beneficio"
              value={tipoId}
              onChange={setTipoId}
              opciones={tipos.map((t) => ({ value: String(t.id), label: t.nombre }))}
            />
          </Field>

          {requiereValor && esPorcentaje && (
            <Field label="Porcentaje de descuento" help="Entre 1 y 100." error={v.error('valor')}>
              <Input
                name="valor"
                inputMode="decimal"
                numeric
                value={valor}
                onChange={(e) => setValor(e.target.value)}
              />
            </Field>
          )}

          {requiereValor && !esPorcentaje && (
            <CampoMontoFijo
              valor={valor}
              alCambiar={setValor}
              precioInicial={promocion?.precio_socio ?? null}
              descripcion={promocion?.descripcion}
              errores={{
                valor: v.error('valor'),
                normal: v.error('precio_normal'),
                precio: v.error('precio_socio'),
              }}
            />
          )}

          <div className={styles.pareja}>
            <Field label="Fecha de inicio" optional error={v.error('fecha_inicio')}>
              <Input
                name="fecha_inicio"
                type="date"
                defaultValue={promocion?.fecha_inicio ?? ''}
              />
            </Field>

            <Field label="Fecha de fin" optional error={v.error('fecha_fin')}>
              <Input
                name="fecha_fin"
                type="date"
                defaultValue={promocion?.fecha_fin ?? ''}
              />
            </Field>
          </div>

          {/* Todo el día (los días marcados) o solo en ciertas franjas, cada
              una con sus días. El cajero ve la promoción apagada, con el
              aviso, cuando no toca. */}
          <EditorFranjas
            diasIniciales={promocion?.dias_semana ?? null}
            franjasIniciales={promocion?.franjas_horarias ?? null}
          />
        </Stack>

        <div className={styles.acciones}>
          <Button
            type="submit"
            loading={pending}
            disabled={sinTipos}
            icon={editando ? <Save size={16} /> : <Tag size={16} />}
          >
            {editando ? 'Guardar cambios' : 'Crear promoción'}
          </Button>
          <Button type="button" variant="secondary" onClick={cerrar}>
            Cancelar
          </Button>
        </div>
      </form>
    </>
  )
}
