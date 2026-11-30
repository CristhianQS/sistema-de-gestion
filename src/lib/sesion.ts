/**
 * Sesión del panel cuando el backend es la API MySQL (VITE_BACKEND=mysql).
 * La API entrega un token firmado al iniciar sesión; se guarda aquí y se envía
 * en cada petición. Con Supabase en la nube no se usa.
 */

export const USA_API_MYSQL = import.meta.env.VITE_BACKEND === 'mysql';

const TOKEN_KEY = 'admin_token';

export function getToken(): string | null {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    return token && !tokenVencido(token) ? token : null;
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Sin almacenamiento: la sesión dura hasta recargar
  }
}

/** Segundos (epoch) en que vence el token, o null si no se puede leer */
export function vencimientoToken(token: string): number | null {
  try {
    const datos = token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(datos)) as { exp?: number };
    return typeof exp === 'number' ? exp : null;
  } catch {
    return null;
  }
}

export function tokenVencido(token: string): boolean {
  const exp = vencimientoToken(token);
  return exp === null || exp <= Date.now() / 1000;
}
