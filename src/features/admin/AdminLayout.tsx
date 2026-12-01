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
  `flex items-center gap-3 border-l-[3px] px-4 py-2 text-sm ${
    isActive
      ? 'border-accent bg-white/10 font-semibold text-white'
      : 'border-transparent text-brand-100 hover:bg-white/5 hover:text-white'
  }`;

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
    <nav className="flex h-full flex-col bg-brand-950" aria-label="Módulos">
      <div className="border-b border-white/10 px-4 py-4">
        <BrandLogo />
      </div>
      <div className="flex-1 overflow-y-auto py-3">
        <NavLink to="/admin" end className={navClass} onClick={() => setMenuOpen(false)}>
          <Home className="h-4 w-4" /> Inicio
        </NavLink>
        <p className="mb-1 mt-4 px-4 text-[11px] font-semibold uppercase tracking-wider text-brand-300">Módulos</p>
        {visibleModules.map((m) => {
          const Icon = MODULE_VIEWS[m.key].icon;
          return (
            <NavLink key={m.key} to={`/admin/${m.key}`} className={navClass} onClick={() => setMenuOpen(false)}>
              <Icon className="h-4 w-4" /> {m.label}
            </NavLink>
          );
        })}
      </div>
      <p className="border-t border-white/10 px-4 py-3 text-xs text-brand-300">Campus Juliaca</p>
    </nav>
  );

  return (
    <div className="min-h-screen bg-paper">
      {/* Barra lateral fija en escritorio */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 lg:block">{sidebar}</aside>

      {/* Menú deslizable en móvil */}
      {menuOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMenuOpen(false)} />
          <aside className="relative h-full w-64">{sidebar}</aside>
        </div>
      ) : null}

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-300 bg-white px-3 sm:px-6">
          <button
            className="p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          {/* Dónde estás */}
          <div className="min-w-0 truncate text-sm">
            <span className="text-slate-500">Panel</span>
            <span className="mx-2 text-slate-300">/</span>
            <span className="font-semibold text-slate-900">{current?.label ?? 'Inicio'}</span>
          </div>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            {user?.email ? <NotificationBell userEmail={user.email} /> : null}
            <div className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />
            <UserMenu />
          </div>
        </header>
        {veBot ? <AvisoPromptBot /> : null}
        <NotificationPermissionBanner />
        <main className="mx-auto max-w-[90rem] px-4 py-6 sm:px-6">{loading ? <Spinner /> : <Outlet />}</main>
      </div>
    </div>
  );
};

export default AdminLayout;
