/* eslint-disable @typescript-eslint/no-explicit-any -- las filas llegan sin tipo; cada servicio las tipa */
/**
 * Cliente de la API MySQL del sistema.
 *
 *   api.from('areas').select('*').eq('id', 3).single()
 *   api.from('areas').insert([fila]).select('id').single()
 *   api.rpc('search_docentes', { search_term })
 *   api.storage.from('images').upload(ruta, archivo)
 *   api.channel('x').on('cambios', { evento: 'INSERT', tabla: 'notifications' }, cb).subscribe()
 *
 * Toda llamada devuelve { data, error, count } y nunca lanza excepciones.
 * Los filtros siguen el formato de PostgREST (?columna=eq.valor), que es lo que entiende la API.
 */
import { getToken } from './sesion';

/** Dirección de la API. Vacía = mismo dominio que la página (en desarrollo, Vite la redirige). */
export const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export interface ApiError {
  message: string;
  code?: string;
  details?: string | null;
  hint?: string | null;
}

export interface Resultado<T = any> {
  data: T;
  error: ApiError | null;
  count: number | null;
  status: number;
}

const SIN_CONEXION: ApiError = { message: 'No se pudo conectar con el servidor', code: 'sin_conexion' };

function cabeceras(extra: Record<string, string> = {}): Record<string, string> {
  const token = getToken();
  return token ? { ...extra, Authorization: `Bearer ${token}` } : extra;
}

/** Se llama cuando la API responde 401 (sin sesión o sesión vencida). Lo registra AuthContext. */
let alNoAutorizado: (() => void) | null = null;
export function alVencerSesion(fn: (() => void) | null) {
  alNoAutorizado = fn;
}

async function leerError(res: Response): Promise<ApiError> {
  if (res.status === 401) alNoAutorizado?.();
  const cuerpo = await res.json().catch(() => null);
  if (cuerpo && typeof cuerpo === 'object') {
    return {
      message: cuerpo.message ?? cuerpo.error ?? `Error ${res.status}`,
      code: cuerpo.code ?? String(res.status),
      details: cuerpo.details ?? null,
      hint: cuerpo.hint ?? null,
    };
  }
  return { message: `Error ${res.status}`, code: String(res.status) };
}

// ---------------------------------------------------------------------------
// Consultas a tablas
// ---------------------------------------------------------------------------

type Valor = string | number | boolean | null | undefined;

const literal = (v: Valor) => (v === null || v === undefined ? 'null' : String(v));
const lista = (vs: Valor[]) =>
  `(${vs.map((v) => (typeof v === 'string' && /[,()"]/.test(v) ? `"${v.replace(/"/g, '\\"')}"` : literal(v))).join(',')})`;

/** T = tipo de data: lista de filas (any[]) o una fila con single()/maybeSingle() */
class Consulta<T = any[]> implements PromiseLike<Resultado<T>> {
  private readonly tabla: string;
  private params = new URLSearchParams();
  private metodo: 'GET' | 'HEAD' | 'POST' | 'PATCH' | 'DELETE' = 'GET';
  private cuerpo: unknown = undefined;
  private prefer: string[] = [];
  private modo: 'lista' | 'uno' | 'quizas' = 'lista';

  constructor(tabla: string) {
    this.tabla = tabla;
  }

  select(columnas = '*', opciones?: { count?: 'exact'; head?: boolean }): this {
    this.params.set('select', columnas);
    if (opciones?.count) this.prefer.push(`count=${opciones.count}`);
    if (opciones?.head) this.metodo = 'HEAD';
    if (this.metodo !== 'GET' && this.metodo !== 'HEAD') this.prefer.push('return=representation');
    return this;
  }

  insert(filas: unknown): this {
    this.metodo = 'POST';
    this.cuerpo = filas;
    return this;
  }

  upsert(filas: unknown): this {
    this.metodo = 'POST';
    this.cuerpo = filas;
    this.prefer.push('resolution=merge-duplicates');
    return this;
  }

  update(valores: unknown): this {
    this.metodo = 'PATCH';
    this.cuerpo = valores;
    return this;
  }

  delete(): this {
    this.metodo = 'DELETE';
    return this;
  }

  private filtro(columna: string, valor: string): this {
    this.params.append(columna, valor);
    return this;
  }

  eq(columna: string, v: Valor) { return this.filtro(columna, `eq.${literal(v)}`); }
  neq(columna: string, v: Valor) { return this.filtro(columna, `neq.${literal(v)}`); }
  gt(columna: string, v: Valor) { return this.filtro(columna, `gt.${literal(v)}`); }
  gte(columna: string, v: Valor) { return this.filtro(columna, `gte.${literal(v)}`); }
  lt(columna: string, v: Valor) { return this.filtro(columna, `lt.${literal(v)}`); }
  lte(columna: string, v: Valor) { return this.filtro(columna, `lte.${literal(v)}`); }
  like(columna: string, patron: string) { return this.filtro(columna, `like.${patron}`); }
  ilike(columna: string, patron: string) { return this.filtro(columna, `ilike.${patron}`); }
  is(columna: string, v: null | boolean) { return this.filtro(columna, `is.${literal(v)}`); }
  in(columna: string, vs: Valor[]) { return this.filtro(columna, `in.${lista(vs)}`); }
  not(columna: string, operador: string, v: Valor | Valor[]) {
    return this.filtro(columna, `not.${operador}.${Array.isArray(v) ? lista(v) : literal(v)}`);
  }
  /** Condiciones con O: "nombre.ilike.*ana*,dni.eq.123" */
  or(condiciones: string) { return this.filtro('or', `(${condiciones})`); }
  filter(columna: string, operador: string, v: Valor) { return this.filtro(columna, `${operador}.${literal(v)}`); }

