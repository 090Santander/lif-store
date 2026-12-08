import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router'
import RutaAdmin from './RutaAdmin'
import { AuthProvider } from '../context/AuthContext'
import { mockApi } from '../test-utils/mockApi'

/** Simula una sesión válida con el rol indicado (token guardado + GET /auth/me). */
function sesionConRol(rol: string) {
  localStorage.setItem('lif_access_token', 'jwt-valido')
  mockApi({ 'GET /auth/me': { body: { id: 1, nombre: 'Prueba', correo: 'prueba@lif.cl', rol } } })
}

const renderRutaAdmin = () =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route element={<RutaAdmin />}>
            <Route path="/admin" element={<div>Contenido Protegido</div>} />
          </Route>
          <Route path="/login" element={<div>Vista Login</div>} />
          <Route path="/" element={<div>Vista Inicio</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  )

describe('RutaAdmin', () => {
  it('muestra "Verificando permisos…" mientras valida el token', () => {
    sesionConRol('admin')
    renderRutaAdmin()

    expect(screen.getByRole('status').textContent).toContain('Verificando permisos')
  })

  it('permite el acceso si el usuario es administrador', async () => {
    sesionConRol('admin')
    renderRutaAdmin()

    expect(await screen.findByText('Contenido Protegido')).toBeTruthy()
  })

  it('redirige al inicio si el usuario no es administrador', async () => {
    sesionConRol('usuario')
    renderRutaAdmin()

    expect(await screen.findByText('Vista Inicio')).toBeTruthy()
    expect(screen.queryByText('Contenido Protegido')).toBeNull()
  })

  it('redirige a /login si no hay sesión iniciada', () => {
    mockApi({})
    renderRutaAdmin()

    expect(screen.getByText('Vista Login')).toBeTruthy()
    expect(screen.queryByText('Contenido Protegido')).toBeNull()
  })
})
