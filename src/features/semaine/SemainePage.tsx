import { useState } from 'react';
import { Link } from 'wouter';
import { ajouterJours, JOURS, JOURS_COURTS, jourSemaine, libelleJour, libelleSemaine, lundiDe, numeroJour, numeroSemaine } from '../../domain/dates';
import { bilanJour, macrosPortion } from '../../domain/nutrition';
import { lundiAGenerer, prochaineAction, semaineAffichee, stock } from '../../domain/semaine';
import { MOMENTS, type Ingredient, type Moment, type Plat, type Reglages, type Repas, type Semaine } from '../../domain/types';
import { basculerCollation, creerSemaine, marquerMange } from '../../state/actions';
import { momentDuJour, useAujourdhui, useIngredients, usePlats, useReglages, useSeances, useSemaines } from '../../state/data';
import { Icon } from '../../ui/Icon';
import { PhotoPlat } from '../../ui/PhotoPlat';
import { ConfirmSheet } from '../../ui/Sheet';
import { ChangerSheet } from './ChangerSheet';

const NOM_MOMENT: Record<Moment, string> = { matin: 'Matin', midi: 'Midi', soir: 'Soir' };
const nomLot = (lot: string | null) => (lot ? `lot de ${JOURS[jourSemaine(lot)]}` : 'à assembler');

interface Contexte {
  semaine: Semaine;
  plats: Map<string, Plat>;
  ing: Map<string, Ingredient>;
  reglages: Reglages;
}

function bilanDe(c: Contexte, jour: string) {
  const col = c.semaine.collation;
  return bilanJour({
    repas: c.semaine.repas.filter((r) => r.jour === jour),
    collations: col.platId && col.prises.includes(jour) ? [col.platId] : [],
    plats: c.plats,
    ing: c.ing,
    facteur: c.semaine.facteur,
    reglages: c.reglages,
  });
}

function Vide({ lundi }: { lundi: string }) {
  return (
    <div className="vide">
      <h1 className="gros">Ta semaine n'est pas prête</h1>
      <p>Un toucher, et l'app choisit tes repas, calcule tes courses et prépare tes deux séances de cuisine.</p>
      <button type="button" className="cta" onClick={() => void creerSemaine(lundi)}>
        <span>Générer ma semaine</span>
        <Icon name="fleche" />
      </button>
      <p className="cap gris">Semaine du {libelleSemaine(lundi)}</p>
      <Link href="/reglages" className="ligne-btn ligne-btn--bloc ligne-btn--discret">
        Régler mes cibles d'abord
      </Link>
    </div>
  );
}

