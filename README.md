# Sistema de Gestión de Reportes — UPeU Juliaca

Página web del sistema: alumnos y docentes reportan incidencias, y el panel de
administración las atiende. Los datos viven en **MySQL** y los sirve la API del
proyecto hermano **`backend`** (inicio de sesión, imágenes, cambios en vivo y WhatsApp).

```
upeu/
├── backend/              API + MySQL (y en el servidor, también sirve esta página)
└── sistema-de-gestion/   este proyecto (React + Vite)
```

## Funciones

- **Vista pública** (`/`): verificar alumno o docente, enviar reportes con fotos,
  consultar "mis reportes", código QR por salón y chatbot de ayuda.
- **Panel** (`/admin`): reportes, áreas y sus formularios, pabellones y salones,
  alumnos y docentes (importación desde Excel), mensajes de WhatsApp,
  configuración del chatbot, y usuarios con permisos por módulo y área.
- **Roles**: `super_admin` (todo, incluidos usuarios y permisos) y `admin`
  (solo los módulos y áreas que le asigne el super admin).

## Para trabajar

Primero enciende MySQL y la API (ver `backend/README.md`). Luego:

```bash
npm install
npm run dev        # http://localhost:5173
```

En desarrollo, Vite pasa `/api`, `/uploads` y `/realtime` a la API en `http://localhost:3001`,
así que no hace falta configurar nada. Variables opcionales en `.env.example`.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compila la página en `dist/` (la API la sirve en producción) |
| `npm run lint` | Revisión de estilo |
| `npm test` | Pruebas (Vitest) |

## Estructura

| Ruta | Contenido |
|---|---|
| `src/lib/api.ts` | Cliente de la API: `api.from('tabla').select()…`, imágenes y cambios en vivo |
| `src/lib/sesion.ts` | Token de la sesión del panel |
| `src/services/database/` | Acceso a datos por tabla |
| `src/features/` | Pantallas por módulo (reportes, áreas, pabellones, alumnos, docentes, chatbot, WhatsApp, usuarios) |
| `src/pages/PublicView.tsx` | Vista pública |
| `src/components/` | Componentes compartidos |

## Subir a un servidor

Se despliega junto con la API: ver **"Subir a un servidor"** en `backend/README.md`.
