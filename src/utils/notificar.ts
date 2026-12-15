import { Notify } from 'quasar';
import { isAxiosError } from 'axios';

export function notificarExito(mensaje: string) {
  Notify.create({ type: 'positive', message: mensaje, position: 'top', timeout: 3000 });
}

export function notificarError(mensaje: string) {
  Notify.create({ type: 'negative', message: mensaje, position: 'top', timeout: 4000 });
}

// Muestra el mensaje que devuelve la API (texto plano o el primer error de validacion); si no hay, el mensaje por defecto
export function notificarErrorApi(error: unknown, porDefecto: string) {
  notificarError(mensajeDeError(error) ?? porDefecto);
}

function mensajeDeError(error: unknown): string | null {
  if (!isAxiosError(error)) {
    return null;
  }
  const data: unknown = error.response?.data;
  if (typeof data === 'string' && data.trim() !== '') {
    return data;
  }
  // Lista de mensajes (por ejemplo, los errores de Identity): se muestran todos juntos
  if (Array.isArray(data) && typeof data[0] === 'string') {
    return data.filter((m): m is string => typeof m === 'string').join(' ');
  }
  if (data &&typeof data === 'object' && 'errors' in data) {
    const errores = data.errors;
    if (errores && typeof errores === 'object') {
      const primero = Object.values(errores as Record<string, unknown>)[0];
      if (Array.isArray(primero) && typeof primero[0] === 'string') {
        return primero[0];
      }
    }
  }
  return null;
}
