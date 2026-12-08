import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import Jugadores from './Jugadores'
import { mockApi } from '../test-utils/mockApi'

const lista = [
  { id: 1, nombre: 'Carlos Pérez', equipo: 'Mónica FC', posicion: 'Delantero', dorsal: 9 },
  { id: 2, nombre: 'Luis Soto', equipo: 'Cracks FC', posicion: 'Portero', dorsal: 1 },
  { id: 3, nombre: 'Sin Equipo', posicion: 'Defensa', dorsal: 4 }, // cubre la rama equipo ?? ''
]

function montar(respuesta: { status?: number; body?: unknown }) {
  const api = mockApi({ 'GET /jugadores': respuesta })
  render(<MemoryRouter><Jugadores /></MemoryRouter>)
  return api
}

describe('Página Jugadores (Jugadores.spec.tsx)', () => {
  it('debe mostrar el estado de carga mientras consulta la API', () => {
    montar({ body: lista })
    expect(screen.getByRole('status').textContent).toContain('Cargando jugadores')
  })

  it('debe indicar cuando no hay jugadores registrados', async () => {
    montar({ body: [] })
    expect(await screen.findByText('No hay jugadores registrados en la liga.')).toBeTruthy()
  })

  it('debe mostrar todos los jugadores obtenidos desde GET /jugadores', async () => {
    const api = montar({ body: lista })
    expect(await screen.findByText('Carlos Pérez')).toBeTruthy()
    expect(screen.getByText('Luis Soto')).toBeTruthy()
    expect(screen.getByText('Sin Equipo')).toBeTruthy()
    expect(api.llamadas()).toEqual(['GET /jugadores'])
  })

  it('debe filtrar por nombre sin distinguir mayúsculas', async () => {
    montar({ body: lista })
    await screen.findByText('Carlos Pérez')
    fireEvent.change(screen.getByLabelText('Buscar por jugador o equipo'), { target: { value: '  CARLOS ' } })
    expect(screen.getByText('Carlos Pérez')).toBeTruthy()
    expect(screen.queryByText('Luis Soto')).toBeNull()
  })

  it('debe filtrar por equipo', async () => {
    montar({ body: lista })
    await screen.findByText('Luis Soto')
    fireEvent.change(screen.getByLabelText('Buscar por jugador o equipo'), { target: { value: 'cracks' } })
    expect(screen.getByText('Luis Soto')).toBeTruthy()
    expect(screen.queryByText('Carlos Pérez')).toBeNull()
  })

  it('debe mostrar un mensaje cuando el filtro no encuentra coincidencias', async () => {
    montar({ body: lista })
    await screen.findByText('Carlos Pérez')
    fireEvent.change(screen.getByLabelText('Buscar por jugador o equipo'), { target: { value: 'zzz' } })
    expect(screen.getByText('No se encontraron jugadores que coincidan con el filtro.')).toBeTruthy()
  })

  it('debe mostrar el error cuando la API falla', async () => {
    montar({ status: 500, body: { message: 'Servicio de liga no disponible.' } })
    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toBe('Servicio de liga no disponible.')
  })
})
