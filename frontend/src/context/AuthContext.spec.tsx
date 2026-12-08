import { useState } from 'react'
import { act, render, screen, fireEvent } from '@testing-library/react'
import { AuthProvider, useAuth } from './AuthContext'
import { mockApi, esperarQue } from '../test-utils/mockApi'

const TOKEN_KEY = 'lif_access_token'
const admin = { id: 1, nombre: 'Admin LIF', correo: 'admin@lifchile.cl', rol: 'admin' }
const hincha = { id: 2, nombre: 'Juan Pérez', correo: 'juan@lif.cl', rol: 'usuario' }

function Consumidor() {
  const { usuario, esAdmin, cargando, iniciarSesion, cerrarSesion } = useAuth()
  const [error, setError] = useState('')
  const entrar = (correo: string) => {
    iniciarSesion(correo, 'clave2026').catch((e: Error) => setError(e.message))
  }
  return (
    <div>
      <span data-testid="rol">{usuario ? String(usuario.rol) : 'sin-sesion'}</span>
      <span data-testid="admin">{esAdmin ? 'si' : 'no'}</span>
      <span data-testid="cargando">{cargando ? 'si' : 'no'}</span>
      <span data-testid="error">{error}</span>
      <button onClick={() => entrar(admin.correo)}>entrar-admin</button>
      <button onClick={() => entrar(hincha.correo)}>entrar-hincha</button>
      <button onClick={cerrarSesion}>salir</button>
    </div>
  )
}

const renderConProvider = () =>
  render(
    <AuthProvider>
      <Consumidor />
    </AuthProvider>
  )

const loginSegunCorreo = (init: RequestInit | undefined) => {
  const { correo } = JSON.parse(String(init?.body))
  const usuario = correo === admin.correo ? admin : hincha
  return { body: { token: `jwt-${usuario.rol}`, usuario } }
}

describe('AuthContext', () => {
  it('empieza sin sesión, sin permisos y sin consultar la API cuando no hay token', () => {
    const api = mockApi({})
    renderConProvider()

    expect(screen.getByTestId('rol').textContent).toBe('sin-sesion')
    expect(screen.getByTestId('admin').textContent).toBe('no')
    expect(screen.getByTestId('cargando').textContent).toBe('no')
    expect(api.llamadas()).toEqual([])
  })

  it('iniciarSesion con rol admin envía credenciales, guarda el JWT y habilita esAdmin', async () => {
    const api = mockApi({ 'POST /auth/login': loginSegunCorreo })
    renderConProvider()

    fireEvent.click(screen.getByText('entrar-admin'))

    await esperarQue(() => screen.getByTestId('rol').textContent === 'admin')
    expect(screen.getByTestId('admin').textContent).toBe('si')
    expect(localStorage.getItem(TOKEN_KEY)).toBe('jwt-admin')
    expect(api.cuerpoDe('POST /auth/login')).toEqual({ correo: admin.correo, clave: 'clave2026' })
  })

  it('iniciarSesion con otro rol no da permisos de administrador', async () => {
    mockApi({ 'POST /auth/login': loginSegunCorreo })
    renderConProvider()

    fireEvent.click(screen.getByText('entrar-hincha'))

    await esperarQue(() => screen.getByTestId('rol').textContent === 'usuario')
    expect(screen.getByTestId('admin').textContent).toBe('no')
  })

  it('propaga el error del backend cuando las credenciales son inválidas', async () => {
    mockApi({ 'POST /auth/login': { status: 401, body: { message: 'Credenciales inválidas.' } } })
    renderConProvider()

    fireEvent.click(screen.getByText('entrar-admin'))

    await esperarQue(() => screen.getByTestId('error').textContent === 'Credenciales inválidas.')
    expect(screen.getByTestId('rol').textContent).toBe('sin-sesion')
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
  })

  it('cerrarSesion elimina al usuario y el token', async () => {
    mockApi({ 'POST /auth/login': loginSegunCorreo })
    renderConProvider()
    fireEvent.click(screen.getByText('entrar-admin'))
    await esperarQue(() => screen.getByTestId('rol').textContent === 'admin')

    fireEvent.click(screen.getByText('salir'))

    expect(screen.getByTestId('rol').textContent).toBe('sin-sesion')
    expect(screen.getByTestId('admin').textContent).toBe('no')
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
  })

  it('recupera la sesión con /auth/me cuando existe un token guardado', async () => {
    localStorage.setItem(TOKEN_KEY, 'jwt-admin')
    const api = mockApi({ 'GET /auth/me': { body: admin } })

    renderConProvider()
    expect(screen.getByTestId('cargando').textContent).toBe('si')

    await esperarQue(() => screen.getByTestId('rol').textContent === 'admin')
    expect(screen.getByTestId('cargando').textContent).toBe('no')
    expect(api.llamadas()).toEqual(['GET /auth/me'])
  })

  it('descarta un token inválido o expirado', async () => {
    localStorage.setItem(TOKEN_KEY, 'jwt-vencido')
    mockApi({ 'GET /auth/me': { status: 401, body: { message: 'Token expirado.' } } })

    renderConProvider()

    await esperarQue(() => screen.getByTestId('cargando').textContent === 'no')
    expect(screen.getByTestId('rol').textContent).toBe('sin-sesion')
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
  })

  it('cierra la sesión al recibir el evento lif:unauthorized', async () => {
    localStorage.setItem(TOKEN_KEY, 'jwt-admin')
    mockApi({ 'GET /auth/me': { body: admin } })
    renderConProvider()
    await esperarQue(() => screen.getByTestId('rol').textContent === 'admin')

    act(() => {
      window.dispatchEvent(new Event('lif:unauthorized'))
    })

    expect(screen.getByTestId('rol').textContent).toBe('sin-sesion')
  })

  it('useAuth fuera de AuthProvider lanza un error claro', () => {
    spyOn(console, 'error') // React registra el error; lo silenciamos
    expect(() => render(<Consumidor />)).toThrowError(/AuthProvider/)
  })
})
