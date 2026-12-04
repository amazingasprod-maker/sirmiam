import { useEffect, useRef } from 'react';
import { Link } from 'wouter';
import { planSeance } from '../../domain/cuisine';
import { ajouterJours, JOURS, jourSemaine, libelleJour } from '../../domain/dates';
import { fmtChrono, fmtDuree, restant } from '../../domain/format';
import type { SeanceCuisine } from '../../domain/types';
import { arreterMinuteur, basculerEtape, lancerMinuteur, terminerSeance } from '../../state/actions';
import { useAujourdhui, usePlats, useSeances, useSemaines } from '../../state/data';
import { useNow, useWakeLock } from '../../ui/hooks';
import { Icon } from '../../ui/Icon';
import { PhotoPlat } from '../../ui/PhotoPlat';
import { bip, preparerAudio, vibrer } from '../../ui/signal';
import { toast } from '../../ui/toast';

const NOM_APPAREIL = { four: 'au four', airfryer: "à l'airfryer", plaque: 'sur la plaque', aucun: 'sans cuisson' } as const;

export function CuisinePage() {
  const plats = usePlats();
  const semaines = useSemaines();
  const seances = useSeances();
  const jour = useAujourdhui();

  // la séance à faire : la première non terminée, à partir d'hier (on peut cuisiner avec un jour de retard)
  const finies = new Set((seances ?? []).filter((s) => s.terminee !== null).map((s) => s.lot));
  const lots = [...new Set((semaines ?? []).flatMap((s) => s.repas.map((r) => r.lot)).filter((l): l is string => l !== null))].sort();
  const lot = lots.find((l) => l >= ajouterJours(jour, -1) && !finies.has(l)) ?? null;
  const semaine = lot ? (semaines ?? []).find((s) => s.repas.some((r) => r.lot === lot)) : undefined;
  const seance: SeanceCuisine = (seances ?? []).find((s) => s.lot === lot) ?? { lot: lot ?? '', faites: [], minuteur: null, terminee: null };

  const maintenant = useNow(seance.minuteur !== null, 500);
  const secondes = seance.minuteur ? restant(seance.minuteur.fin, maintenant) : null;
  useWakeLock(seance.minuteur !== null);

  // fin du minuteur : deux bips et une vibration, une seule fois
  const sonne = useRef<number | null>(null);
  useEffect(() => {
    if (!seance.minuteur || secondes !== 0 || sonne.current === seance.minuteur.fin) return;
    sonne.current = seance.minuteur.fin;
    bip();
    vibrer();
  }, [secondes, seance.minuteur]);

  if (!plats || !semaines || !seances) return null;
  if (!lot || !semaine) {
    return (
      <div className="vide">
        <h1 className="gros">Rien à cuisiner</h1>
        <p>{semaines.length === 0 ? "Génère d'abord ta semaine : l'app prépare tes deux séances." : 'Tes séances sont faites. La prochaine arrive avec la semaine suivante.'}</p>
        <Link href="/" className="cta">
          <span>Aller à la semaine</span>
          <Icon name="fleche" />
        </Link>
      </div>
    );
  }

  const parId = new Map(plats.map((p) => [p.id, p]));
  const plan = planSeance(lot, semaine, parId);
  const suivante = plan.etapes.findIndex((_, i) => !seance.faites.includes(i));
  const enCours = seance.minuteur?.etape ?? suivante;
  const etape = enCours >= 0 ? plan.etapes[enCours] : undefined;
  const affiche = etape ? parId.get(etape.platId) : parId.get(plan.boites[0]?.platId ?? '');
  const total = (etape?.minutes ?? 0) * 60;
  const nbBoites = plan.boites.reduce((s, b) => s + b.n, 0);
  const tout = suivante === -1;

  const demarrer = (index: number, minutes: number) => {
    preparerAudio(); // un navigateur mobile ne joue un son que s'il a été demandé par un geste
    void lancerMinuteur(lot, index, minutes);
  };

  return (
    <>
      <div className="scene">
        {affiche?.photo && <PhotoPlat plat={affiche} alt={affiche.nom} />}
        <div className="haut cap">
          <span>
            Séance de {JOURS[jourSemaine(lot)]} · {libelleJour(lot)}
          </span>
          <span>
            {seance.faites.length} / {plan.etapes.length}
          </span>
        </div>
        <div className="txt">
          <p className="cap">{tout ? `${nbBoites} boîtes à remplir` : etape ? `${seance.minuteur ? 'En cours' : 'À faire'} · ${NOM_APPAREIL[etape.appareil]}` : ''}</p>
          <h2 className="gros">{tout ? 'Mise en boîtes' : (etape?.texte.split(' : ')[0] ?? '')}</h2>
        </div>
      </div>

      {!tout && etape && (
        <>
          <div className={`chrono${secondes === 0 ? ' fini' : ''}`}>
            <p className="gros" role="timer" aria-live="off">
              {fmtChrono(secondes ?? total)}
            </p>
            {seance.minuteur ? (
              <button type="button" className="pause" aria-label="Arrêter le minuteur" onClick={() => void arreterMinuteur(lot)}>
                <Icon name="pause" />
              </button>
            ) : (
              <button type="button" className="pause" aria-label="Lancer le minuteur" onClick={() => demarrer(enCours, etape.minutes)}>
                <Icon name="lecture" />
              </button>
            )}
          </div>
          <div className="fil" role="img" aria-label="Avancement de la cuisson">
            <i style={{ width: `${secondes === null || total === 0 ? 0 : 100 * (1 - secondes / total)}%` }} />
          </div>
        </>
      )}

      <ol className="etapes">
        {plan.etapes.map((e, i) => {
          const faite = seance.faites.includes(i);
          const [titre, detail] = e.texte.split(' : ');
          return (
            <li key={e.texte}>
              <button type="button" className={`etape${faite ? ' faite' : i === suivante ? ' suiv' : ''}`} aria-pressed={faite} onClick={() => void basculerEtape(lot, i)}>
                <b>{faite ? <Icon name="ok" /> : i + 1}</b>
                <span className="nom">
                  {titre}
                  {detail && <small>{detail}</small>}
                  {i === suivante && <small>{e.passif ? 'Lance le minuteur, puis passe à la suite' : 'Touche quand c\'est fait'}</small>}
                </span>
                <span className="dur">{fmtDuree(e.minutes)}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="boites rangee">
        <p className="cap">{nbBoites} boîtes</p>
        {plan.boites.map((b) => (
          <div key={b.platId} className={`v${tout ? '' : ' afaire'}`} title={parId.get(b.platId)?.nom}>
            <PhotoPlat plat={parId.get(b.platId)} alt={parId.get(b.platId)?.nom} />
            <b>×{b.n}</b>
          </div>
        ))}
      </div>

      <div className="fin-seance">
        <p className="cap gris" style={{ marginBottom: 10 }}>
          Environ {fmtDuree(plan.minutes)} · {plan.boites.length} plats
        </p>
        <button
          type="button"
          className="cta"
          disabled={!tout}
          onClick={() => {
            void terminerSeance(lot, true).then(() => toast(`${nbBoites} boîtes au frigo. Bien joué.`));
          }}
        >
          <span>{tout ? 'Séance terminée' : `Encore ${plan.etapes.length - seance.faites.length} étapes`}</span>
          {tout && <Icon name="ok" />}
        </button>
      </div>
    </>
  );
}
