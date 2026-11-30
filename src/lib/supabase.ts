import { createClient } from '@supabase/supabase-js';
import { getToken, USA_API_MYSQL } from './sesion';

// Obtener credenciales desde variables de entorno
const urlConfigurada = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Validar que las variables de entorno estén configuradas
if (!urlConfigurada || !supabaseAnonKey) {
  throw new Error(
    'Faltan las variables de entorno VITE_SUPABASE_URL y/o VITE_SUPABASE_ANON_KEY. ' +
    'Por favor, copia .env.example a .env y configura tus credenciales de Supabase.'
  );
}

// "/" = la API está en el mismo dominio que la página (despliegue con la API MySQL)
export const supabaseUrl = urlConfigurada === '/' ? window.location.origin : urlConfigurada;

// Con la API MySQL, cada petición lleva el token de la sesión del panel
// (o la clave pública si nadie inició sesión).
export const supabase = USA_API_MYSQL
  ? createClient(supabaseUrl, supabaseAnonKey, { accessToken: async () => getToken() ?? supabaseAnonKey })
  : createClient(supabaseUrl, supabaseAnonKey);

/**
 * API MySQL: entrega el token a Realtime de inmediato. supabase-js lo pide de forma
 * asíncrona y podría unirse a un canal antes de tenerlo.
 */
export function sincronizarRealtime(): void {
  if (USA_API_MYSQL) void supabase.realtime.setAuth(getToken() ?? supabaseAnonKey);
}
sincronizarRealtime();

// Re-exportar tipos desde la carpeta types para mantener compatibilidad
export type {
  AdminUser,
  Area,
  AreaField,
  DataAlumno,
  AreaSubmission,
  Pabellon,
  Salon,
  AdminRole,
  SubmissionStatus,
  FieldType,
} from '../types';
