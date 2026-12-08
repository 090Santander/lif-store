import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router'
import Perfil from './Perfil'
import { AuthProvider } from '../context/AuthContext'
import { mockApi } from '../test-utils/mockApi'

const mockUser = { id: 2, nombre: 'Juan Pérez', correo: 'juan@lif.cl', rol: 'usuario' }

function establecerSesion() {
  localStorage.setItem('lif_access_token', 'jwt-valido')
  mockApi({ 'GET /auth/me': { body: mockUser } })
}

const renderPerfil = () =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/perfil']}>
        <Routes>
          <Route path="/perfil" element={<Perfil />} />
          <Route path="/login" element={<div>Vista Login</div>} />
          <Route path="/" element={<div>Vista Inicio</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  )

describe('Página Perfil (Perfil.spec.tsx)', () => {
  beforeEach(() => {
    spyOn(window, 'alert').and.stub()
  })

  it('debe redirigir a /login cuando no hay usuario autenticado', async () => {
    mockApi({})
    renderPerfil()

    expect(await screen.findByText('Vista Login')).toBeTruthy()
  })

  it('debe mostrar "Cargando perfil…" mientras valida el token', () => {
    establecerSesion()
    renderPerfil()

    expect(screen.getByRole('status').textContent).toContain('Cargando perfil')
  })

  it('debe mostrar la información del perfil cuando el usuario está autenticado', async () => {
    establecerSesion()
    renderPerfil()

    const nombres = await screen.findAllByText('Juan Pérez')
    expect(nombres.length).toBeGreaterThan(0)
    expect(screen.getAllByText('juan@lif.cl').length).toBeGreaterThan(0)

    expect(screen.getByText('Perfil de Usuario')).toBeTruthy()
    expect(screen.getByText('Nombre Completo')).toBeTruthy()
    expect(screen.getByText('Correo Electrónico')).toBeTruthy()
    expect(screen.getByText('Estado de Cuenta')).toBeTruthy()
    expect(screen.getByText('Miembro desde')).toBeTruthy()
    expect(screen.getByText('Mis Datos')).toBeTruthy()
    expect(screen.getByText('Comprar Entradas')).toBeTruthy()
    expect(screen.getByText('Mis solicitudes')).toBeTruthy()
  })

  it('debe cerrar sesión correctamente al hacer clic en el botón', async () => {
    establecerSesion()
    renderPerfil()

    const botonCerrar = await screen.findByRole('button', { name: /cerrar sesión/i })
    fireEvent.click(botonCerrar)

    expect(window.alert).toHaveBeenCalledWith('Has cerrado sesión correctamente.')
    expect(await screen.findByText('Vista Inicio')).toBeTruthy()
    expect(localStorage.getItem('lif_access_token')).toBeNull()
  })
})
