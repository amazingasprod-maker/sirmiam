import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { Router } from 'wouter';
import { App } from './App';
import { completerCatalogue } from './db/schema';
import './styles/tokens.css';
import './styles/app.css';

// mise à jour silencieuse : la nouvelle version est prise au prochain lancement
registerSW({ immediate: true });

// Chemin de base : `/` en local, `/sirmiam/` sur GitHub Pages. Les routes de
// l'app restent écrites depuis la racine, wouter ajoute la base.
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// une nouvelle version de l'app peut apporter des plats ou des ingrédients
void completerCatalogue().catch((e) => console.error('Catalogue non complété', e));

// Demande au navigateur de ne pas vider les données quand le téléphone manque de place.
void navigator.storage?.persisted?.().then((deja) => {
  if (!deja) void navigator.storage.persist?.();
});

// Lien « ?liste=a|b|c » : la liste attend dans la session, l'écran Courses l'ajoute.
const liste = new URLSearchParams(location.search).get('liste');
if (liste) {
  sessionStorage.setItem('liste', liste);
  history.replaceState(null, '', location.pathname);
}

createRoot(document.getElementById('racine')!).render(
  <Router base={BASE}>
    <App />
  </Router>,
);
