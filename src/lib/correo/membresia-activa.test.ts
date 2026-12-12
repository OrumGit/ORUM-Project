import { describe, expect, it } from 'vitest'
import { construirCorreoMembresiaActiva } from './membresia-activa'

const base = {
  nombre: 'María',
  numeroMembresia: '00011234',
  plan: 'Anual',
  fechaInicio: '2026-12-12',
  fechaFin: '2027-12-11',
  urlPortal: 'https://cluborum.com/miembros/perfil',
}

describe('construirCorreoMembresiaActiva', () => {
  it('alta: dice que la membresía está activa y trae el número de socio', () => {
    const c = construirCorreoMembresiaActiva({ ...base, esRenovacion: false })
    expect(c.asunto).toBe('Tu membresía ORUM está activa')
    expect(c.html).toContain('<h1')
    expect(c.html).toContain('Tu membresía ORUM está activa')
    expect(c.html).toContain('00011234')
    expect(c.html).toContain('Número de socio')
    expect(c.html).toContain('12 de diciembre de 2026')
    expect(c.html).toContain('11 de diciembre de 2027')
    expect(c.html).toContain('Ver mi carnet')
    expect(c.texto).toContain('Número de socio: 00011234')
    expect(c.texto).toContain('https://cluborum.com/miembros/perfil')
  })

  it('renovación: dice que quedó renovada, el número no cambia y el asunto da la fecha', () => {
    const c = construirCorreoMembresiaActiva({
      ...base,
      fechaInicio: '2027-12-12',
      fechaFin: '2028-12-11',
      esRenovacion: true,
    })
    expect(c.asunto).toBe('Tu membresía ORUM quedó renovada hasta el 11 de diciembre de 2028')
    expect(c.html).toContain('quedó renovada')
    expect(c.html).toContain('Tu número de socio no cambia.')
    expect(c.html).toContain('00011234')
  })

  it('escapa el nombre: no entra HTML del socio en el correo', () => {
    const c = construirCorreoMembresiaActiva({ ...base, nombre: '<img src=x onerror=alert(1)>', esRenovacion: false })
    expect(c.html).not.toContain('<img src=x')
    expect(c.html).toContain('&lt;img')
  })
})
