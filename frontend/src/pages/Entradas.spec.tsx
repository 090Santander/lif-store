import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import Entradas from './Entradas'
import { AuthProvider } from '../context/AuthContext'
import { CarritoProvider } from '../context/CarritoContext'
import { mockApi } from '../test-utils/mockApi'

const partido = (id: number, estado: string, extra: Record<string, unknown> = {}) => ({
  id, equipoLocal: 'Colo Colo', equipoVisitante: `Rival ${id}`, fecha: '2026-12-20', hora: '18:00',
  sede: 'Complejo Peñalolén', fase: 'Fecha 10', estado, precio: 8000, ...extra,
})

const renderEntradas = () =>
  render(
    <AuthProvider>
      <CarritoProvider>
        <MemoryRouter>
          <Entradas />
        </MemoryRouter>
      </CarritoProvider>
    </AuthProvider>
  )

describe('Página Entradas (Entradas.spec.tsx)', () => {
  beforeEach(() => {
    spyOn(window, 'alert').and.stub()
  })

  it('debe mostrar el estado de carga mientras consulta GET /partidos', () => {
    mockApi({ 'GET /partidos': { body: [] } })
    renderEntradas()

    expect(screen.getByRole('status').textContent).toContain('Cargando partidos')
  })

  it('debe renderizar el mensaje cuando no hay partidos disponibles', async () => {
    mockApi({ 'GET /partidos': { body: [] } })
    renderEntradas()

    expect(await screen.findByText(/No hay partidos disponibles para la compra de tickets/i)).toBeTruthy()
  })

  it('debe ofrecer solo los partidos en estado Programado', async () => {
    mockApi({ 'GET /partidos': { body: [partido(1, 'Programado'), partido(2, 'Finalizado')] } })
    renderEntradas()

    expect(await screen.findByText(/Rival 1/)).toBeTruthy()
    expect(screen.queryByText(/Rival 2/)).toBeNull()
  })

  it('debe agregar la entrada al carrito y guardarla en localStorage', async () => {
    mockApi({ 'GET /partidos': { body: [partido(1, 'programado')] } })
    renderEntradas()

    await screen.findByText(/Rival 1/)
    fireEvent.click(screen.getAllByRole('button').find((b) => /comprar|agregar/i.test(b.textContent ?? ''))!)

    expect(window.alert).toHaveBeenCalledWith('🎟️ Entrada agregada al carrito.\nColo Colo vs Rival 1')
    const carrito = JSON.parse(localStorage.getItem('carrito_lif') ?? '[]')
    expect(carrito.length).toBe(1)
    expect(carrito[0]).toEqual(jasmine.objectContaining({ partidoId: 1, precio: 8000, cantidad: 1, localidad: 'Fecha 10' }))
  })

  it('debe mostrar el error y permitir reintentar la carga', async () => {
    const api = mockApi({ 'GET /partidos': { status: 503, body: { message: 'Servicio de liga no disponible.' } } })
    renderEntradas()

    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toContain('Servicio de liga no disponible.')

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(api.llamadas().filter((l) => l === 'GET /partidos').length).toBe(2)
  })
})
