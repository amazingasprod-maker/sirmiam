import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { exporter, importer, nomDeFichier, toutEffacer } from '../../db/backup';
import { completerCatalogue, majReglages } from '../../db/schema';
import { JOURS_COURTS } from '../../domain/dates';
import { fmtNombre, lireDecimal } from '../../domain/format';
import { PROT_PAR_KG, proteinesProposees } from '../../domain/nutrition';
import { EXCLUSIONS, type Exclusion, type Plat } from '../../domain/types';
import { retirerPlat } from '../../state/actions';
import { usePlats, useReglages } from '../../state/data';
import { Icon } from '../../ui/Icon';
import { ConfirmSheet } from '../../ui/Sheet';
import { toast } from '../../ui/toast';

/** Champ numérique qui n'enregistre qu'à la sortie : « 80, » ne saute pas pendant la frappe. Vide = pas de valeur. */
function ChampNombre({ label, valeur, onValide, aide, exemple }: { label: string; valeur: number | null; onValide: (v: number | null) => void; aide?: string; exemple: string }) {
  const [texte, setTexte] = useState(valeur === null ? '' : fmtNombre(valeur));
  useEffect(() => setTexte(valeur === null ? '' : fmtNombre(valeur)), [valeur]);
  return (
    <label className="champ">
      <span className="cap">{label}</span>
      <input
        type="text"
        inputMode="decimal"
        enterKeyHint="done"
        autoComplete="off"
        placeholder={exemple}
        value={texte}
        onChange={(e) => setTexte(e.currentTarget.value)}
        onBlur={() => {
          const n = lireDecimal(texte);
          if (texte.trim() === '') onValide(null);
          else if (n !== null && n > 0) onValide(n);
          else setTexte(valeur === null ? '' : fmtNombre(valeur));
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
      />
      {aide && <small>{aide}</small>}
    </label>
  );
}

const TYPES: { id: Plat['type']; nom: string }[] = [
  { id: 'matin', nom: 'Le matin' },
  { id: 'repas', nom: 'Midi et soir' },
  { id: 'collation', nom: 'Avant la salle' },
];

export function ReglagesPage() {
  const r = useReglages();
  const plats = usePlats();
  const [effacer, setEffacer] = useState(false);
  const basculer = <T,>(liste: T[], x: T) => (liste.includes(x) ? liste.filter((y) => y !== x) : [...liste, x]);

  const exporterFichier = async () => {
    const s = await exporter();
    const url = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nomDeFichier();
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    await majReglages({ dernierExport: Date.now() });
    toast('Sauvegarde créée.');
  };

  const importerFichier = async (fichier: File | undefined) => {
    if (!fichier) return;
    try {
      await importer(JSON.parse(await fichier.text()));
      await completerCatalogue();
      toast('Sauvegarde restaurée.');
    } catch (e) {
      toast(e instanceof SyntaxError ? "Ce fichier n'est pas une sauvegarde Sir Miam." : e instanceof Error ? e.message : 'Import impossible.', true);
    }
  };

  return (
    <div className="pad reglages">
      <div className="entete">
        <h1 className="gros">Réglages</h1>
        <Link href="/" className="ligne-btn">
          <Icon name="retour" />
          Retour
        </Link>
      </div>

      <h2>Mes cibles</h2>
      <div className="groupe">
        <ChampNombre label="Mon poids, en kg" valeur={r.poidsKg} exemple="80" onValide={(v) => void majReglages({ poidsKg: v })} />
        <ChampNombre
          label="Protéines par jour, en grammes"
          valeur={r.cibleProt}
          exemple={r.poidsKg ? String(proteinesProposees(r.poidsKg)) : '140'}
          onValide={(v) => void majReglages({ cibleProt: v === null ? null : Math.round(v) })}
          aide={`Repère : 1,4 à 2,0 g par kg et par jour pour une personne qui s'entraîne (ISSN, 2017). Ce n'est pas un avis médical.`}
        />
        {r.poidsKg !== null && r.cibleProt !== proteinesProposees(r.poidsKg) && (
          <button type="button" className="ligne-btn ligne-btn--bloc" onClick={() => void majReglages({ cibleProt: proteinesProposees(r.poidsKg as number) })}>
            Prendre {proteinesProposees(r.poidsKg)} g ({fmtNombre(PROT_PAR_KG)} g par kg)
          </button>
        )}
        <ChampNombre
          label="Calories par jour (facultatif)"
          valeur={r.cibleKcal}
          exemple="2 400"
          onValide={(v) => void majReglages({ cibleKcal: v === null ? null : Math.round(v) })}
          aide="Vide : les portions se règlent sur tes protéines. L'app ne calcule pas tes calories à ta place."
        />
        <p className="note">Les cibles règlent la taille des portions de la prochaine semaine générée.</p>
      </div>

      <h2>Mes séances de sport</h2>
      <div className="groupe">
        <p className="cap gris">Par semaine : une collation prévue pour chacune</p>
        <div className="choix">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
            <button key={n} type="button" aria-pressed={r.seancesSport === n} onClick={() => void majReglages({ seancesSport: n })}>
              {n}
            </button>
          ))}
        </div>
      </div>

      <h2>Mes séances de cuisine</h2>
      <div className="groupe">
        <p className="cap gris">Les jours où je cuisine</p>
        <div className="choix">
          {JOURS_COURTS.map((nom, i) => (
            <button key={nom} type="button" aria-pressed={r.joursSeance.includes(i)} onClick={() => void majReglages({ joursSeance: basculer(r.joursSeance, i) })}>
              {nom}
            </button>
          ))}
        </div>
        <p className="cap gris">Une boîte reste au frigo au plus</p>
        <div className="choix">
          {([3, 4] as const).map((n) => (
            <button key={n} type="button" aria-pressed={r.frigoJours === n} onClick={() => void majReglages({ frigoJours: n })}>
              {n} jours
            </button>
          ))}
        </div>
        <p className="note">
          Repère : les restes cuits se gardent 3 à 4 jours au frigo, à 4 °C ou moins, rangés dans les 2 heures après cuisson (USDA, « Leftovers and Food Safety »). Avec 3 jours et deux séances, certains repas deviennent libres.
        </p>
      </div>

      <h2>Je ne mange pas</h2>
      <div className="choix">
        {EXCLUSIONS.map((e) => (
          <button key={e.id} type="button" aria-pressed={r.exclusions.includes(e.id)} onClick={() => void majReglages({ exclusions: basculer<Exclusion>(r.exclusions, e.id) })}>
            {e.nom}
          </button>
        ))}
      </div>

      <h2>Mes plats</h2>
      {TYPES.map((t) => (
        <div key={t.id}>
          <p className="cap gris" style={{ margin: '14px 0 4px' }}>
            {t.nom}
          </p>
          {(plats ?? [])
            .filter((p) => p.type === t.id)
            .map((p) => (
              <div key={p.id} className={`rangee-reglage${p.retire ? ' retire' : ''}`}>
                <span className="nom">{p.nom}</span>
                <button type="button" className="ligne-btn ligne-btn--discret" onClick={() => void retirerPlat(p.id, !p.retire)}>
                  {p.retire ? 'Remettre' : 'Retirer'}
                </button>
              </div>
            ))}
        </div>
      ))}
      <Link href="/plat/nouveau" className="ligne-btn ligne-btn--bloc" style={{ marginTop: 14 }}>
        <Icon name="plus" />
        Ajouter un de mes plats
      </Link>

      <h2>Sauvegarde</h2>
      <div className="pile">
        <p className="note">Tes données ne quittent pas ce téléphone. Fais une sauvegarde de temps en temps : c'est ton seul filet.</p>
        <button type="button" className="ligne-btn ligne-btn--bloc" onClick={() => void exporterFichier()}>
          Créer une sauvegarde
        </button>
        <label className="ligne-btn ligne-btn--bloc" style={{ position: 'relative' }}>
          Restaurer une sauvegarde
          <input
            type="file"
            accept="application/json,.json"
            style={{ position: 'absolute', inset: 0, opacity: 0 }}
            onChange={(e) => {
              void importerFichier(e.currentTarget.files?.[0]);
              e.currentTarget.value = '';
            }}
          />
        </label>
        <button type="button" className="ligne-btn ligne-btn--bloc ligne-btn--discret" onClick={() => setEffacer(true)}>
          Tout effacer
        </button>
      </div>

      <h2>Sources</h2>
      <div className="groupe">
        <p className="note">Valeurs nutritionnelles : Anses, table Ciqual 2020 (licence ouverte). Ce sont des moyennes pour des aliments crus, pas les valeurs de tes paquets.</p>
        <p className="note">
          Pour 12 aliments, la table ne donne pas les calories : l'app les calcule avec les coefficients du règlement (UE) n° 1169/2011 (protéines 4, glucides 4, lipides 9, fibres 2 kcal par gramme).
        </p>
        <p className="note">Le skyr n'est pas dans la table : l'app prend les valeurs du fromage blanc nature 0 %. Un skyr du commerce contient souvent plus de protéines.</p>
        <p className="note">Le poids d'une pièce (un œuf 50 g, une banane 120 g, un poivron 150 g) est une estimation.</p>
        <p className="note">Durées de cuisson : indicatives. Vérifie toujours que la viande est cuite à cœur.</p>
        <p className="note">Photos de départ : Pexels. Polices : Big Shoulders Display et Manrope (SIL Open Font License).</p>
        <p className="note">Sir Miam, version {__APP_VERSION__}.</p>
      </div>
      <div style={{ height: 40 }} />

      <ConfirmSheet
        open={effacer}
        onClose={() => setEffacer(false)}
        titre="Tout effacer ?"
        message="Semaines, prix appris, plats ajoutés et photos disparaissent. Le catalogue de départ revient. Fais une sauvegarde avant si tu veux revenir en arrière."
        confirmer="Tout effacer"
        onConfirm={() => void toutEffacer().then(() => toast('Tout est remis à zéro.'))}
      />
    </div>
  );
}
