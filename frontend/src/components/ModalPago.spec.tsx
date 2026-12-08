import { render, screen, fireEvent } from '@testing-library/react'
import ModalPago from './ModalPago'

describe('ModalPago Component', () => {
  let onConfirmar: jasmine.Spy
  let onCerrar: jasmine.Spy

  beforeEach(() => {
    onConfirmar = jasmine.createSpy('onConfirmar')
    onCerrar = jasmine.createSpy('onCerrar')
  })

  it('debe renderizar el modal de confirmación con el aviso de orden pendiente', () => {
    render(<ModalPago onConfirmar={onConfirmar} onCerrar={onCerrar} />)

    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByText(/Confirmar orden/i)).toBeTruthy()
    expect(screen.getByRole('status').textContent).toContain('pendiente de pago')
  })

  it('debe confirmar la creación de la orden', () => {
    render(<ModalPago onConfirmar={onConfirmar} onCerrar={onCerrar} />)

    fireEvent.click(screen.getByRole('button', { name: /Confirmar creación de orden/i }))

    expect(onConfirmar).toHaveBeenCalledTimes(1)
    expect(onCerrar).not.toHaveBeenCalled()
  })

  it('debe deshabilitar el botón y mostrar "Creando orden…" mientras se envía', () => {
    render(<ModalPago onConfirmar={onConfirmar} onCerrar={onCerrar} enviando />)

    const boton = screen.getByRole('button', { name: /Creando orden/i }) as HTMLButtonElement
    expect(boton.disabled).toBeTrue()
  })

  it('debe llamar a onCerrar al hacer clic en el botón de cierre', () => {
    render(<ModalPago onConfirmar={onConfirmar} onCerrar={onCerrar} />)

    fireEvent.click(screen.getByLabelText('Cerrar'))

    expect(onCerrar).toHaveBeenCalled()
  })

  it('debe cerrarse al hacer clic fuera del cuadro, pero no dentro de él', () => {
    render(<ModalPago onConfirmar={onConfirmar} onCerrar={onCerrar} />)

    fireEvent.click(screen.getByRole('status'))
    expect(onCerrar).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('dialog'))
    expect(onCerrar).toHaveBeenCalledTimes(1)
  })
})
