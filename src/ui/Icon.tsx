import type { ReactNode } from 'react';

// Un seul jeu d'icônes, dessiné pour l'app : grille 24, trait 1,6, bouts ronds.
const TRACES: Record<string, ReactNode> = {
  semaine: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  courses: (
    <>
      <path d="M4 9.5h16l-1.4 8.8a2 2 0 0 1-2 1.7H7.4a2 2 0 0 1-2-1.7L4 9.5z" />
      <path d="M8.5 9.5 12 4l3.5 5.5" />
    </>
  ),
  cuisine: (
    <>
      <path d="M5.5 10.5h13V16a4 4 0 0 1-4 4h-5a4 4 0 0 1-4-4v-5.5z" />
      <path d="M3 10.5h18M9.5 7c0-1.2 1-1.3 1-2.5M13.5 7c0-1.2 1-1.3 1-2.5" />
    </>
  ),
  reglages: (
    <>
      <path d="M4 7.5h9M19 7.5h1M4 16.5h1M11 16.5h9" />
      <circle cx="16" cy="7.5" r="2.5" />
      <circle cx="8" cy="16.5" r="2.5" />
    </>
  ),
  fleche: <path d="M5 12h14M13 6l6 6-6 6" />,
  retour: <path d="M19 12H5M11 6l-6 6 6 6" />,
  ok: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  fermer: <path d="M6 6l12 12M18 6 6 18" />,
  pause: <path d="M9 6v12M15 6v12" />,
  lecture: <path d="M8 5.5v13l10.5-6.5z" />,
  photo: (
    <>
      <path d="M4 8.5h3l1.5-2.5h7L17 8.5h3V19H4z" />
      <circle cx="12" cy="13.5" r="3.2" />
    </>
  ),
};

export function Icon({ name }: { name: string }) {
  return (
    <svg className="icone" viewBox="0 0 24 24" aria-hidden="true">
      {TRACES[name]}
    </svg>
  );
}
