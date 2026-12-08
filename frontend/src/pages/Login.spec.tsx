import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router'
import Login from './Login'
import { AuthProvider } from '../context/AuthContext'
import { mockApi } from '../test-utils/mockApi'

const renderLogin = () =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/admin" element={<div>Vista Admin</div>} />
          <Route path="/perfil" element={<div>Vista Perfil</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  )

function enviarCredenciales(container: HTMLElement, correo: string, clave: string) {
  fireEvent.change(container.querySelector('#inputEmail') as HTMLInputElement, { target: { value: correo } })
  fireEvent.change(container.querySelector('#inputPassword') as HTMLInputElement, { target: { value: clave } })
  fireEvent.submit(container.querySelector('form') as HTMLFormElement)
}

describe('Página Login (Login.spec.tsx)', () => {
  it('debe declarar los campos como obligatorios y de tipo correo/contraseña', () => {
    mockApi({})
    const { container } = renderLogin()

    const correo = container.querySelector('#inputEmail') as HTMLInputElement
    const clave = container.querySelector('#inputPassword') as HTMLInputElement
    expect(correo.type).toBe('email')
    expect(correo.required).toBeTrue()
    expect(clave.type).toBe('password')
    expect(clave.required).toBeTrue()
    expect(screen.getByLabelText('Correo electrónico')).toBe(correo)
  })

  it('debe mostrar el mensaje del backend cuando las credenciales son inválidas', async () => {
    mockApi({ 'POST /auth/login': { status: 401, body: { message: 'Correo o contraseña incorrectos.' } } })
    const { container } = renderLogin()

    enviarCredenciales(container, 'a@lif.cl', 'malaclave')

    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toBe('Correo o contraseña incorrectos.')
    expect(screen.queryByText('Vista Perfil')).toBeNull()
  })

  it('debe avisar cuando no hay conexión con el backend', async () => {
    spyOn(window, 'fetch').and.rejectWith(new TypeError('Failed to fetch'))
    const { container } = renderLogin()

    enviarCredenciales(container, 'a@lif.cl', 'clave2026')

    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toContain('No se pudo conectar con el backend')
  })

  it('debe iniciar sesión como Administrador y redirigir al panel /admin', async () => {
    const api = mockApi({
      'POST /auth/login': { body: { token: 'jwt-admin', usuario: { id: 1, nombre: 'Admin', correo: 'admin@lifchile.cl', rol: 'admin' } } },
    })
    const { container } = renderLogin()

    enviarCredenciales(container, '  admin@lifchile.cl ', 'admin2026')

    expect(await screen.findByText('Vista Admin')).toBeTruthy()
    expect(api.cuerpoDe('POST /auth/login')).toEqual({ correo: 'admin@lifchile.cl', clave: 'admin2026' })
  })

  it('debe iniciar sesión como usuario estándar y redirigir a /perfil', async () => {
    mockApi({
      'POST /auth/login': { body: { token: 'jwt-user', usuario: { id: 2, nombre: 'Juan', correo: 'usuario@correo.com', rol: 'usuario' } } },
    })
    const { container } = renderLogin()

    enviarCredenciales(container, 'usuario@correo.com', 'clave2026')

    expect(await screen.findByText('Vista Perfil')).toBeTruthy()
    expect(localStorage.getItem('lif_access_token')).toBe('jwt-user')
  })
})
