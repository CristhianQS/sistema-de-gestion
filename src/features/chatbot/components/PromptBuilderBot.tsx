import React, { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Check, CheckCircle2, ChevronDown, Copy, RefreshCw, Upload } from 'lucide-react';
import type { ChatbotConfig } from '../config/chatbotPrompts';
import { buildBuilderBotSegments, joinSegments } from '../config/builderbotPrompt';
import { cargarAreasBot, cargarUbicaciones, publicarPrompt, useEstadoPrompt } from '../promptActual';
import { useModuleAccess } from '../../auth/ModuleAccessContext';
import { Button } from '../../../components/ui';
import { errorMessage } from '../../../utils/errors';

function CopyButton({ text, label = 'Copiar' }: { text: string; label?: string }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      window.prompt('Copia el texto con Ctrl+C:', text);
    }
  };
  return (
    <button
      type="button"
      onClick={copiar}
      className="inline-flex shrink-0 items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
    >
      {copiado ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
      {copiado ? 'Copiado' : label}
    </button>
  );
}

const fecha = (iso: string) =>
  new Date(iso).toLocaleString('es-PE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/**
 * Prompt del asistente de WhatsApp (BuilderBot): estado frente al bot, publicación y bloques.
 * Se arma con la configuración que se está editando, las áreas del sistema y los pabellones.
 */
const PromptBuilderBot: React.FC<{ config: ChatbotConfig }> = ({ config }) => {
  const { canEdit } = useModuleAccess();
  const queryClient = useQueryClient();
  const [abierto, setAbierto] = useState<string | null>(null);
  const [publicando, setPublicando] = useState(false);
  const [errorPublicar, setErrorPublicar] = useState('');

  const { data: ubicaciones } = useQuery({ queryKey: ['ubicaciones-campus'], queryFn: cargarUbicaciones });
  const { data: areas } = useQuery({ queryKey: ['areas-bot'], queryFn: cargarAreasBot });
  const { prompt: guardado, estado } = useEstadoPrompt();

  const segmentos = useMemo(() => buildBuilderBotSegments(config, ubicaciones, areas), [config, ubicaciones, areas]);
  const completo = useMemo(() => joinSegments(segmentos), [segmentos]);
  const sinGuardar = !!guardado.data && guardado.data.texto !== completo;
  const est = estado.data;

  const publicar = async (modo: 'api' | 'manual') => {
    setPublicando(true);
    setErrorPublicar('');
    try {
      await publicarPrompt(guardado.data!.texto, modo);
      await queryClient.invalidateQueries({ queryKey: ['prompt-estado'] });
    } catch (e) {
      setErrorPublicar(errorMessage(e, 'No se pudo publicar el prompt'));
    } finally {
      setPublicando(false);
    }
  };

  return (
    <section className="mb-8 border border-slate-300 bg-white">
      <header className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Prompt del asistente de WhatsApp</h3>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Se arma con esta configuración, <strong>Panel → Áreas</strong> (las visibles en el bot) y{' '}
            <strong>Panel → Pabellones</strong>. Si cambias algo, el sistema te avisa que BuilderBot quedó desactualizado.
          </p>
        </div>
        <CopyButton text={completo} label="Copiar prompt completo" />
      </header>

      {/* Estado frente a BuilderBot */}
      <div className="space-y-3 border-b border-slate-200 px-5 py-4 text-sm">
        {guardado.data?.faltantes.length ? (
          <p className="flex gap-2 text-amber-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Las reglas de clasificación nombran áreas que no están visibles en el bot:{' '}
              <strong>{guardado.data.faltantes.join(', ')}</strong>. Créalas o actívalas en Panel → Áreas; si no, el bot podría
              asignar reportes a un área que el sistema no reconoce.
            </span>
          </p>
        ) : null}

        {sinGuardar ? (
          <p className="flex gap-2 text-slate-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            Tienes cambios sin guardar en esta página. Guarda la configuración antes de publicar el prompt.
          </p>
        ) : null}

        {estado.isLoading || guardado.isLoading ? (
          <p className="text-slate-500">Comprobando el prompt de BuilderBot…</p>
        ) : est?.actualizado ? (
          <p className="flex gap-2 text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {est.fuente === 'builderbot' ? 'BuilderBot tiene el prompt actual.' : 'El prompt no cambió desde la última vez que se publicó.'}
              {est.publicado ? ` Publicado el ${fecha(est.publicado.fecha)}${est.publicado.por ? ` por ${est.publicado.por}` : ''}.` : ''}
            </span>
          </p>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex gap-2 text-red-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {est?.actualizado === false
                  ? est.fuente === 'builderbot'
                    ? 'BuilderBot tiene un prompt distinto al del sistema.'
                    : 'Las áreas, pabellones o la configuración cambiaron desde la última publicación.'
                  : 'Todavía no se ha registrado ninguna publicación del prompt.'}{' '}
                {est?.conexion ? '' : 'Cópialo, pégalo en el asistente de IA de BuilderBot y marca que lo actualizaste.'}
              </span>
            </p>
            {canEdit && guardado.data ? (
              est?.conexion ? (
                <Button onClick={() => publicar('api')} disabled={publicando}>
                  {publicando ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  Actualizar en BuilderBot
                </Button>
              ) : (
                <Button variant="secondary" onClick={() => publicar('manual')} disabled={publicando}>
                  <Check className="h-4 w-4" />
                  Ya lo pegué en BuilderBot
                </Button>
              )
            ) : null}
          </div>
        )}
        {est?.error ? <p className="text-xs text-slate-500">No se pudo leer el prompt de BuilderBot: {est.error}</p> : null}
        {errorPublicar ? <p className="text-red-700">{errorPublicar}</p> : null}
        {est && !est.conexion ? (
          <p className="text-xs text-slate-500">
            Para que el sistema lea y actualice el prompt solo, configura <code>BUILDERBOT_ASSISTANT_ID</code> en el servidor
            (el ID del nodo del asistente de IA en BuilderBot).
          </p>
        ) : null}
      </div>

      <ol className="divide-y divide-slate-200">
        {segmentos.map((s, i) => {
          const open = abierto === s.key;
          return (
            <li key={s.key}>
              <div className="flex items-center gap-3 px-5 py-3">
                <span className="w-6 shrink-0 text-right text-xs tabular-nums text-slate-400">{i + 1}</span>
                <button
                  type="button"
                  onClick={() => setAbierto(open ? null : s.key)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  aria-expanded={open}
                >
                  <span className="min-w-0">
                    <span className="block font-medium text-slate-900">{s.title}</span>
                    <span className="block truncate text-xs text-slate-500">{s.hint}</span>
                  </span>
                  <ChevronDown className={`ml-auto h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
                <CopyButton text={s.text} />
              </div>
              {open && (
                <pre className="mx-5 mb-4 max-h-80 overflow-auto whitespace-pre-wrap border border-slate-200 bg-slate-50 p-4 font-mono text-[13px] leading-relaxed text-slate-700">
                  {s.text}
                </pre>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
};

export default PromptBuilderBot;
