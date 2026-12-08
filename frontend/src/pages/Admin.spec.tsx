import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import Admin from './Admin'
import { AuthProvider } from '../context/AuthContext'
import { CarritoProvider } from '../context/CarritoContext'
import { mockApi, esperarQue, type ApiSimulada } from '../test-utils/mockApi'

const jugador = { id: 1, nombre: 'Carlos Valderrama', equipo: 'LIF FC', posicion: 'Mediocampista', dorsal: 10, goles: 5, ta: 1, tr: 0, pj: 8 }
const solicitud = {
  id: 7, tipo: 'cancha', estado: 'Pendiente', fecha: '2026-10-15T12:00:00Z', detalle: 'Detalle de prueba',
  solicitante: 'test@correo.com', nombreSolicitante: 'Usuario Test',
  datos: { sede: 'Complejo Peñalolén', equipo: 'Cracks FC', fecha: '2026-12-20', hora: '18:00', duracion: '1 hora' },
}

let api: ApiSimulada

function simularBackend() {
  api = mockApi({
    'GET /noticias': { body: [] },
    'GET /partidos': { body: [] },
    'GET /jugadores': { body: [jugador] },
    'GET /solicitudes': { body: [solicitud] },
    'GET /entradas': { body: [] },
    'PUT /jugadores/1': (init) => ({ body: { id: 1, ...JSON.parse(String(init?.body)) } }),
    'PATCH /solicitudes/7/estado': (init) => ({ body: { ...solicitud, ...JSON.parse(String(init?.body)) } }),
    'DELETE /solicitudes/7': { status: 204 },
  })
}

const renderAdmin = () =>
  render(
    <AuthProvider>
      <CarritoProvider>
        <MemoryRouter>
          <Admin />
        </MemoryRouter>
      </CarritoProvider>
    </AuthProvider>
  )

async function abrirPestana(nombre: RegExp) {
  fireEvent.click(screen.getByRole('tab', { name: nombre }))
}

describe('Página Admin (Admin.spec.tsx)', () => {
  beforeEach(() => {
    simularBackend()
    spyOn(window, 'alert').and.stub()
    spyOn(window, 'confirm').and.returnValue(true)
  })

  it('debe renderizar el panel, cargar las colecciones y navegar entre pestañas', async () => {
    renderAdmin()

    expect(screen.getByText(/Panel de Administración/i)).toBeTruthy()
    await esperarQue(() => api.llamadas().includes('GET /jugadores') && api.llamadas().includes('GET /solicitudes'), 'la carga de colecciones')

    await abrirPestana(/Partidos, Entradas y Noticias/i)
    expect(screen.getByText(/Agregar Noticia de Partido/i)).toBeTruthy()

    await abrirPestana(/Gestor de Jugadores/i)
    expect(screen.getByRole('tab', { name: /Gestor de Jugadores/i }).classList.contains('active')).toBeTrue()
    expect(await screen.findByText('Carlos Valderrama')).toBeTruthy()

    await abrirPestana(/Solicitudes/i)
    expect(screen.getByRole('tab', { name: /Solicitudes/i }).classList.contains('active')).toBeTrue()
  })

  it('debe aprobar una solicitud con PATCH /solicitudes/{id}/estado', async () => {
    renderAdmin()
    await abrirPestana(/Solicitudes/i)

    fireEvent.click(await screen.findByRole('button', { name: /Aprobar/i }))

    await esperarQue(() => api.llamadas().includes('PATCH /solicitudes/7/estado'), 'el PATCH de estado')
    expect(api.cuerpoDe('PATCH /solicitudes/7/estado')).toEqual({ estado: 'Aprobada' })
  })

  it('debe eliminar una solicitud tras confirmar', async () => {
    renderAdmin()
    await abrirPestana(/Solicitudes/i)

    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }))

    expect(window.confirm).toHaveBeenCalledWith('¿Eliminar solicitud?')
    await esperarQue(() => api.llamadas().includes('DELETE /solicitudes/7'), 'el DELETE de la solicitud')
  })

  it('debe abrir ModalStats, modificar estadísticas, guardarlas y mostrar alerta', async () => {
    renderAdmin()
    await abrirPestana(/Gestor de Jugadores/i)

    fireEvent.click(await screen.findByRole('button', { name: /Stats/i }))
    fireEvent.change(screen.getByLabelText('Goles'), { target: { value: '7' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await esperarQue(() => (window.alert as jasmine.Spy).calls.any(), 'la alerta de guardado')
    expect(window.alert).toHaveBeenCalledWith('Estadísticas guardadas con éxito')
    expect(api.cuerpoDe('PUT /jugadores/1')).toEqual(jasmine.objectContaining({ nombre: 'Carlos Valderrama', goles: 7 }))
    expect(screen.queryByRole('button', { name: 'Guardar' })).toBeNull()
  })

  it('debe abrir ModalStats y cerrarlo sin guardar', async () => {
    renderAdmin()
    await abrirPestana(/Gestor de Jugadores/i)

    fireEvent.click(await screen.findByRole('button', { name: /Stats/i }))
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('button', { name: 'Guardar' })).toBeNull()
    expect(api.llamadas().some((l) => l.startsWith('PUT'))).toBeFalse()
  })
})
