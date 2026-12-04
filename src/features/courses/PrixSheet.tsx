import { useEffect, useState } from 'react';
import type { Article } from '../../domain/courses';
import { fmtNombre, lireDecimal } from '../../domain/format';
import type { Prix } from '../../domain/types';
import { basculerDejaLa, enregistrerPrix, supprimerPrix } from '../../state/actions';
import { Sheet } from '../../ui/Sheet';
import { toast } from '../../ui/toast';

const UNITE = { g: 'grammes', ml: 'millilitres', piece: 'pièces' } as const;

/** Le prix d'un paquet, saisi une fois. L'app le retient et compte ensuite en paquets entiers. */
export function PrixSheet({ article, prix, dejaLa, semaineId, onClose }: { article: Article | null; prix: Prix | undefined; dejaLa: boolean; semaineId: string; onClose: () => void }) {
  const [montant, setMontant] = useState('');
  const [paquet, setPaquet] = useState('');

  useEffect(() => {
    if (!article) return;
    setMontant(prix ? fmtNombre(prix.prix) : '');
    setPaquet(prix ? fmtNombre(prix.quantite) : article.unite === 'piece' ? '1' : '');
  }, [article, prix]);

  const m = lireDecimal(montant);
  const q = lireDecimal(paquet);
  const valide = m !== null && q !== null && q > 0;

  return (
    <Sheet open={article !== null} onClose={onClose} titre={article?.nom ?? ''}>
      {article && (
        <div className="pile">
          <div className="deux">
            <label className="champ">
              <span className="cap">Prix payé, en euros</span>
              <input type="text" inputMode="decimal" enterKeyHint="next" autoComplete="off" value={montant} onChange={(e) => setMontant(e.currentTarget.value)} placeholder="2,49" />
            </label>
            <label className="champ">
              <span className="cap">Pour combien de {UNITE[article.unite]}</span>
              <input type="text" inputMode="decimal" enterKeyHint="done" autoComplete="off" value={paquet} onChange={(e) => setPaquet(e.currentTarget.value)} placeholder={article.unite === 'piece' ? '6' : '500'} />
            </label>
          </div>
          <p className="sheet__message" style={{ margin: 0 }}>
            Écris le prix du paquet et sa taille, comme sur l'étiquette. L'app compte ensuite en paquets entiers.
          </p>
          <button
            type="button"
            className="cta"
            disabled={!valide}
            onClick={() => {
              if (m === null || q === null) return;
              void enregistrerPrix(article.ingredientId, m, q).then(() => toast('Prix retenu.'));
              onClose();
            }}
          >
            Retenir ce prix
          </button>
          <button
            type="button"
            className={`ligne-btn ligne-btn--bloc${dejaLa ? ' ligne-btn--plein' : ''}`}
            onClick={() => {
              void basculerDejaLa(semaineId, article.ingredientId);
              onClose();
            }}
          >
            {dejaLa ? "Finalement, je dois l'acheter" : "J'en ai déjà à la maison"}
          </button>
          {prix && (
            <button
              type="button"
              className="ligne-btn ligne-btn--bloc ligne-btn--discret"
              onClick={() => {
                void supprimerPrix(article.ingredientId);
                onClose();
              }}
            >
              Oublier ce prix
            </button>
          )}
        </div>
      )}
    </Sheet>
  );
}
