import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import Contacto from './Contacto'
import { AuthProvider } from '../context/AuthContext'
import { CarritoProvider } from '../context/CarritoContext'

describe('Página Contacto (Contacto.spec.tsx)', () => {
  beforeEach(() => {
    localStorage.clear()
    spyOn(window, 'alert').and.stub()
  })

  afterEach(() => {
    cleanup()
  })

  const renderContacto = () =>
    render(
      <AuthProvider>
        <CarritoProvider>
          <MemoryRouter>
            <Contacto />
          </MemoryRouter>
        </CarritoProvider>
      </AuthProvider>
    )

  it('debe renderizar la información de contacto y la organización', () => {
    renderContacto()

    expect(screen.getByText(/Nosotros y Contacto/i)).toBeTruthy()
    expect(
      screen.getByRole('heading', { name: /Nuestra Organización/i })
    ).toBeTruthy()
    expect(screen.getByText(/Datos de Contacto Directo/i)).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Pasión' })).toBeTruthy()
  })

  it('debe permitir actualizar los campos del formulario', () => {
    const { container } = renderContacto()
    const campo = (id: string) => container.querySelector(`#${id}`) as HTMLInputElement

    fireEvent.change(campo('c-nombre'), { target: { value: 'Juan Pérez' } })
    fireEvent.change(campo('c-correo'), { target: { value: 'juan@correo.com' } })
    fireEvent.change(campo('c-telefono'), { target: { value: '+56 9 8765 4321' } })
    fireEvent.change(campo('c-motivo'), { target: { value: 'Soporte de Entradas' } })
    fireEvent.change(campo('c-mensaje'), { target: { value: 'Consulta sobre el fixture' } })

    expect(campo('c-nombre').value).toBe('Juan Pérez')
    expect(campo('c-correo').value).toBe('juan@correo.com')
    expect(campo('c-telefono').value).toBe('+56 9 8765 4321')
    expect(campo('c-motivo').value).toBe('Soporte de Entradas')
    expect(campo('c-mensaje').value).toBe('Consulta sobre el fixture')
    expect(screen.getByRole('button', { name: /Abrir correo para enviar/i })).toBeTruthy()
  })
})