  order(columna: string, opciones: { ascending?: boolean; nullsFirst?: boolean } = {}): this {
    let parte = `${columna}.${opciones.ascending === false ? 'desc' : 'asc'}`;
    if (opciones.nullsFirst !== undefined) parte += opciones.nullsFirst ? '.nullsfirst' : '.nullslast';
    const actual = this.params.get('order');
    this.params.set('order', actual ? `${actual},${parte}` : parte);
    return this;
  }

  limit(n: number): this {
    this.params.set('limit', String(n));
    return this;
  }

  range(desde: number, hasta: number): this {
    this.params.set('offset', String(desde));
    this.params.set('limit', String(hasta - desde + 1));
    return this;
  }

  /** Exactamente una fila; si no hay o hay varias, error PGRST116 */
  single(): Consulta<any> {
    this.modo = 'uno';
    return this as Consulta<any>;
  }

  /** Una fila o null */
  maybeSingle(): Consulta<any> {
    this.modo = 'quizas';
    return this as Consulta<any>;
  }

  then<A = Resultado<T>, B = never>(
    ok?: ((r: Resultado<T>) => A | PromiseLike<A>) | null,
    fallo?: ((e: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    return this.ejecutar().then(ok, fallo);
  }

  private async ejecutar(): Promise<Resultado<T>> {
    const headers = cabeceras({
      Accept: this.modo === 'uno' ? 'application/vnd.pgrst.object+json' : 'application/json',
    });
    if (this.cuerpo !== undefined) headers['Content-Type'] = 'application/json';
    if (this.prefer.length) headers.Prefer = this.prefer.join(',');
    const query = this.params.toString();

    let res: Response;
    try {
      res = await fetch(`${API_URL}/api/${this.tabla}${query ? `?${query}` : ''}`, {
        method: this.metodo,
        headers,
        body: this.cuerpo === undefined ? undefined : JSON.stringify(this.cuerpo),
      });
    } catch {
      return { data: null as T, error: SIN_CONEXION, count: null, status: 0 };
    }

    const total = res.headers.get('Content-Range')?.split('/')[1];
    const count = total && total !== '*' ? Number(total) : null;
    if (!res.ok) return { data: null as T, error: await leerError(res), count, status: res.status };
    if (this.metodo === 'HEAD' || res.status === 204) return { data: null as T, error: null, count, status: res.status };

    const texto = await res.text();
    let data = texto ? JSON.parse(texto) : null;
    if (this.modo === 'quizas' && Array.isArray(data)) {
      if (data.length > 1) {
        return {
          data: null as T,
          error: { message: 'Se esperaba una fila y llegaron varias', code: 'PGRST116', details: `${data.length} filas` },
          count,
          status: 406,
        };
      }
      data = data[0] ?? null;
    }
    return { data, error: null, count, status: res.status };
  }
}

// ---------------------------------------------------------------------------
// Llamadas sueltas (funciones del servidor)
// ---------------------------------------------------------------------------

async function post<T = any>(ruta: string, cuerpo: unknown): Promise<Resultado<T>> {
  try {
    const res = await fetch(`${API_URL}/api/${ruta}`, {
      method: 'POST',
      headers: cabeceras({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(cuerpo ?? {}),
    });
    if (!res.ok) return { data: null as T, error: await leerError(res), count: null, status: res.status };
    const texto = await res.text();
    return { data: texto ? JSON.parse(texto) : null, error: null, count: null, status: res.status };
  } catch {
    return { data: null as T, error: SIN_CONEXION, count: null, status: 0 };
  }
}

async function get<T = any>(ruta: string): Promise<Resultado<T>> {
  try {
    const res = await fetch(`${API_URL}/api/${ruta}`, { headers: cabeceras({ Accept: 'application/json' }) });
    if (!res.ok) return { data: null as T, error: await leerError(res), count: null, status: res.status };
    return { data: await res.json(), error: null, count: null, status: res.status };
  } catch {
    return { data: null as T, error: SIN_CONEXION, count: null, status: 0 };
  }
}

// ---------------------------------------------------------------------------
// Imágenes: se suben a /api/archivos y se ven en /uploads
// ---------------------------------------------------------------------------

const rutaUrl = (ruta: string) => ruta.split('/').map(encodeURIComponent).join('/');

function archivos(bucket: string) {
  return {
    async upload(ruta: string, archivo: Blob, opciones: { upsert?: boolean; contentType?: string } = {}) {
      try {
        const res = await fetch(`${API_URL}/api/archivos/${bucket}/${rutaUrl(ruta)}`, {
          method: 'POST',
          headers: cabeceras({
            'Content-Type': opciones.contentType ?? (archivo.type || 'application/octet-stream'),
            ...(opciones.upsert ? { 'x-upsert': 'true' } : {}),
          }),
          body: archivo,
        });
        if (!res.ok) return { data: null, error: await leerError(res) };
        return { data: { path: ruta }, error: null };
      } catch {
        return { data: null, error: SIN_CONEXION };
      }
    },
    getPublicUrl(ruta: string) {
      return { data: { publicUrl: `${API_URL}/uploads/${bucket}/${rutaUrl(ruta)}` } };
    },
    async remove(rutas: string[]) {
      try {
        const res = await fetch(`${API_URL}/api/archivos/${bucket}`, {
          method: 'DELETE',
          headers: cabeceras({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ rutas }),
        });
        if (!res.ok) return { data: null, error: await leerError(res) };
        return { data: await res.json(), error: null };
      } catch {
        return { data: null, error: SIN_CONEXION };
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Cambios en vivo (WebSocket /realtime). Solo llegan con sesión iniciada.
// ---------------------------------------------------------------------------

export interface Cambio<T = any> {
  evento: 'INSERT' | 'UPDATE' | 'DELETE';
  tabla: string;
  nuevo: T | null;
  viejo: T | null;
}

interface Suscripcion {
  id: string;
  tabla: string;
  evento: string;
  filtro?: string;
  alCambiar: (c: Cambio) => void;
}

const suscripciones = new Map<string, Suscripcion>();
let socket: WebSocket | null = null;
let espera = 1000;
let contador = 0;

function urlRealtime() {
  const base = API_URL || window.location.origin;
  return `${base.replace(/^http/, 'ws')}/realtime`;
}

function enviar(mensaje: unknown) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(mensaje));
}

function suscribirEnServidor(s: Suscripcion) {
  enviar({ tipo: 'suscribir', id: s.id, tabla: s.tabla, evento: s.evento, filtro: s.filtro });
}

function conectar() {
  if (socket || suscripciones.size === 0) return;
  const ws = new WebSocket(urlRealtime());
  socket = ws;
  ws.onopen = () => {
    espera = 1000;
    enviar({ tipo: 'auth', token: getToken() });
    suscripciones.forEach(suscribirEnServidor);
  };
  ws.onmessage = (e) => {
    try {
      const msg = JSON.parse(String(e.data));
      if (msg.tipo === 'cambio') suscripciones.get(String(msg.id))?.alCambiar(msg);
    } catch {
      // mensaje inválido: se ignora
    }
  };
  ws.onclose = () => {
    socket = null;
    // Reconexión con espera creciente (máx. 30 s) mientras haya suscripciones
    if (suscripciones.size) setTimeout(conectar, espera);
    espera = Math.min(espera * 2, 30_000);
  };
}

/** Avisa al servidor de tiempo real que cambió la sesión (inicio o cierre) */
export function actualizarSesionRealtime() {
  enviar({ tipo: 'auth', token: getToken() });
}

class Canal {
  private propias: Suscripcion[] = [];
  /** Nombre descriptivo (solo para depurar) */
  readonly nombre: string;

  constructor(nombre: string) {
    this.nombre = nombre;
  }

  on<T = any>(_tipo: 'cambios', opciones: { evento?: 'INSERT' | 'UPDATE' | 'DELETE' | '*'; tabla: string; filtro?: string }, alCambiar: (c: Cambio<T>) => void): this {
    this.propias.push({ id: String(++contador), tabla: opciones.tabla, evento: opciones.evento ?? '*', filtro: opciones.filtro, alCambiar });
    return this;
  }

  subscribe(): this {
    for (const s of this.propias) {
      suscripciones.set(s.id, s);
      suscribirEnServidor(s);
    }
    conectar();
    return this;
  }

  cerrar() {
    for (const s of this.propias) {
      suscripciones.delete(s.id);
      enviar({ tipo: 'cancelar', id: s.id });
    }
    if (suscripciones.size === 0) socket?.close();
  }
}

// ---------------------------------------------------------------------------

export const api = {
  from: <T = any[]>(tabla: string) => new Consulta<T>(tabla),
  rpc: <T = any>(funcion: string, args?: Record<string, unknown>) => post<T>(`rpc/${funcion}`, args),
  /** POST a /api/<ruta> (p. ej. 'whatsapp/notificar-estado') */
  llamar: post,
  /** GET a /api/<ruta> (p. ej. 'whatsapp/retroalimentacion?dias=30') */
  obtener: get,
  storage: { from: archivos },
  channel: (nombre: string) => new Canal(nombre),
  removeChannel: (canal: Canal) => canal.cerrar(),
};

// Tipos de las tablas, reexportados para mantener los imports existentes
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
