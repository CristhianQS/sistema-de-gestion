import React, { Suspense, lazy, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  Headset,
  Laptop,
  MapPin,
  Monitor,
  Network,
  Projector,
  Search,
  Server,
  ShieldCheck,
  SprayCan,
  Stethoscope,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { getSalonById } from '../services/database/pabellones.service';

// Los modales y el chatbot se descargan recién cuando hacen falta: la portada
// carga solo lo necesario para mostrarse.
const ModalLogin = lazy(() => import('../features/auth/components/ModalLogin'));
const ModalVerificarAlumno = lazy(() => import('../features/alumnos/components/ModalVerificarAlumno'));
const ModalFormularioArea = lazy(() => import('../features/areas/components/ModalFormularioArea'));
const StudentReportsModal = lazy(() => import('../features/alumnos/components/StudentReportsModal'));
const ChatbotAsistente = lazy(() => import('../features/chatbot/components/ChatbotAsistente'));
import { AVISO_SESION_VENCIDA, useAuth } from '../features/auth/context/AuthContext';
import type { Area, DataAlumno } from '../lib/api';
import type { Docente } from '../services/database/docentes.service';
import { getAllAreasUnpaginated } from '../services/database/areas.service';
import BrandLogo from '../components/BrandLogo';

// Usuario verificado (alumno o docente)
interface VerifiedUser {
  data: DataAlumno | Docente;
  tipo: 'alumno' | 'docente';
}

const STEPS = [
  'Elige el área que se encarga del problema.',
  'Verifícate con tu DNI o código de estudiante.',
  'Describe qué pasó y dónde. Recibirás un número de reporte.',
];

/** Quita tildes y pasa a minúsculas para que la búsqueda sea tolerante */
const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const TarjetaCargando = () => (
  <li className="ios-card flex h-[5.5rem] animate-pulse items-center gap-4 px-4">
    <span className="h-6 w-6 shrink-0 rounded-full bg-slate-200" />
    <span className="flex-1 space-y-2">
      <span className="block h-4 w-40 rounded-full bg-slate-200" />
      <span className="block h-3 w-56 max-w-full rounded-full bg-slate-100" />
    </span>
  </li>
);

/** Ícono de línea y color de sistema de iOS según el nombre del área */
const ICONOS: [RegExp, LucideIcon, string][] = [
  [/acad[eé]mic/i, GraduationCap, 'text-ios-indigo'],
  [/m[eé]dic/i, Stethoscope, 'text-ios-red'],
  [/seguridad|salud/i, ShieldCheck, 'text-ios-pink'],
  [/infraestructura ti|redes?\b/i, Network, 'text-ios-teal'],
  [/laboratorio/i, Monitor, 'text-ios-blue'],
  [/limpieza/i, SprayCan, 'text-ios-green'],
  [/mantenimiento/i, Wrench, 'text-ios-orange'],
  [/mesa de servicio/i, Headset, 'text-ios-cyan'],
  [/plataforma|aprendizaje/i, Laptop, 'text-ios-purple'],
  [/soporte/i, Projector, 'text-ios-mint'],
  [/\bdti\b|tecnolog/i, Server, 'text-ios-gray'],
];
const iconoDe = (nombre: string): [LucideIcon, string] => {
  const m = ICONOS.find(([re]) => re.test(nombre));
  return m ? [m[1], m[2]] : [Building2, 'text-ios-blue'];
};

const BUSQUEDAS_FRECUENTES = ['proyector', 'wifi', 'carpetas', 'limpieza', 'contraseña'];

const PublicView: React.FC = () => {
  const [isModalLoginOpen, setIsModalLoginOpen] = useState(false);
  const [isModalVerificarOpen, setIsModalVerificarOpen] = useState(false);
  const [isModalFormularioOpen, setIsModalFormularioOpen] = useState(false);
  const [isReportsModalOpen, setIsReportsModalOpen] = useState(false);
  const [reportCode, setReportCode] = useState('');
  const [selectedArea, setSelectedArea] = useState<Area | null>(null);
  const [verifiedUser, setVerifiedUser] = useState<VerifiedUser | null>(null);
  const [areas, setAreas] = useState<Area[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const { user } = useAuth();
  // Si se llegó aquí porque la sesión del panel venció, se avisa (una sola vez)
  const [sesionVencida, setSesionVencida] = useState(() => {
    try {
      const v = sessionStorage.getItem(AVISO_SESION_VENCIDA) === '1';
      sessionStorage.removeItem(AVISO_SESION_VENCIDA);
      return v;
    } catch {
      return false;
    }
  });
  const navigate = useNavigate();

  // QR del salón: /?salon=ID abre la portada con la ubicación ya elegida
  const [salonQrId, setSalonQrId] = useState<number | null>(() => {
    const id = Number(new URLSearchParams(window.location.search).get('salon'));
    return Number.isInteger(id) && id > 0 ? id : null;
  });
  const { data: salonQr } = useQuery({
    queryKey: ['salon', salonQrId],
    queryFn: () => getSalonById(salonQrId!),
    enabled: salonQrId != null,
    staleTime: 10 * 60 * 1000,
  });
  const quitarSalonQr = () => {
    setSalonQrId(null);
    window.history.replaceState(null, '', window.location.pathname);
  };
  const ubicacionInicial =
    salonQrId != null && salonQr?.pabellon
      ? {
          pabellon: { id: salonQr.pabellon.id, nombre: salonQr.pabellon.nombre, descripcion: null, imagen_url: null },
          salon: { id: salonQr.id, pabellon_id: salonQr.pabellon_id, nombre: salonQr.nombre, capacidad: null, descripcion: null },
        }
      : null;

  useEffect(() => {
    getAllAreasUnpaginated()
      .then(setAreas)
      .catch((error) => {
        console.error('Error al cargar áreas:', error);
        setLoadError(true);
      })
      .finally(() => setLoading(false));
  }, []);

  // Con sesión iniciada, ir al panel (cada usuario ve solo sus módulos)
  useEffect(() => {
    if (user) navigate('/admin', { replace: true });
  }, [user, navigate]);

  const filteredAreas = useMemo(() => {
    const q = normalize(deferredSearch.trim());
    if (!q) return areas;
    return areas.filter((a) => normalize(`${a.name} ${a.description ?? ''}`).includes(q));
  }, [areas, deferredSearch]);

  const handleAreaClick = (area: Area) => {
    setSelectedArea(area);
    setIsModalVerificarOpen(true);
  };

  const handleUserVerified = (verified: VerifiedUser) => {
    setVerifiedUser(verified);
    setIsModalVerificarOpen(false);
    setIsModalFormularioOpen(true);
  };

  const handleCloseFormulario = () => {
    setIsModalFormularioOpen(false);
    setSelectedArea(null);
    setVerifiedUser(null);
  };

  const openReports = (e?: React.FormEvent) => {
    e?.preventDefault();
    setIsReportsModalOpen(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
        Ir al contenido
      </a>

      {/* ===================== Barra flotante de vidrio (Liquid Glass) ===================== */}
      <div className="sticky top-3 z-30 px-3 sm:px-6">
        <header className="glass-bar mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 rounded-[22px] pl-3 pr-2">
          <BrandLogo />
          <nav className="flex items-center gap-1.5">
            <button
              onClick={() => openReports()}
              className="whitespace-nowrap rounded-full px-3.5 py-2 text-[15px] font-semibold text-tint hover:bg-tint-soft"
            >
              <span className="sm:hidden">Mi reporte</span>
              <span className="hidden sm:inline">Consultar mi reporte</span>
            </button>
            <button
              onClick={() => setIsModalLoginOpen(true)}
              className="hidden whitespace-nowrap rounded-full bg-tint px-4 py-2 text-[15px] font-semibold text-white hover:bg-tint-hover sm:inline"
            >
              Acceso personal
            </button>
          </nav>
        </header>
      </div>

      <main id="contenido" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 sm:px-6">
        {sesionVencida ? (
          <div role="status" className="ios-card mt-6 flex flex-wrap items-center gap-3 px-5 py-3.5 text-[15px] text-slate-800">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-ios-orange" />
            <span className="flex-1">Tu sesión del panel venció. Vuelve a iniciar sesión para seguir trabajando.</span>
            <button
              onClick={() => {
                setSesionVencida(false);
                setIsModalLoginOpen(true);
              }}
              className="font-semibold text-tint"
            >
              Iniciar sesión
            </button>
          </div>
        ) : null}

        {/* ===================== Título grande y búsqueda ===================== */}
        <section className="pt-10 sm:pt-14">
          <p className="text-[15px] font-semibold text-tint">Mesa de reportes · Campus Juliaca</p>
          <h1 className="mt-2 max-w-3xl text-[2.4rem] font-bold leading-[1.08] tracking-tight text-slate-900 sm:text-[3.4rem]">
            ¿Qué problema quieres reportar?
          </h1>
          <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-ios-label2">
            Cuéntanos qué falla en el campus y lo enviamos al área responsable. Recibirás un número para seguir tu reporte.
          </p>

          <label className="relative mt-8 block max-w-2xl">
            <span className="sr-only">Buscar por problema o área</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ios-gray" strokeWidth={1.75} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar: proyector, internet, baño…"
              className="ios-field w-full rounded-2xl border-0 py-3.5 pl-12 pr-4 text-[17px] text-slate-900 placeholder:text-ios-gray focus:bg-white focus:outline-none focus:ring-2 focus:ring-tint/40"
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            {BUSQUEDAS_FRECUENTES.map((b) => (
              <button
                key={b}
                onClick={() => setSearch(b)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  search === b ? 'bg-tint text-white' : 'bg-white text-slate-700 shadow-[0_0_0_0.5px_rgb(0_0_0/0.08)] hover:bg-slate-50'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </section>

        {ubicacionInicial ? (
          <div className="ios-card mt-8 flex items-center gap-3 px-4 py-3">
            <MapPin className="h-5 w-5 shrink-0 text-tint" strokeWidth={1.5} />
            <p className="flex-1 text-[15px] text-slate-800">
              Reportando desde <strong>{ubicacionInicial.pabellon.nombre} · {ubicacionInicial.salon.nombre}</strong>. Elige el
              área del problema.
            </p>
            <button onClick={quitarSalonQr} className="rounded-full bg-ios-fill p-1.5 text-ios-gray hover:text-slate-700" aria-label="Quitar ubicación">
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {/* ===================== Áreas ===================== */}
        <section aria-labelledby="titulo-areas" className="mt-12">
          <div className="flex items-end justify-between gap-3 px-1">
            <h2 id="titulo-areas" className="text-[1.5rem] font-bold text-slate-900">
              {search.trim() ? `Resultados para «${search.trim()}»` : 'Áreas'}
            </h2>
            {search.trim() ? (
              <button onClick={() => setSearch('')} className="text-[15px] font-semibold text-tint">
                Ver todas
              </button>
            ) : (
              !loading && !loadError ? <span className="text-[15px] text-ios-label2">{areas.length} áreas</span> : null
            )}
          </div>

          {loadError ? (
            <p className="ios-card mt-4 px-5 py-4 text-[15px] text-ios-red">
              No se pudieron cargar las áreas. Revisa tu conexión y recarga la página.
            </p>
          ) : (
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {loading
                ? Array.from({ length: 6 }, (_, i) => <TarjetaCargando key={i} />)
                : filteredAreas.map((area) => {
                    const [Icono, color] = iconoDe(area.name);
                    return (
                      <li key={area.id}>
                        <button
                          onClick={() => handleAreaClick(area)}
                          className="ios-card group flex h-full w-full items-center gap-4 px-4 py-4 text-left transition-transform hover:bg-white active:scale-[0.985]"
                        >
                          <Icono className={`h-6 w-6 shrink-0 ${color}`} strokeWidth={1.5} />
                          <span className="min-w-0 flex-1">
                            <span className="block text-[17px] font-semibold text-slate-900">{area.name}</span>
                            {area.description ? (
                              <span className="mt-0.5 line-clamp-2 text-[15px] leading-snug text-ios-label2">{area.description}</span>
                            ) : null}
                          </span>
                          <ChevronRight className="h-5 w-5 shrink-0 text-[#c4c4c7] transition-colors group-hover:text-ios-gray" />
                        </button>
                      </li>
                    );
                  })}
              {!loading && filteredAreas.length === 0 ? (
                <li className="ios-card px-5 py-8 text-center text-[15px] text-ios-label2 md:col-span-2">
                  Ninguna área coincide con «{search}». Prueba con otra palabra o pregúntale al asistente (abajo a la derecha).
                </li>
              ) : null}
            </ul>
          )}
        </section>

        {/* ===================== Seguimiento y pasos ===================== */}
        <section className="mt-12 grid gap-6 md:grid-cols-2">
          <form onSubmit={openReports} className="ios-card p-6">
            <ClipboardCheck className="h-6 w-6 text-tint" strokeWidth={1.5} />
            <h2 className="mt-3 text-[1.25rem] font-bold text-slate-900">Consulta tu reporte</h2>
            <p className="mt-1 text-[15px] text-ios-label2">Mira si fue recibido, está en proceso o ya se resolvió.</p>
            <label className="mt-5 block">
              <span className="sr-only">Código de estudiante</span>
              <input
                inputMode="numeric"
                value={reportCode}
                onChange={(e) => setReportCode(e.target.value)}
                placeholder="Código de estudiante"
                className="ios-field w-full border-0 px-4 py-3 text-[17px] placeholder:text-ios-gray focus:bg-white focus:outline-none focus:ring-2 focus:ring-tint/40"
              />
            </label>
            <button type="submit" className="mt-3 w-full rounded-full bg-tint px-4 py-3 text-[17px] font-semibold text-white hover:bg-tint-hover">
              Consultar
            </button>
          </form>

          <div>
            <h2 className="px-1 text-[1.25rem] font-bold text-slate-900">Cómo funciona</h2>
            <ol className="ios-card mt-3 overflow-hidden">
              {STEPS.map((paso, i) => (
                <li key={paso} className="flex items-center gap-4 px-4">
                  <span className="w-5 shrink-0 text-center text-[15px] font-semibold tabular-nums text-ios-gray">{i + 1}</span>
                  <span className={`flex-1 py-4 text-[15px] leading-snug text-slate-800 ${i < STEPS.length - 1 ? 'border-b-[0.5px] border-ios-separator' : ''}`}>
                    {paso}
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-3 px-1 text-[13px] text-ios-label2">
              ¿No sabes qué área elegir? El asistente (abajo a la derecha) te pregunta qué pasó y la elige por ti.
            </p>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-5 pb-10 pt-4 text-[13px] text-ios-label2 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <p>Universidad Peruana Unión · Campus Juliaca</p>
        <button onClick={() => setIsModalLoginOpen(true)} className="text-left font-semibold text-tint sm:text-right">
          Acceso para personal
        </button>
      </footer>

      {/* Modales (se montan solo al abrirse) */}
      <Suspense fallback={null}>
      {isModalLoginOpen && <ModalLogin isOpen onClose={() => setIsModalLoginOpen(false)} />}

      {selectedArea && isModalVerificarOpen && (
        <ModalVerificarAlumno
          isOpen={isModalVerificarOpen}
          onClose={() => {
            setIsModalVerificarOpen(false);
            setSelectedArea(null);
          }}
          onVerified={handleUserVerified}
          areaName={selectedArea.name}
        />
      )}

      {selectedArea && verifiedUser && isModalFormularioOpen && (
        <ModalFormularioArea
          isOpen={isModalFormularioOpen}
          onClose={handleCloseFormulario}
          areaId={selectedArea.id}
          areaName={selectedArea.name}
          verifiedUser={verifiedUser}
          ubicacionInicial={ubicacionInicial}
        />
      )}

      {isReportsModalOpen && (
        <StudentReportsModal
          isOpen
          initialCode={reportCode}
          onClose={() => {
            setIsReportsModalOpen(false);
            setReportCode('');
          }}
        />
      )}
      </Suspense>

      {/* Boundary propio: abrir un modal no oculta el chatbot mientras carga */}
      <Suspense fallback={null}>
        <ChatbotAsistente />
      </Suspense>
    </div>
  );
};

export default PublicView;
