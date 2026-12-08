import { waitFor } from '@testing-library/react'

/**
 * Utilidad de pruebas: simula el backend (API Gateway) interceptando window.fetch.
 * Permite probar componentes que consumen la API REST sin levantar los microservicios.
 *
 * Uso:
 *   mockApi({
 *     'POST /auth/login': { body: { token: 't', usuario } },
 *     'GET /auth/me': { status: 401, body: { message: 'Sesión expirada' } },
 *   })
 */
export interface RespuestaSimulada {
  status?: number
  body?: unknown
}

type Ruta = RespuestaSimulada | ((init: RequestInit | undefined) => RespuestaSimulada)

export interface ApiSimulada {
  spy: jasmine.Spy
  /** Llamadas recibidas, en formato "MÉTODO /ruta". */
  llamadas: () => string[]
  /** Cuerpo JSON enviado en la última llamada a la ruta indicada. */
  cuerpoDe: (clave: string) => unknown
}

export function mockApi(rutas: Record<string, Ruta>): ApiSimulada {
  const cuerpos: Record<string, unknown> = {}
  const registro: string[] = []

  const spy = spyOn(window, 'fetch').and.callFake(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const ruta = new URL(url, 'http://localhost').pathname.replace(/^\/api/, '')
    const clave = `${(init?.method ?? 'GET').toUpperCase()} ${ruta}`
    registro.push(clave)
    if (typeof init?.body === 'string') cuerpos[clave] = JSON.parse(init.body)

    const definicion = rutas[clave]
    const respuesta: RespuestaSimulada = typeof definicion === 'function'
      ? definicion(init)
      : definicion ?? { status: 404, body: { message: `Ruta no simulada: ${clave}` } }

    const status = respuesta.status ?? 200
    if (status === 204) return new Response(null, { status })
    return new Response(JSON.stringify(respuesta.body ?? null), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  })

  return {
    spy,
    llamadas: () => [...registro],
    cuerpoDe: (clave: string) => cuerpos[clave],
  }
}

/**
 * Espera a que una condición asíncrona se cumpla.
 * En Jasmine, expect() no lanza excepciones, por lo que waitFor(() => expect(...))
 * no reintenta; esta función sí lanza mientras la condición no se cumpla.
 */
export async function esperarQue(condicion: () => boolean, descripcion = 'la condición esperada'): Promise<void> {
  await waitFor(() => {
    if (!condicion()) throw new Error(`Tiempo agotado esperando ${descripcion}`)
  })
}
