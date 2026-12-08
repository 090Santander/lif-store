import { construirMailto, CORREO_CONTACTO } from './contacto'

describe('Utilidad de Contacto (contacto.ts)', () => {
  const base = {
    nombre: 'Juan Pérez',
    correo: 'juan@correo.com',
    telefono: '+56 9 8765 4321',
    motivo: 'Soporte de Entradas',
    mensaje: 'Consulta sobre el fixture',
  }

  it('debe dirigir el correo a la casilla oficial con el motivo en el asunto', () => {
    const url = new URL(construirMailto(base))

    expect(url.protocol).toBe('mailto:')
    expect(url.pathname).toBe(CORREO_CONTACTO)
    expect(url.searchParams.get('subject')).toBe('[LIF] Soporte de Entradas')
  })

  it('debe incluir los datos del remitente y el mensaje en el cuerpo', () => {
    const cuerpo = new URL(construirMailto(base)).searchParams.get('body') ?? ''

    expect(cuerpo).toContain('Nombre: Juan Pérez')
    expect(cuerpo).toContain('Correo: juan@correo.com')
    expect(cuerpo).toContain('Teléfono: +56 9 8765 4321')
    expect(cuerpo.endsWith('Consulta sobre el fixture')).toBeTrue()
  })

  it('debe indicar "No indicado" cuando no hay teléfono', () => {
    const cuerpo = new URL(construirMailto({ ...base, telefono: '' })).searchParams.get('body') ?? ''

    expect(cuerpo).toContain('Teléfono: No indicado')
  })
})
