import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ChevronDown, Copy, RefreshCw } from 'lucide-react';
import { api } from '../../../lib/api';
import { useModuleAccess } from '../../auth/ModuleAccessContext';
import { Alert, Button, Spinner } from '../../../components/ui';

type Tipo = 'fuera_de_alcance' | 'no_entendido' | 'sin_respuesta' | 'abandonada' | 'error_registro' | 'no_identificado';
type Estado = 'pendiente' | 'resuelto' | 'ignorado';

interface Problema {
  evento_id: number;
  tipo: Tipo;
  telefono: string;
  nombre: string | null;
  fecha: string;
  mensaje: string;
  respuesta: string;
  contexto: { id: number; de: 'usuario' | 'bot'; texto: string }[];
  revision: { estado: Estado; nota: string | null; revisado_por?: string | null };
}

interface Retro {
  dias: number;
  resumen: {
    conversaciones: number;
    con_reporte: number;
    conversion: number;
    mensajes_usuario: number;
    tasa_fallo: number;
    pendientes: number;
    por_tipo: Partial<Record<Tipo, number>>;
  };
  problemas: Problema[];
  temas: { texto: string; veces: number; tipos: Tipo[] }[];
}

/** Qué significa cada señal y qué hacer para mejorar el bot */
const TIPOS: Record<Tipo, { label: string; tono: string; mejora: string }> = {
  fuera_de_alcance: {
    label: 'Fuera de alcance',
    tono: 'border-slate-400 text-slate-700',
    mejora: 'Preguntaron algo que no es un reporte. Si se repite, agrega una respuesta en el prompt o crea el área que falta.',
  },
  no_entendido: {
    label: 'No entendió',
    tono: 'border-amber-600 text-amber-800',
    mejora: 'El bot no entendió las palabras del usuario. Agrégalas a «Vocabulario del campus» en Chatbot.',
  },
  sin_respuesta: {
    label: 'Sin respuesta',
    tono: 'border-red-600 text-red-800',
    mejora: 'El bot no contestó. Revisa el flujo en BuilderBot (enlaces, audios o un nodo que no responde).',
  },
  abandonada: {
    label: 'Abandonó',
    tono: 'border-slate-400 text-slate-700',
    mejora: 'La persona dejó de responder antes de terminar. Si la pregunta del bot es confusa o larga, simplifícala.',
  },
  error_registro: {
    label: 'Error al registrar',
    tono: 'border-red-600 text-red-800',
    mejora: 'El bot confirmó pero el sistema no guardó el reporte. Suele ser un área con otro nombre: revisa Panel → Áreas.',
  },
  no_identificado: {
    label: 'Código no encontrado',
    tono: 'border-amber-600 text-amber-800',
    mejora: 'El código o DNI no está en la base. Actualiza Alumnos o Docentes.',
  },
};