function Heros({ c, jour, courant, actif }: { c: Contexte; jour: string; courant: Repas; actif: boolean }) {
  const plat = courant.platId ? c.plats.get(courant.platId) : undefined;
  const valeurs = plat ? macrosPortion(plat, c.ing, c.semaine.facteur) : null;
  const duJour = c.semaine.repas.filter((r) => r.jour === jour);
  return (
    <div className={`photo${plat?.photo ? '' : ' photo--sans'}`}>
      {plat?.photo && <PhotoPlat plat={plat} alt={plat.nom} />}
      <div className="barres cap">
        {duJour.map((r) => (
          <span key={r.moment} className={r.mange ? 'vu' : r.moment === courant.moment ? 'ici' : undefined}>
            <i />
            {NOM_MOMENT[r.moment]}
          </span>
        ))}
      </div>
      <Link href="/reglages" className="iconbtn regl" aria-label="Réglages">
        <Icon name="reglages" />
      </Link>
      <div className="titre">
        <p className="cap">
          {libelleJour(jour)} · {plat ? nomLot(courant.lot) : 'rien de prévu'}
        </p>
        <h2 className="gros">{plat ? plat.court : 'Repas libre'}</h2>
        {plat?.suite && <p className="gros suite">{plat.suite}</p>}
        <div className="data">
          {valeurs && (
            <>
              <p>
                <b>{Math.round(valeurs.macros.prot)} G</b>
                <span className="cap">protéines</span>
              </p>
              <p>
                <b>{Math.round(valeurs.macros.kcal)}</b>
                <span className="cap">kcal{valeurs.complet ? '' : ' (incomplet)'}</span>
              </p>
            </>
          )}
          {actif && plat && (
            <button type="button" className={`ligne-btn${courant.mange ? '' : ' ligne-btn--plein'}`} onClick={() => void marquerMange(c.semaine.id, jour, courant.moment, !courant.mange)}>
              <Icon name="ok" />
              {courant.mange ? 'Annuler' : 'Mangé'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Bilan({ c, jour }: { c: Contexte; jour: string }) {
  const b = bilanDe(c, jour);
  const col = c.semaine.collation;
  const parts = c.semaine.repas
    .filter((r) => r.jour === jour && r.platId)
    .map((r) => ({ cle: r.moment as string, mange: r.mange, prot: macrosPortion(c.plats.get(r.platId as string) as Plat, c.ing, c.semaine.facteur).macros.prot }));
  if (col.platId && col.prises.includes(jour)) parts.push({ cle: 'collation', mange: true, prot: macrosPortion(c.plats.get(col.platId) as Plat, c.ing).macros.prot });
  return (
    <>
      <div className="bilan">
        <p className="gros">
          {b.prot}
          <small>{c.reglages.cibleProt ? `/${c.reglages.cibleProt} G` : ' G'}</small>
        </p>
        {b.manqueProt === null ? (
          <Link href="/reglages" className="cap manque">
            Règle ta cible
            <br />
            de protéines
          </Link>
        ) : b.manqueProt > 0 ? (
          <p className="cap manque">
            Il manque {b.manqueProt} g<br />
            de protéines
          </p>
        ) : (
          <p className="cap gris">
            Cible atteinte
            <br />
            {b.kcal} kcal
          </p>
        )}
      </div>
      <div className="seg" role="img" aria-label={`${b.prot} grammes de protéines prévus aujourd'hui`}>
        {parts.map((p) => (
          <i key={p.cle} className={p.mange ? 'mange' : undefined} style={{ flexGrow: Math.max(1, p.prot) }} />
        ))}
        {b.manqueProt ? <i className="vide" style={{ flexGrow: b.manqueProt }} /> : null}
      </div>
    </>
  );
}

function Collation({ c, jour, actif }: { c: Contexte; jour: string; actif: boolean }) {
  const col = c.semaine.collation;
  const plat = col.platId ? c.plats.get(col.platId) : undefined;
  if (!plat) return null;
  const prise = col.prises.includes(jour);
  const reste = Math.max(0, col.prevues - col.prises.length);
  return (
    <div className="collation">
      <div>
        <p className="cap gris">
          Avant la salle · reste {reste} sur {col.prevues}
        </p>
        <p className="nom">{plat.nom}</p>
      </div>
      {actif && (
        <button type="button" className={`ligne-btn${prise ? ' ligne-btn--plein' : ''}`} onClick={() => void basculerCollation(c.semaine.id, jour)} disabled={!prise && reste === 0}>
          {prise && <Icon name="ok" />}
          {prise ? 'Prise' : 'Je la prends'}
        </button>
      )}
    </div>
  );
}

function LigneRepas({ c, repas, onChanger }: { c: Contexte; repas: Repas; onChanger: (r: Repas) => void }) {
  const plat = repas.platId ? c.plats.get(repas.platId) : undefined;
  const m = plat ? macrosPortion(plat, c.ing, c.semaine.facteur).macros : null;
  return (
    <button type="button" className={`ligne${repas.mange ? ' fait' : ''}`} onClick={() => onChanger(repas)} disabled={repas.mange}>
      <span className="v">
        <PhotoPlat plat={plat} />
      </span>
      <span>
        <span className="cap">
          {NOM_MOMENT[repas.moment]}
          {repas.mange ? ' · mangé' : ''}
        </span>
        <span className="nom" style={{ display: 'block' }}>
          {plat ? plat.nom : 'Repas libre'}
        </span>
      </span>
      {m && (
        <span className="val cap">
          <b>{Math.round(m.prot)} G</b>
          {Math.round(m.kcal)} kcal
        </span>
      )}
    </button>
  );
}

export function SemainePage() {
  const plats = usePlats();
  const ing = useIngredients();
  const semaines = useSemaines();
  const seances = useSeances();
  const reglages = useReglages();
  const jour = useAujourdhui();
  const [aChanger, setAChanger] = useState<Repas | null>(null);
  const [regenerer, setRegenerer] = useState(false);

  if (!plats || !ing || !semaines || !seances) return null;
  const lundi = lundiDe(jour);
  const aGenerer = lundiAGenerer(jour, lundi, reglages.joursSeance);
  const semaine = semaineAffichee(semaines, lundi);
  if (!semaine) return <Vide lundi={aGenerer} />;

  const c: Contexte = { semaine, plats: new Map(plats.map((p) => [p.id, p])), ing, reglages };
  const dansLaSemaine = jour >= semaine.id && jour <= ajouterJours(semaine.id, 6);
  const jourHeros = dansLaSemaine ? jour : semaine.id;
  const moment: Moment = dansLaSemaine ? momentDuJour() : 'matin';
  const duJour = semaine.repas.filter((r) => r.jour === jourHeros);
  const depuis = MOMENTS.indexOf(moment);
  const courant = duJour.find((r) => !r.mange && MOMENTS.indexOf(r.moment) >= depuis) ?? duJour.find((r) => !r.mange) ?? duJour[duJour.length - 1];
  const action = prochaineAction({ semaine, suivante: semaines.find((s) => s.id === ajouterJours(semaine.id, 7)), seances, aujourdhui: jour, moment: momentDuJour() });
  const manquante = !semaines.some((s) => s.id === aGenerer);
  const boites = stock(semaine, seances).filter((l) => l.reste > 0);
  const jours = Array.from({ length: 7 }, (_, i) => ajouterJours(semaine.id, i));

  return (
    <>
      <Heros c={c} jour={jourHeros} courant={courant} actif={dansLaSemaine} />
      <div className="bas">
        <Bilan c={c} jour={jourHeros} />
        {action.type === 'cuisiner' && (
          <Link href="/cuisine" className="cta">
            <span>Cuisiner la séance</span>
            <Icon name="fleche" />
          </Link>
        )}
        {manquante && (
          <button type="button" className={action.type === 'cuisiner' ? 'ligne-btn ligne-btn--bloc' : 'cta'} style={action.type === 'cuisiner' ? { marginTop: 8 } : undefined} onClick={() => void creerSemaine(aGenerer)}>
            <span>Générer la semaine du {libelleSemaine(aGenerer)}</span>
            {action.type !== 'cuisiner' && <Icon name="fleche" />}
          </button>
        )}
        {!dansLaSemaine && !manquante && action.type !== 'cuisiner' && (
          <Link href="/courses" className="cta">
            <span>Voir les courses</span>
            <Icon name="fleche" />
          </Link>
        )}
        <Collation c={c} jour={jourHeros} actif={dansLaSemaine} />
        {boites.length > 0 && (
          <div className="rangee">
            <p className="cap">{boites.some((l) => l.cuisine) ? 'Au frigo' : 'À cuisiner'}</p>
            {boites.map((l) => (
              <div key={`${l.lot}-${l.platId}`} className={`v${l.cuisine ? '' : ' afaire'}`} title={c.plats.get(l.platId)?.nom}>
                <PhotoPlat plat={c.plats.get(l.platId)} alt={c.plats.get(l.platId)?.nom} />
                <b>×{l.reste}</b>
              </div>
            ))}
          </div>
        )}
      </div>

      <section className="section">
        <div className="entete">
          <h1 className="gros">Semaine {numeroSemaine(semaine.id)}</h1>
          <p className="cap">{libelleSemaine(semaine.id)}</p>
        </div>
        <div className="jours">
          {jours.map((j) => (
            <span key={j} className={`jour${j === jour ? ' auj' : j < jour ? ' passe' : ''}`}>
              {JOURS_COURTS[jourSemaine(j)]}
              <b>{numeroJour(j)}</b>
            </span>
          ))}
        </div>
        {jours.map((j) => {
          const b = bilanDe(c, j);
          const lot = semaine.repas.find((r) => r.jour === j && r.lot)?.lot ?? null;
          return (
            <div key={j}>
              <div className="bloc-t">
                <h2>
                  <span className="gros">
                    {JOURS_COURTS[jourSemaine(j)]} {numeroJour(j)}
                  </span>
                  <span className="cap">{j === jour ? "aujourd'hui" : lot ? `lot ${JOURS_COURTS[jourSemaine(lot)]}.` : ''}</span>
                </h2>
                <p className="cap">
                  {b.prot}
                  {reglages.cibleProt ? `/${reglages.cibleProt}` : ''} g{b.manqueProt ? <b className="braise"> · manque {b.manqueProt}</b> : null}
                </p>
              </div>
              {semaine.repas
                .filter((r) => r.jour === j)
                .map((r) => (
                  <LigneRepas key={r.moment} c={c} repas={r} onChanger={setAChanger} />
                ))}
            </div>
          );
        })}
      </section>

      <div className="pied-page">
        <button type="button" className="ligne-btn ligne-btn--bloc" onClick={() => setRegenerer(true)}>
          Générer une autre semaine
        </button>
        <Link href="/plat/nouveau" className="ligne-btn ligne-btn--bloc ligne-btn--discret">
          Ajouter un de mes plats
        </Link>
      </div>

      <ChangerSheet repas={aChanger} c={c} plats={plats} onClose={() => setAChanger(null)} />
      <ConfirmSheet
        open={regenerer}
        onClose={() => setRegenerer(false)}
        titre="Une autre semaine ?"
        message="L'app choisit d'autres plats pour cette semaine. Les repas déjà mangés sont oubliés. Les prix appris restent."
        confirmer="Générer"
        onConfirm={() => void creerSemaine(semaine.id)}
      />
    </>
  );
}

export type { Contexte };
