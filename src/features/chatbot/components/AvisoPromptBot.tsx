import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useEstadoPrompt } from '../promptActual';

/**
 * Aviso en todo el panel cuando el prompt de BuilderBot no coincide con los datos del sistema
 * (se cambió un área, un pabellón o la configuración del chatbot y no se volvió a publicar).
 */
const AvisoPromptBot: React.FC = () => {
  const { prompt, estado } = useEstadoPrompt();
  const faltantes = prompt.data?.faltantes ?? [];
  const desactualizado = estado.data && estado.data.actualizado !== true;
  if (!desactualizado && faltantes.length === 0) return null;

  return (
    <div role="status" className="ios-card px-4 py-3 text-sm text-slate-800">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <AlertTriangle className="h-5 w-5 shrink-0 text-ios-orange" strokeWidth={1.75} />
        <span className="font-medium">
          {desactualizado
            ? 'El prompt del bot de WhatsApp está desactualizado.'
            : `Las reglas del bot nombran áreas que no están en el sistema: ${faltantes.join(', ')}.`}
        </span>
        <span className="text-ios-label2">
          {desactualizado ? 'El bot no conoce los últimos cambios de áreas, pabellones o configuración.' : ''}
        </span>
        <Link to="/admin/chatbot" className="ml-auto rounded-full bg-tint px-3.5 py-1.5 font-semibold text-white hover:bg-tint-hover">
          Revisar y actualizar
        </Link>
      </div>
    </div>
  );
};

export default AvisoPromptBot;
