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
    <div role="status" className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 sm:px-6">
      <div className="mx-auto flex max-w-[90rem] flex-wrap items-center gap-x-3 gap-y-1">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span className="font-medium">
          {desactualizado
            ? 'El prompt del bot de WhatsApp está desactualizado.'
            : `Las reglas del bot nombran áreas que no están en el sistema: ${faltantes.join(', ')}.`}
        </span>
        <span className="text-amber-800">
          {desactualizado ? 'El bot no conoce los últimos cambios de áreas, pabellones o configuración.' : ''}
        </span>
        <Link to="/admin/chatbot" className="ml-auto font-semibold underline underline-offset-2 hover:text-amber-950">
          Revisar y actualizar
        </Link>
      </div>
    </div>
  );
};

export default AvisoPromptBot;
