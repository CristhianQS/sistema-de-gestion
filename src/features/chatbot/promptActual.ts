/**
 * Prompt actual del asistente de WhatsApp, armado con los datos guardados del sistema
 * (configuración del chatbot, áreas visibles en el bot y pabellones con sus aulas), y
 * su estado frente a BuilderBot: ¿lo que tiene el bot es igual a lo que dice el sistema?
 */
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { loadChatbotConfig } from '../../services/database/chatbot-config.service';
import { getAllPabellones, getAllSalones } from '../../services/database/pabellones.service';
import { chatbotConfig, type ChatbotConfig } from './config/chatbotPrompts';
import {
  areasFaltantesEnReglas,
  buildBuilderBotSegments,
  joinSegments,
  type AreaBot,
  type UbicacionCampus,
} from './config/builderbotPrompt';

/** Configuración guardada sobre los valores por defecto (conserva las funciones de mensajes) */
export function mezclarConfig(guardada: Partial<ChatbotConfig> | null): ChatbotConfig {
  if (!guardada) return chatbotConfig;
  return {
    ...chatbotConfig,
    mensajes: { ...chatbotConfig.mensajes, ...guardada.mensajes },
    solicitudes: { ...chatbotConfig.solicitudes, ...guardada.solicitudes },
    confirmaciones: { ...chatbotConfig.confirmaciones, ...guardada.confirmaciones },
    validacion: guardada.validacion || chatbotConfig.validacion,
    sistemPrompts: guardada.sistemPrompts || chatbotConfig.sistemPrompts,
  };
}

export async function cargarUbicaciones(): Promise<UbicacionCampus[]> {
  const [pabellones, salones] = await Promise.all([getAllPabellones(), getAllSalones()]);
  return pabellones.map((p) => ({
    pabellon: p.nombre,
    aulas: salones.filter((s) => s.pabellon_id === p.id).map((s) => s.nombre),
  }));
}

export async function cargarAreasBot(): Promise<AreaBot[]> {
  const { data, error } = await api.from('areas').select('name, description, instrucciones_bot, en_bot').order('name');
  if (error) throw error;
  return (data ?? [])
    .filter((a) => a.en_bot !== false)
    .map((a) => ({ nombre: a.name, descripcion: a.description ?? '', instrucciones: a.instrucciones_bot ?? '' }));
}

export interface PromptActual {
  texto: string;
  areas: AreaBot[];
  /** Áreas que las reglas nombran pero no están visibles en el bot */
  faltantes: string[];
}

export async function cargarPromptActual(): Promise<PromptActual> {
  const [config, areas, ubicaciones] = await Promise.all([
    loadChatbotConfig().then((g) => mezclarConfig(g as Partial<ChatbotConfig> | null)),
    cargarAreasBot(),
    cargarUbicaciones(),
  ]);
  return {
    texto: joinSegments(buildBuilderBotSegments(config, ubicaciones, areas)),
    areas,
    faltantes: areasFaltantesEnReglas(areas),
  };
}

export interface EstadoPrompt {
  /** El servidor puede leer y escribir el prompt en BuilderBot */
  conexion: boolean;
  /** builderbot = se comparó con el prompt real; registro = con la última copia registrada */
  fuente: 'builderbot' | 'registro';
  /** null = nunca se registró una publicación */
  actualizado: boolean | null;
  publicado: { fecha: string; por: string | null; modo: 'api' | 'manual' } | null;
  error?: string;
}

export async function consultarEstado(prompt: string): Promise<EstadoPrompt> {
  const { data, error } = await api.llamar('whatsapp/prompt/estado', { prompt });
  if (error) throw error;
  return data as EstadoPrompt;
}

export async function publicarPrompt(prompt: string, modo: 'api' | 'manual') {
  const { data, error } = await api.llamar('whatsapp/prompt/publicar', { prompt, modo });
  if (error) throw error;
  return data;
}

/** Prompt actual + estado frente a BuilderBot. Se revisa cada 2 min y al volver a la pestaña. */
export function useEstadoPrompt(habilitado = true) {
  const prompt = useQuery({
    queryKey: ['prompt-actual'],
    queryFn: cargarPromptActual,
    enabled: habilitado,
    refetchInterval: 120_000,
    refetchOnWindowFocus: true,
  });
  const estado = useQuery({
    queryKey: ['prompt-estado', prompt.data?.texto],
    queryFn: () => consultarEstado(prompt.data!.texto),
    enabled: habilitado && !!prompt.data,
    refetchInterval: 120_000,
    refetchOnWindowFocus: true,
  });
  return { prompt, estado };
}
