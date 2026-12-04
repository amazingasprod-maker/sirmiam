import { macrosPortion } from '../../domain/nutrition';
import { equivalents } from '../../domain/semaine';
import type { Plat, Repas } from '../../domain/types';
import { changerPlat } from '../../state/actions';
import { PhotoPlat } from '../../ui/PhotoPlat';
import { Sheet } from '../../ui/Sheet';
import { toast } from '../../ui/toast';
import type { Contexte } from './SemainePage';

/** Remplacer le plat d'un repas. Le changement vaut pour tout le lot : les boîtes d'un lot sont identiques. */
export function ChangerSheet({ repas, c, plats, onClose }: { repas: Repas | null; c: Contexte; plats: Plat[]; onClose: () => void }) {
  const choix = repas ? equivalents(repas, c.semaine, plats, c.reglages, c.ing) : [];
  const actuel = repas?.platId ? c.plats.get(repas.platId) : undefined;
  return (
    <Sheet open={repas !== null} onClose={onClose} titre="Changer ce plat" plein>
      <p className="sheet__message">
        {actuel ? `À la place de « ${actuel.nom} ».` : 'Ce repas est libre.'} Le changement vaut pour toutes les boîtes du même lot.
      </p>
      {choix.length === 0 && <p className="sheet__message">Aucun autre plat disponible. Ajoute un de tes plats ou remets un plat retiré dans les réglages.</p>}
      {repas &&
        choix.map((p) => {
          const m = macrosPortion(p, c.ing, c.semaine.facteur).macros;
          return (
            <button
              key={p.id}
              type="button"
              className="choix-plat"
              onClick={() => {
                void changerPlat(c.semaine.id, repas, p).then(() => toast(`${p.court} remplace l'ancien plat.`));
                onClose();
              }}
            >
              <span className="v">
                <PhotoPlat plat={p} />
              </span>
              <span style={{ fontWeight: 600, lineHeight: 1.25 }}>{p.nom}</span>
              <span className="cap gris" style={{ textAlign: 'right' }}>
                {Math.round(m.prot)} g<br />
                {Math.round(m.kcal)} kcal
              </span>
            </button>
          );
        })}
    </Sheet>
  );
}