const pct = (n: number) => `${Math.round(n * 100)}%`;
const fecha = (iso: string) =>
  new Date(iso).toLocaleString('es-PE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

async function cargar(dias: number): Promise<Retro> {
  const { data, error } = await api.obtener(`whatsapp/retroalimentacion?dias=${dias}`);
  if (error) throw error;
  return data as Retro;
}

function FilaProblema({ p, canEdit, onCambio }: { p: Problema; canEdit: boolean; onCambio: () => void }) {
  const [abierto, setAbierto] = useState(false);
  const [nota, setNota] = useState(p.revision.nota ?? '');
  const [guardando, setGuardando] = useState(false);
  const t = TIPOS[p.tipo];

  const guardar = async (estado: Estado) => {
    setGuardando(true);
    await api.llamar(`whatsapp/retroalimentacion/${p.evento_id}`, { estado, nota });
    setGuardando(false);
    onCambio();
  };

  return (
    <li className={p.revision.estado === 'pendiente' ? 'bg-white' : 'bg-slate-50'}>
      <div className="grid gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-[8.5rem_minmax(0,1fr)_auto]">
        <div className="text-sm">
          <span className={`inline-block border px-1.5 py-0.5 text-xs font-semibold ${t.tono}`}>{t.label}</span>
          <p className="mt-1 text-xs text-slate-500">{fecha(p.fecha)}</p>
          <p className="text-xs text-slate-500">{p.nombre ?? `…${p.telefono.slice(-4)}`}</p>
        </div>
        <div className="min-w-0 text-[15px]">
          {p.mensaje ? (
            <p className="text-slate-900">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Usuario · </span>
              {p.mensaje}
            </p>
          ) : null}
          {p.respuesta ? (
            <p className="mt-1 line-clamp-3 whitespace-pre-line text-slate-600">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {p.tipo === 'error_registro' || p.tipo === 'no_identificado' ? 'Sistema · ' : 'Bot · '}
              </span>
              {p.respuesta}
            </p>
          ) : (
            <p className="mt-1 text-sm italic text-slate-500">El bot no respondió.</p>
          )}
          {p.revision.estado !== 'pendiente' ? (
            <p className="mt-1 text-xs text-slate-500">
              {p.revision.estado === 'resuelto' ? 'Resuelto' : 'Ignorado'}
              {p.revision.revisado_por ? ` por ${p.revision.revisado_por}` : ''}
              {p.revision.nota ? ` — ${p.revision.nota}` : ''}
            </p>
          ) : null}
        </div>
        <button
          onClick={() => setAbierto((a) => !a)}
          className="flex items-center gap-1 self-start text-sm font-medium text-brand-900 hover:underline"
          aria-expanded={abierto}
        >
          {abierto ? 'Cerrar' : 'Ver conversación'}
          <ChevronDown className={`h-4 w-4 transition-transform ${abierto ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {abierto ? (
        <div className="border-t border-slate-200 bg-paper px-4 py-4 sm:pl-[10.5rem]">
          {p.contexto.length ? (
            <ol className="space-y-1.5 text-sm">
              {p.contexto.map((m) => (
                <li key={m.id} className={m.id === p.evento_id ? 'font-semibold' : ''}>
                  <span className="inline-block w-16 text-xs uppercase tracking-wide text-slate-500">{m.de}</span>
                  <span className="whitespace-pre-line text-slate-800">{m.texto || '(sin texto)'}</span>
                </li>
              ))}
            </ol>
          ) : null}
          <p className="mt-3 text-sm text-slate-700">
            <strong>Cómo mejorarlo:</strong> {t.mejora}
          </p>
          {canEdit ? (
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                placeholder="Nota: qué se cambió en el prompt (opcional)"
                className="min-w-0 flex-1 border border-slate-400 bg-white px-3 py-1.5 text-sm focus:border-brand-700 focus:outline-none"
              />
              <div className="flex gap-2">
                <Button onClick={() => guardar('resuelto')} disabled={guardando}>
                  Marcar resuelto
                </Button>
                <Button variant="secondary" onClick={() => guardar('ignorado')} disabled={guardando}>
                  Ignorar
                </Button>
                {p.revision.estado !== 'pendiente' ? (
                  <Button variant="ghost" onClick={() => guardar('pendiente')} disabled={guardando}>
                    Reabrir
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

/**
 * Retroalimentación del bot de WhatsApp: qué mensajes no pudo resolver, para mejorar el prompt.
 * Señales combinadas (frases fijas del prompt, mensajes sin respuesta, conversaciones abandonadas,
 * errores al registrar y códigos no encontrados).
 */
const RetroalimentacionBot: React.FC = () => {
  const { canEdit } = useModuleAccess();
  const queryClient = useQueryClient();
  const [dias, setDias] = useState(30);
  const [tipo, setTipo] = useState<Tipo | 'todos'>('todos');
  const [verRevisados, setVerRevisados] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const { data, error, isLoading, isFetching, refetch } = useQuery({ queryKey: ['retro-bot', dias], queryFn: () => cargar(dias) });

  const lista = useMemo(
    () =>
      (data?.problemas ?? []).filter(
        (p) => (tipo === 'todos' || p.tipo === tipo) && (verRevisados || p.revision.estado === 'pendiente'),
      ),
    [data, tipo, verRevisados],
  );

  const copiarTemas = async () => {
    if (!data) return;
    const texto = `Mensajes frecuentes que el asistente no supo resolver (últimos ${data.dias} días):\n${data.temas
      .map((t) => `- "${t.texto}" (${t.veces} ${t.veces === 1 ? 'vez' : 'veces'})`)
      .join('\n')}`;
    await navigator.clipboard.writeText(texto).catch(() => window.prompt('Copia el texto:', texto));
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1800);
  };

  if (isLoading) return <Spinner />;
  if (error || !data) return <Alert tone="error">No se pudo cargar la retroalimentación. Intenta de nuevo.</Alert>;
  const r = data.resumen;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-800">Periodo</span>
          <select
            value={dias}
            onChange={(e) => setDias(Number(e.target.value))}
            className="border border-slate-400 bg-white px-3 py-2 text-sm focus:border-brand-700 focus:outline-none"
          >
            <option value={7}>Últimos 7 días</option>
            <option value={30}>Últimos 30 días</option>
            <option value={90}>Últimos 90 días</option>
            <option value={365}>Último año</option>
          </select>
        </label>
        <Button variant="secondary" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} /> Actualizar
        </Button>
      </div>

      {/* Indicadores */}
      <dl className="grid grid-cols-2 border-l border-t border-slate-300 bg-white lg:grid-cols-4">
        {[
          ['Conversaciones', String(r.conversaciones), `${r.mensajes_usuario} mensajes de usuarios`],
          ['Terminaron en reporte', pct(r.conversion), `${r.con_reporte} de ${r.conversaciones}`],
          ['Mensajes no resueltos', pct(r.tasa_fallo), 'Meta: menos de 10%'],
          ['Pendientes de revisar', String(r.pendientes), `${data.problemas.length} casos en total`],
        ].map(([titulo, valor, nota]) => (
          <div key={titulo} className="border-b border-r border-slate-300 px-4 py-3">
            <dt className="text-sm text-slate-600">{titulo}</dt>
            <dd className="mt-0.5 text-2xl font-semibold tabular-nums text-slate-900">{valor}</dd>
            <dd className="text-xs text-slate-500">{nota}</dd>
          </div>
        ))}
      </dl>

      {/* Temas repetidos */}
      {data.temas.length ? (
        <section>
          <div className="flex items-end justify-between gap-3 border-b border-slate-300 pb-2">
            <h2 className="text-lg font-semibold text-slate-900">Lo que más escriben y el bot no resuelve</h2>
            <button onClick={copiarTemas} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-900 hover:underline">
              {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiado ? 'Copiado' : 'Copiar lista'}
            </button>
          </div>
          <ol className="mt-2 divide-y divide-slate-200 text-[15px]">
            {data.temas.map((t) => (
              <li key={t.texto} className="flex items-baseline justify-between gap-4 py-2">
                <span className="text-slate-800">«{t.texto}»</span>
                <span className="shrink-0 text-sm tabular-nums text-slate-500">
                  {t.veces} {t.veces === 1 ? 'vez' : 'veces'}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {/* Casos */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-300 pb-2">
          <h2 className="text-lg font-semibold text-slate-900">Casos para revisar</h2>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as Tipo | 'todos')}
              className="border border-slate-400 bg-white px-2 py-1.5 focus:border-brand-700 focus:outline-none"
              aria-label="Filtrar por tipo"
            >
              <option value="todos">Todos los tipos</option>
              {(Object.keys(TIPOS) as Tipo[]).map((k) => (
                <option key={k} value={k}>
                  {TIPOS[k].label} ({r.por_tipo[k] ?? 0})
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-slate-700">
              <input type="checkbox" checked={verRevisados} onChange={(e) => setVerRevisados(e.target.checked)} />
              Mostrar revisados
            </label>
          </div>
        </div>

        {lista.length ? (
          <ul className="mt-3 divide-y divide-slate-300 border-y border-slate-300">
            {lista.map((p) => (
              <FilaProblema
                key={`${p.tipo}-${p.evento_id}`}
                p={p}
                canEdit={canEdit}
                onCambio={() => void queryClient.invalidateQueries({ queryKey: ['retro-bot'] })}
              />
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-[15px] text-slate-600">
            {data.problemas.length ? 'No hay casos pendientes con este filtro.' : 'El bot resolvió todos los mensajes de este periodo.'}
          </p>
        )}
      </section>

      <p className="border-t border-slate-300 pt-4 text-sm text-slate-600">
        El bot usa frases fijas cuando no puede ayudar (bloque «Cuando no puedas ayudar» del prompt). Si cambias esas frases,
        actualiza también la detección del servidor. Revisa esta lista una vez por semana y agrega al prompt lo que se repite.
      </p>
    </div>
  );
};

export default RetroalimentacionBot;
