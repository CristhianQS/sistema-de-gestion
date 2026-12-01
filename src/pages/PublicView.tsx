import React, { Suspense, lazy, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, MapPin, Search, X } from 'lucide-react';
import { getSalonById } from '../services/database/pabellones.service';

// Los modales y el chatbot se descargan recién cuando hacen falta: la portada
// carga solo lo necesario para mostrarse.
const ModalLogin = lazy(() => import('../features/auth/components/ModalLogin'));
const ModalVerificarAlumno = lazy(() => import('../features/alumnos/components/ModalVerificarAlumno'));
const ModalFormularioArea = lazy(() => import('../features/areas/components/ModalFormularioArea'));
const StudentReportsModal = lazy(() => import('../features/alumnos/components/StudentReportsModal'));
const ChatbotAsistente = lazy(() => import('../features/chatbot/components/ChatbotAsistente'));
import { useAuth } from '../features/auth/context/AuthContext';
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

const FilaCargando = () => (
  <li className="flex animate-pulse flex-col gap-2 px-4 py-4">
    <span className="h-4 w-48 bg-slate-200" />
    <span className="h-3 w-80 max-w-full bg-slate-100" />
  </li>
);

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
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-white focus:px-3 focus:py-2">
        Ir al contenido
      </a>

      {/* ===================== Encabezado institucional ===================== */}
      <header className="border-t-4 border-accent bg-brand-900 text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <BrandLogo />
          <nav className="flex items-center gap-5 text-sm">
            <button onClick={() => openReports()} className="whitespace-nowrap font-semibold text-white underline-offset-4 hover:underline">
              <span className="sm:hidden">Mi reporte</span>
              <span className="hidden sm:inline">Consultar mi reporte</span>
            </button>
            <button
              onClick={() => setIsModalLoginOpen(true)}
              className="hidden text-brand-100 underline-offset-4 hover:text-white hover:underline sm:inline"
            >
              Acceso para personal
            </button>
          </nav>
        </div>
      </header>

      <main id="contenido" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-8 sm:px-6 sm:pt-10">
        <p className="text-sm text-slate-600">Campus Juliaca · Mesa de reportes</p>
        <h1 className="mt-1 max-w-3xl text-3xl font-semibold leading-tight text-slate-900 sm:text-[2.6rem]">
          Reportar un problema en el campus
        </h1>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-slate-700">
          Avisa a la oficina responsable sobre fallas en aulas, laboratorios, baños, internet o cualquier servicio del
          campus. Te damos un número de reporte para que sigas su avance.
        </p>

        {ubicacionInicial ? (
          <div className="mt-6 flex max-w-3xl items-start gap-3 border-l-4 border-brand-700 bg-white px-4 py-3">
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
            <p className="flex-1 text-[15px] text-slate-800">
              Reportando desde <strong>{ubicacionInicial.pabellon.nombre} · {ubicacionInicial.salon.nombre}</strong>. Elige el
              área del problema.
            </p>
            <button onClick={quitarSalonQr} className="p-1 text-slate-500 hover:text-slate-900" aria-label="Quitar ubicación">
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
          {/* ===================== Áreas ===================== */}
          <section aria-labelledby="titulo-areas">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-slate-900 pb-2">
              <h2 id="titulo-areas" className="text-xl font-semibold text-slate-900">
                Elige el área
              </h2>
              {!loading && !loadError ? (
                <span className="text-sm text-slate-600">{areas.length} áreas</span>
              ) : null}
            </div>

            <label className="mt-4 block">
              <span className="mb-1 block text-sm font-medium text-slate-800">Buscar por problema o área</span>
              <span className="relative block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Ej.: proyector, internet, limpieza"
                  className="w-full border border-slate-500 bg-white py-2.5 pl-9 pr-3 text-[15px] focus:border-brand-800 focus:outline-none focus:ring-2 focus:ring-brand-800/25"
                />
              </span>
            </label>

            {loadError ? (
              <p className="mt-6 border-l-4 border-red-700 bg-white px-4 py-3 text-[15px] text-red-900">
                No se pudieron cargar las áreas. Revisa tu conexión y recarga la página.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-300 border-y border-slate-300 bg-white">
                {loading
                  ? Array.from({ length: 6 }, (_, i) => <FilaCargando key={i} />)
                  : filteredAreas.map((area) => (
                      <li key={area.id}>
                        <button
                          onClick={() => handleAreaClick(area)}
                          className="group flex w-full items-center gap-4 px-4 py-4 text-left hover:bg-brand-50 focus-visible:bg-brand-50"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block text-[17px] font-semibold text-brand-900 underline-offset-4 group-hover:underline">
                              {area.name}
                            </span>
                            {area.description ? (
                              <span className="mt-0.5 block text-[15px] leading-snug text-slate-600">{area.description}</span>
                            ) : null}
                          </span>
                          <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-brand-900" />
                        </button>
                      </li>
                    ))}
                {!loading && filteredAreas.length === 0 ? (
                  <li className="px-4 py-6 text-[15px] text-slate-700">
                    Ninguna área coincide con «{search}». Prueba con otra palabra o usa el asistente de abajo a la derecha.
                  </li>
                ) : null}
              </ul>
            )}
          </section>

          {/* ===================== Columna lateral ===================== */}
          <aside className="space-y-8">
            <form onSubmit={openReports} className="border-t-4 border-brand-900 bg-white p-5">
              <h2 className="text-lg font-semibold text-slate-900">Consultar un reporte</h2>
              <p className="mt-1 text-[15px] text-slate-600">Mira si tu reporte fue recibido, está en proceso o ya se resolvió.</p>
              <label className="mt-4 block">
                <span className="mb-1 block text-sm font-medium text-slate-800">Código de estudiante</span>
                <input
                  inputMode="numeric"
                  value={reportCode}
                  onChange={(e) => setReportCode(e.target.value)}
                  placeholder="Ej.: 202012345"
                  className="w-full border border-slate-500 bg-white px-3 py-2 text-[15px] focus:border-brand-800 focus:outline-none focus:ring-2 focus:ring-brand-800/25"
                />
              </label>
              <button type="submit" className="mt-3 w-full bg-brand-900 px-4 py-2.5 text-[15px] font-semibold text-white hover:bg-brand-800">
                Consultar
              </button>
            </form>

            <section>
              <h2 className="border-b border-slate-300 pb-2 text-lg font-semibold text-slate-900">Cómo funciona</h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-[15px] text-slate-700 marker:font-semibold marker:text-slate-900">
                {STEPS.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </section>

            <section>
              <h2 className="border-b border-slate-300 pb-2 text-lg font-semibold text-slate-900">¿No sabes qué área elegir?</h2>
              <p className="mt-3 text-[15px] text-slate-700">
                Escríbele al asistente (botón abajo a la derecha): te pregunta qué pasó y elige el área por ti.
              </p>
            </section>
          </aside>
        </div>
      </main>

      <footer className="border-t border-slate-300 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Universidad Peruana Unión · Campus Juliaca</p>
          <button onClick={() => setIsModalLoginOpen(true)} className="text-left text-brand-900 underline underline-offset-4 sm:text-right">
            Acceso para personal
          </button>
        </div>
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
