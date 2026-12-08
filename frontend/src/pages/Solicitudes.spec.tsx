import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import Solicitudes from './Solicitudes'
import { AuthProvider } from '../context/AuthContext'
import { mockApi, esperarQue } from '../test-utils/mockApi'

const usuario = { id: 1, nombre: 'Usuario Prueba', correo: 'usuario@prueba.com', rol: 'usuario' }

const renderSolicitudes = () =>
  render(
    <AuthProvider>
      <MemoryRouter>
        <Solicitudes />
      </MemoryRouter>
    </AuthProvider>
  )

function conSesion(extra: Parameters<typeof mockApi>[0] = {}) {
  localStorage.setItem('lif_access_token', 'jwt-valido')
  return mockApi({
    'GET /auth/me': { body: usuario },
    'GET /solicitudes/mias': { body: [] },
    ...extra,
  })
}

const valor = (container: HTMLElement, id: string, texto: string) =>
  fireEvent.change(container.querySelector(`#${id}`) as HTMLInputElement, { target: { value: texto } })

describe('Página Solicitudes (Solicitudes.spec.tsx)', () => {
  beforeEach(() => {
    spyOn(window, 'alert').and.stub()
  })

  it('debe renderizar la pantalla de bloqueo cuando no hay usuario autenticado', () => {
    mockApi({})
    renderSolicitudes()

    expect(screen.getByText(/Inicia sesión para enviar una solicitud/i)).toBeTruthy()
  })

  it('debe cargar las solicitudes del usuario autenticado', async () => {
    const api = conSesion()
    renderSolicitudes()

    expect(await screen.findByText(/¿Qué necesitas solicitar\?/i)).toBeTruthy()
    await esperarQue(() => api.llamadas().includes('GET /solicitudes/mias'))
  })

  it('no debe enviar la solicitud si faltan campos obligatorios', async () => {
    const api = conSesion()
    const { container } = renderSolicitudes()
    await screen.findByText(/¿Qué necesitas solicitar\?/i)

    fireEvent.submit(container.querySelector('form') as HTMLFormElement)

    expect(await screen.findByText('Equipo solicitante es obligatorio.')).toBeTruthy()
    expect(api.llamadas()).not.toContain('POST /solicitudes')
    expect(window.alert).not.toHaveBeenCalled()
  })

  it('debe enviar una reserva de cancha válida con POST /solicitudes', async () => {
    const api = conSesion({
      'POST /solicitudes': (init) => ({
        status: 201,
        body: { id: 10, ...JSON.parse(String(init?.body)), estado: 'Pendiente', fecha: '2026-12-08T12:00:00Z', solicitante: usuario.correo, nombreSolicitante: usuario.nombre },
      }),
    })
    const { container } = renderSolicitudes()
    await screen.findByText(/¿Qué necesitas solicitar\?/i)

    valor(container, 'sol-equipo', 'Cracks FC')
    valor(container, 'sol-fecha', '2099-12-31')
    valor(container, 'sol-hora', '18:00')
    fireEvent.submit(container.querySelector('form') as HTMLFormElement)

    await esperarQue(() => (window.alert as jasmine.Spy).calls.any())
    expect(window.alert).toHaveBeenCalledWith('✅ Solicitud enviada. Quedará pendiente de revisión.')
    const enviado = api.cuerpoDe('POST /solicitudes') as { tipo: string; datos: Record<string, string> }
    expect(enviado.tipo).toBe('cancha')
    expect(enviado.datos.equipo).toBe('Cracks FC')
    expect(enviado.datos.fecha).toBe('2099-12-31')
  })

  it('debe mostrar el error del backend si el envío falla', async () => {
    conSesion({ 'POST /solicitudes': { status: 400, body: { message: 'La sede no está disponible.' } } })
    const { container } = renderSolicitudes()
    await screen.findByText(/¿Qué necesitas solicitar\?/i)

    valor(container, 'sol-equipo', 'Cracks FC')
    valor(container, 'sol-fecha', '2099-12-31')
    valor(container, 'sol-hora', '18:00')
    fireEvent.submit(container.querySelector('form') as HTMLFormElement)

    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toBe('La sede no está disponible.')
    expect(window.alert).not.toHaveBeenCalled()
  })
})
