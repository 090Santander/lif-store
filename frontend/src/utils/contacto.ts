export interface FormContacto {
  nombre: string
  correo: string
  telefono: string
  motivo: string
  mensaje: string
}

export const CORREO_CONTACTO = 'contacto@ligalif.cl'

/** Construye el enlace mailto: con el asunto y el cuerpo del formulario de contacto. */
export function construirMailto(form: FormContacto): string {
  const asunto = `[LIF] ${form.motivo}`
  const cuerpo = [
    `Nombre: ${form.nombre}`,
    `Correo: ${form.correo}`,
    `Teléfono: ${form.telefono || 'No indicado'}`,
    '',
    form.mensaje,
  ].join('\n')
  return `mailto:${CORREO_CONTACTO}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`
}
