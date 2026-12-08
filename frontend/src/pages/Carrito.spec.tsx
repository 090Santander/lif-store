import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import Carrito from './Carrito'
import { AuthProvider } from '../context/AuthContext'
import { CarritoProvider } from '../context/CarritoContext'
import { formatearPesos } from '../utils/formato'
import { mockApi, esperarQue } from '../test-utils/mockApi'

const usuario = { id: 1, nombre: 'Juan Pérez', correo: 'juan@lif.cl', rol: 'usuario' }

const vip = { id: 't1', partidoId: 11, nombre: 'Colo Colo vs U. de Chile', encuentro: 'Colo Colo vs U. de Chile', localidad: 'Tribuna VIP', sede: 'Estadio', fecha: '2026-11-10', precio: 25000, cantidad: 1 }
const general = { id: 't2', partidoId: 12, nombre: 'U. Católica vs Cobreloa', encuentro: 'U. Católica vs Cobreloa', localidad: 'Galería Sur', sede: 'Estadio', fecha: '2026-11-12', precio: 10000, cantidad: 2 }

function sembrarCarrito(items: unknown[]) {
  localStorage.setItem('carrito_lif', JSON.stringify(items))
}

function conSesion(extra: Parameters<typeof mockApi>[0] = {}) {
  localStorage.setItem('lif_access_token', 'jwt-valido')
  return mockApi({ 'GET /auth/me': { body: usuario }, ...extra })
}

const renderCarrito = () =>
  render(
    <AuthProvider>
      <CarritoProvider>
        <MemoryRouter>
          <Carrito />
        </MemoryRouter>
      </CarritoProvider>
    </AuthProvider>
  )

const botonOrden = () => screen.getByRole('button', { name: /Crear orden|Inicia sesión para continuar|Verificando sesión/i }) as HTMLButtonElement

describe('Página Carrito (Carrito.spec.tsx)', () => {
  it('debe mostrar el carrito vacío con el botón deshabilitado', async () => {
    conSesion()
    renderCarrito()

    expect(screen.getByText(/No tienes entradas agregadas a tu carrito/i)).toBeTruthy()
    await screen.findByRole('button', { name: /Crear orden/i })
    expect(botonOrden().disabled).toBeTrue()
  })

  it('debe listar entradas VIP y generales y calcular subtotal, cargo y total', () => {
    mockApi({})
    sembrarCarrito([vip, general])
    renderCarrito()

    expect(screen.getByText('Colo Colo vs U. de Chile')).toBeTruthy()
    expect(screen.getByText('U. Católica vs Cobreloa')).toBeTruthy()
    // subtotal 25.000 + 2 × 10.000 = 45.000; cargo 10% = 4.500; total 49.500
    expect(screen.getByText(formatearPesos(45000))).toBeTruthy()
    expect(screen.getByText(formatearPesos(4500))).toBeTruthy()
    expect(screen.getByText(formatearPesos(49500))).toBeTruthy()
  })

  it('debe permitir eliminar una entrada', () => {
    mockApi({})
    sembrarCarrito([vip, general])
    renderCarrito()

    fireEvent.click(screen.getAllByRole('button', { name: /Eliminar entrada/i })[0])

    expect(screen.queryByText('Colo Colo vs U. de Chile')).toBeNull()
    expect(screen.getByText('U. Católica vs Cobreloa')).toBeTruthy()
  })

  it('debe exigir sesión iniciada para crear la orden', () => {
    mockApi({})
    sembrarCarrito([vip])
    renderCarrito()

    expect(botonOrden().textContent).toContain('Inicia sesión para continuar')
    expect(botonOrden().disabled).toBeTrue()
    expect(screen.getByRole('link', { name: 'iniciar sesión' })).toBeTruthy()
  })

  it('debe crear la orden con POST /entradas/compras y vaciar el carrito', async () => {
    const api = conSesion({
      'POST /entradas/compras': { status: 201, body: { id: 77, estado: 'PENDIENTE_PAGO', total: 49500, cargoServicio: 4500 } },
    })
    sembrarCarrito([vip, general])
    renderCarrito()

    fireEvent.click(await screen.findByRole('button', { name: /Crear orden/i }))
    fireEvent.click(screen.getByRole('button', { name: /Confirmar creación de orden/i }))

    await esperarQue(() => screen.queryByText(/Orden #77 creada/) !== null, 'el mensaje de orden creada')
    expect(api.cuerpoDe('POST /entradas/compras')).toEqual({
      entradas: [{ partidoId: 11, cantidad: 1 }, { partidoId: 12, cantidad: 2 }],
    })
    expect(screen.getByText(/No tienes entradas agregadas a tu carrito/i)).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('debe permitir cerrar el modal sin crear la orden', async () => {
    const api = conSesion()
    sembrarCarrito([vip])
    renderCarrito()

    fireEvent.click(await screen.findByRole('button', { name: /Crear orden/i }))
    expect(screen.getByRole('dialog')).toBeTruthy()

    fireEvent.click(screen.getByLabelText('Cerrar'))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(api.llamadas()).not.toContain('POST /entradas/compras')
    expect(screen.getByText('Colo Colo vs U. de Chile')).toBeTruthy()
  })

  it('debe mostrar el error del backend y conservar el carrito', async () => {
    conSesion({ 'POST /entradas/compras': { status: 409, body: { message: 'No quedan entradas para este partido.' } } })
    sembrarCarrito([vip])
    renderCarrito()

    fireEvent.click(await screen.findByRole('button', { name: /Crear orden/i }))
    fireEvent.click(screen.getByRole('button', { name: /Confirmar creación de orden/i }))

    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).toBe('No quedan entradas para este partido.')
    expect(screen.getByText('Colo Colo vs U. de Chile')).toBeTruthy()
  })
})
