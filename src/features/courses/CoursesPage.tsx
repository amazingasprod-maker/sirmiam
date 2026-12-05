import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { estimation, listeCourses, type Article } from '../../domain/courses';
import { JOURS_COURTS, jourSemaine, libelleSemaine, lundiDe, numeroJour, numeroSemaine } from '../../domain/dates';
import { fmtEuro, fmtQuantite } from '../../domain/format';
import { lundiAGenerer, semaineAffichee } from '../../domain/semaine';
import { RAYONS } from '../../domain/types';
import { ajouterLibre, ajouterLibres, basculerLibre, basculerPris, supprimerLibre } from '../../state/actions';
import { useAujourdhui, useEtatCourses, useIngredients, usePlats, usePrix, useReglages, useSemaines } from '../../state/data';
import { Icon } from '../../ui/Icon';
import { PrixSheet } from './PrixSheet';

const nomFiltre = (lot: string) => (lot === 'minute' ? 'Sans cuisson' : `Séance ${JOURS_COURTS[jourSemaine(lot)]}. ${numeroJour(lot)}`);

export function CoursesPage() {
  const plats = usePlats();
  const ing = useIngredients();
  const semaines = useSemaines();
  const prix = usePrix();
  const reglages = useReglages();
  const jour = useAujourdhui();
  const lundi = lundiDe(jour);
  // la liste à faire est celle de la prochaine séance : un vendredi, c'est déjà la semaine suivante
  const semaine = semaines ? (semaines.find((s) => s.id === lundiAGenerer(jour, lundi, reglages.joursSeance)) ?? semaineAffichee(semaines, lundi)) : null;
  const etat = useEtatCourses(semaine?.id);
  const [filtre, setFiltre] = useState('tout');
  const [prixDe, setPrixDe] = useState<Article | null>(null);
  const [saisie, setSaisie] = useState('');

  // liste reçue par un lien (voir main.tsx) : ajoutée une fois, sans doublon
  useEffect(() => {
    const liste = sessionStorage.getItem('liste');
    if (!liste || !semaine || !etat) return;
    sessionStorage.removeItem('liste');
    const deja = new Set(etat.libres.map((l) => l.nom));
    void ajouterLibres(semaine.id, liste.split('|').filter((n) => !deja.has(n.trim())));
  }, [semaine?.id, etat]);

  if (!plats || !ing || !semaines || !prix) return null;
  if (!semaine) {
    return (
      <div className="vide">
        <h1 className="gros">Pas de semaine, pas de courses</h1>
        <p>La liste se calcule toute seule depuis tes repas. Génère d'abord ta semaine.</p>
        <Link href="/" className="cta">
          <span>Aller à la semaine</span>
          <Icon name="fleche" />
        </Link>
      </div>
    );
  }
  if (!etat) return null;

  const articles = listeCourses(semaine, new Map(plats.map((p) => [p.id, p])), ing);
  const e = estimation(articles, prix, etat);
  const lots = [...new Set(articles.flatMap((a) => Object.keys(a.parLot)))].sort((x, y) => (x === 'minute' ? 1 : y === 'minute' ? -1 : x.localeCompare(y)));
  const actif = lots.includes(filtre) ? filtre : 'tout';
  const visibles = articles.filter((a) => actif === 'tout' || a.parLot[actif] !== undefined);
  const quantite = (a: Article) => {
    if (actif === 'tout') return a.q;
    const q = a.parLot[actif];
    return a.unite === 'piece' ? Math.ceil(q - 1e-9) : Math.ceil(q / 10 - 1e-9) * 10;
  };
  const cout = (a: Article) => {
    const p = prix.get(a.ingredientId);
    return p && p.quantite > 0 ? p.prix * Math.ceil(a.q / p.quantite - 1e-9) : null;
  };

  const ajouter = () => {
    void ajouterLibre(semaine.id, saisie);
    setSaisie('');
  };

  return (
    <div className="pad">
      <p className="cap">
        Courses · semaine {numeroSemaine(semaine.id)} · {libelleSemaine(semaine.id)}
      </p>
      <div className="somme">
        <p className="gros">
          <span className="env">≈</span>
          {fmtEuro(e.total)}
        </p>
        <p className="pris cap">
          <span className="gros">
            {e.pris}/{e.nb}
          </span>
          <br />
          articles pris
        </p>
      </div>
      <p className="cap sansprix">{e.sansPrix > 0 ? `+ ${e.sansPrix} article${e.sansPrix > 1 ? 's' : ''} sans prix` : 'Tous les prix sont connus'}</p>
      <div className="fil" role="img" aria-label={`${e.pris} articles pris sur ${e.nb}`}>
        <i style={{ width: `${e.nb ? (100 * e.pris) / e.nb : 0}%` }} />
      </div>

      {lots.length > 1 && (
        <div className="filtres choix">
          <button type="button" aria-pressed={actif === 'tout'} onClick={() => setFiltre('tout')}>
            Tout
          </button>
          {lots.map((l) => (
            <button key={l} type="button" aria-pressed={actif === l} onClick={() => setFiltre(l)}>
              {nomFiltre(l)}
            </button>
          ))}
        </div>
      )}

      {RAYONS.map((rayon) => {
        const duRayon = visibles.filter((a) => a.rayon === rayon.id);
        if (duRayon.length === 0) return null;
        return (
          <section key={rayon.id}>
            <p className="rayon cap">
              <span>{rayon.nom}</span>
              <span>{duRayon.length}</span>
            </p>
            <div className="mur">
              {duRayon.map((a) => {
                const pris = etat.pris.includes(a.ingredientId);
                const deja = etat.dejaLa.includes(a.ingredientId);
                const c = cout(a);
                return (
                  <div key={a.ingredientId} className={`tuile${deja ? ' deja' : pris ? ' prise' : ''}`}>
                    <button type="button" className="tuile-fond" aria-pressed={pris} aria-label={`${a.nom}, ${fmtQuantite(quantite(a), a.unite)}`} disabled={deja} onClick={() => void basculerPris(semaine.id, a.ingredientId)} />
                    <Icon name="ok" />
                    <span className="gros">{a.nom}</span>
                    <span className="pied">
                      <span>{deja ? 'déjà à la maison' : fmtQuantite(quantite(a), a.unite)}</span>
                      <button type="button" className="prix" onClick={() => setPrixDe(a)} aria-label={`Prix de ${a.nom}`}>
                        {c === null ? <u>Prix ?</u> : fmtEuro(c)}
                      </button>
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {etat.libres.length > 0 && (
        <section>
          <p className="rayon cap">
            <span>Mes ajouts</span>
            <span>{etat.libres.length}</span>
          </p>
          <div className="mur">
            {etat.libres.map((l) => (
              <div key={l.id} className={`tuile${l.pris ? ' prise' : ''}`}>
                <button type="button" className="tuile-fond" aria-pressed={l.pris} aria-label={l.nom} onClick={() => void basculerLibre(semaine.id, l.id)} />
                <Icon name="ok" />
                <span className="gros">{l.nom}</span>
                <span className="pied">
                  <span />
                  <button type="button" className="prix" onClick={() => void supprimerLibre(semaine.id, l.id)}>
                    <u>Retirer</u>
                  </button>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="sous-ajout" />
      <form
        className="ajout"
        onSubmit={(ev) => {
          ev.preventDefault();
          ajouter();
        }}
      >
        <input type="text" value={saisie} onChange={(ev) => setSaisie(ev.currentTarget.value)} placeholder="Ajouter un article, ou coller une liste" aria-label="Ajouter un article, ou coller une liste" onPaste={(ev) => {
            // une liste collée (un article par ligne) devient autant d'articles
            const lignes = ev.clipboardData.getData('text').split(/\r?\n/).filter((l) => l.trim());
            if (lignes.length < 2) return;
            ev.preventDefault();
            void ajouterLibres(semaine.id, lignes);
          }} enterKeyHint="done" autoComplete="off" maxLength={60} />
        <button type="submit" aria-label="Ajouter" disabled={!saisie.trim()}>
          <Icon name="plus" />
        </button>
      </form>

      <PrixSheet article={prixDe} prix={prixDe ? prix.get(prixDe.ingredientId) : undefined} dejaLa={prixDe ? etat.dejaLa.includes(prixDe.ingredientId) : false} semaineId={semaine.id} onClose={() => setPrixDe(null)} />
    </div>
  );
}
