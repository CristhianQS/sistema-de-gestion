import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Home, Menu, X } from 'lucide-react';
import { useAuth } from '../auth/context/AuthContext';
import { MODULES, MODULE_BY_KEY, type ModuleKey } from '../auth/modules';
import { MODULE_VIEWS } from './moduleRegistry';
import NotificationBell from '../notifications/components/NotificationBell';
import NotificationPermissionBanner from '../notifications/components/NotificationPermissionBanner';
import AvisoPromptBot from '../chatbot/components/AvisoPromptBot';
import { Spinner } from '../../components/ui';
import BrandLogo from '../../components/BrandLogo';
import UserMenu from './UserMenu';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `group flex items-center gap-3 rounded-[10px] px-2.5 py-2 text-[15px] ${
    isActive ? 'bg-tint font-semibold text-white' : 'text-slate-800 hover:bg-black/[0.04]'
  }`;

/** Color de sistema de iOS para el ícono de cada módulo */
const COLOR_MODULO: Record<string, string> = {
  inicio: 'text-ios-gray',
  reportes: 'text-ios-blue',
  areas: 'text-ios-orange',
  pabellones: 'text-ios-brown',
  alumnos: 'text-ios-indigo',
  docentes: 'text-ios-teal',
  chatbot: 'text-ios-purple',
  whatsapp: 'text-ios-green',
  usuarios: 'text-ios-gray',
};

/** Ícono de línea del módulo, en su color; blanco cuando el módulo está seleccionado */
const IconoModulo = ({ icon: Icon, clave }: { icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; clave: string }) => (
  <Icon
    className={`h-[18px] w-[18px] shrink-0 ${COLOR_MODULO[clave] ?? 'text-ios-blue'} group-aria-[current=page]:text-white`}
    strokeWidth={1.75}
  />
);

/** Panel: barra lateral con los módulos permitidos y el contenido a la derecha */
const AdminLayout: React.FC = () => {
  const { user, can, loading } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const visibleModules = MODULES.filter((m) => can(m.key));
  const moduleKey = pathname.split('/')[2] as ModuleKey | undefined;
  const current = moduleKey ? MODULE_BY_KEY.get(moduleKey) : undefined;
  const veBot = can('chatbot') || can('whatsapp');

  const sidebar = (
    <nav className="glass-light flex h-full flex-col !rounded-[24px]" aria-label="Módulos">
      <div className="px-4 pb-3 pt-4">
        <BrandLogo />
      </div>
      <div className="flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-3">
        <NavLink to="/admin" end className={navClass} onClick={() => setMenuOpen(false)}>
          <IconoModulo icon={Home} clave="inicio" /> Inicio
        </NavLink>
        <p className="px-2 pb-1 pt-4 text-[13px] font-semibold text-ios-label2">Módulos</p>
        {visibleModules.map((m) => (
          <NavLink key={m.key} to={`/admin/${m.key}`} className={navClass} onClick={() => setMenuOpen(false)}>
            <IconoModulo icon={MODULE_VIEWS[m.key].icon} clave={m.key} /> {m.label}
          </NavLink>
        ))}
      </div>
      <p className="px-4 pb-4 text-[13px] text-ios-label2">Campus Juliaca</p>
    </nav>
  );

  return (
    <div className="min-h-screen bg-paper">
      {/* Barra lateral fija en escritorio */}
      <aside className="fixed inset-y-3 left-3 hidden w-60 lg:block">{sidebar}</aside>

      {/* Menú deslizable en móvil */}
      {menuOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMenuOpen(false)} />
          <aside className="relative h-full w-64 p-3">{sidebar}</aside>
        </div>
      ) : null}

      <div className="lg:pl-[16.5rem]">
        <div className="sticky top-3 z-30 px-3 sm:px-4">
        <header className="glass-bar flex h-14 items-center gap-3 rounded-[22px] px-3 sm:px-4">
          <button
            className="rounded-full p-2 text-tint hover:bg-tint-soft lg:hidden"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          {/* Dónde estás */}
          <div className="min-w-0 truncate text-sm">
            <span className="text-ios-label2">Panel</span>
            <span className="mx-2 text-[#c4c4c7]">/</span>
            <span className="font-semibold text-slate-900">{current?.label ?? 'Inicio'}</span>
          </div>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            {user?.email ? <NotificationBell userEmail={user.email} /> : null}
            <div className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />
            <UserMenu />
          </div>
        </header>
        </div>
        {veBot ? <div className="px-3 pt-3 sm:px-4"><AvisoPromptBot /></div> : null}
        <NotificationPermissionBanner />
        <main className="mx-auto max-w-[90rem] px-4 py-6 sm:px-6">{loading ? <Spinner /> : <Outlet />}</main>
      </div>
    </div>
  );
};

export default AdminLayout;
