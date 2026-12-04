import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import type { Photo } from '../../db/schema';
import { fmtQuantite, lireDecimal } from '../../domain/format';
import { macrosPortion } from '../../domain/nutrition';
import { RAYONS, type Plat } from '../../domain/types';
import { enregistrerPlat } from '../../state/actions';
import { useIngredients } from '../../state/data';
import { Icon } from '../../ui/Icon';
import { toast } from '../../ui/toast';

/** Réduit une photo du téléphone (souvent plus de 4 Mo) à 1 200 px de large au plus, en JPEG. */
async function reduire(fichier: File): Promise<Omit<Photo, 'id'>> {
  const image = await createImageBitmap(fichier);
  const echelle = Math.min(1, 1200 / Math.max(image.width, image.height));
  const toile = document.createElement('canvas');
  toile.width = Math.round(image.width * echelle);
  toile.height = Math.round(image.height * echelle);
  toile.getContext('2d')?.drawImage(image, 0, 0, toile.width, toile.height);
  const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, 'image/jpeg', 0.82));
  if (!blob) throw new Error('Photo illisible.');
  return { type: 'image/jpeg', octets: await blob.arrayBuffer() };
}

const UNITE = { g: 'g', ml: 'ml', piece: 'pièce(s)' } as const;

export function PlatEditor() {
  const ing = useIngredients();
  const [, naviguer] = useLocation();
  const [nom, setNom] = useState('');
  const [type, setType] = useState<Plat['type']>('repas');
  const [enSeance, setEnSeance] = useState(true);
  const [minutes, setMinutes] = useState('20');
  const [lignes, setLignes] = useState<{ id: string; q: number }[]>([]);
  const [choisi, setChoisi] = useState('');
  const [quantite, setQuantite] = useState('');
  const [photo, setPhoto] = useState<Omit<Photo, 'id'> | null>(null);
  const [apercu, setApercu] = useState<string | null>(null);

  if (!ing) return null;
  const prep: Plat['prep'] = type === 'collation' || !enSeance ? 'minute' : 'lot';
  const q = lireDecimal(quantite);
  const duree = lireDecimal(minutes);
  const [court, ...reste] = nom.split(',').map((s) => s.trim());
  const suite = reste.join(', ');
  const plat: Plat = {
    id: '',
    nom: nom.trim(),
    court: court || nom.trim(),
    suite: suite ? suite.charAt(0).toUpperCase() + suite.slice(1) : '',
    type,
    prep,
    ingredients: lignes,
    etapes: prep === 'lot' ? [{ texte: `${court || nom.trim()} : cuisiner`, minutes: duree ?? 20, appareil: 'plaque', passif: false }] : [],
    photo: null,
    perso: true,
    retire: false,
  };
  const valeurs = macrosPortion(plat, ing);
  const pret = plat.nom.length > 1 && lignes.length > 0 && (prep === 'minute' || (duree !== null && duree > 0));

  const choisirPhoto = async (fichier: File | undefined) => {
    if (!fichier) return;
    try {
      const p = await reduire(fichier);
      setPhoto(p);
      setApercu((avant) => {
        if (avant) URL.revokeObjectURL(avant);
        return URL.createObjectURL(new Blob([p.octets], { type: p.type }));
      });
    } catch {
      toast('Cette photo ne peut pas être lue.', true);
    }
  };

  return (
    <div className="pad reglages">
      <div className="entete">
        <h1 className="gros">Mon plat</h1>
        <Link href="/" className="ligne-btn">
          <Icon name="retour" />
          Retour
        </Link>
      </div>

      <div className="pile" style={{ marginTop: 18 }}>
        <label className="photo-plat">
          {apercu && <img src={apercu} alt="" />}
          <span className="cap">{apercu ? 'Changer la photo' : 'Prendre une photo de la boîte'}</span>
          <input type="file" accept="image/*" capture="environment" aria-label="Photo du plat" onChange={(e) => void choisirPhoto(e.currentTarget.files?.[0])} />
        </label>

        <label className="champ">
          <span className="cap">Nom du plat</span>
          <input type="text" value={nom} onChange={(e) => setNom(e.currentTarget.value)} placeholder="Poulet braisé, attiéké, tomates" maxLength={80} autoComplete="off" />
          <small>Avant la virgule : le titre en grand. Après : le reste.</small>
        </label>

        <p className="cap gris">Je le mange</p>
        <div className="choix">
          {(
            [
              ['matin', 'Le matin'],
              ['repas', 'Midi ou soir'],
              ['collation', 'Avant la salle'],
            ] as const
          ).map(([id, libelle]) => (
            <button key={id} type="button" aria-pressed={type === id} onClick={() => setType(id)}>
              {libelle}
            </button>
          ))}
        </div>

        {type !== 'collation' && (
          <>
            <p className="cap gris">Il se prépare</p>
            <div className="choix">
              <button type="button" aria-pressed={enSeance} onClick={() => setEnSeance(true)}>
                En séance, en boîtes
              </button>
              <button type="button" aria-pressed={!enSeance} onClick={() => setEnSeance(false)}>
                Sur le moment
              </button>
            </div>
          </>
        )}
        {prep === 'lot' && (
          <label className="champ">
            <span className="cap">Temps de cuisine, en minutes</span>
            <input type="text" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.currentTarget.value)} autoComplete="off" />
          </label>
        )}

        <h2>Pour une portion</h2>
        {lignes.map((l) => {
          const i = ing.get(l.id);
          return (
            <div key={l.id} className="rangee-reglage">
              <span className="nom">
                {i?.nom ?? l.id} · {i ? fmtQuantite(l.q, i.unite) : l.q}
              </span>
              <button type="button" className="ligne-btn ligne-btn--discret" onClick={() => setLignes(lignes.filter((x) => x.id !== l.id))}>
                Retirer
              </button>
            </div>
          );
        })}
        <div className="deux">
          <label className="champ">
            <span className="cap">Ingrédient</span>
            <select value={choisi} onChange={(e) => setChoisi(e.currentTarget.value)}>
              <option value="">Choisir</option>
              {RAYONS.map((r) => (
                <optgroup key={r.id} label={r.nom}>
                  {[...ing.values()]
                    .filter((i) => i.rayon === r.id && !lignes.some((l) => l.id === i.id))
                    .map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.nom}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="champ">
            <span className="cap">Quantité{choisi ? `, en ${UNITE[ing.get(choisi)?.unite ?? 'g']}` : ''}</span>
            <input type="text" inputMode="decimal" value={quantite} onChange={(e) => setQuantite(e.currentTarget.value)} placeholder="150" autoComplete="off" />
          </label>
        </div>
        <button
          type="button"
          className="ligne-btn ligne-btn--bloc"
          disabled={!choisi || q === null || q <= 0}
          onClick={() => {
            if (!choisi || q === null) return;
            setLignes([...lignes, { id: choisi, q }]);
            setChoisi('');
            setQuantite('');
          }}
        >
          <Icon name="plus" />
          Ajouter cet ingrédient
        </button>

        {lignes.length > 0 && (
          <p className="cap gris">
            Par portion : {Math.round(valeurs.macros.prot)} g de protéines · {Math.round(valeurs.macros.kcal)} kcal{valeurs.complet ? '' : ' (incomplet)'}
          </p>
        )}

        <button
          type="button"
          className="cta"
          disabled={!pret}
          onClick={() => {
            void enregistrerPlat({ ...plat, id: `perso-${Date.now()}` }, photo ?? undefined).then(() => {
              toast(`${plat.court} entre dans ta rotation.`);
              naviguer('/', { replace: true });
            });
          }}
        >
          <span>Enregistrer ce plat</span>
          <Icon name="ok" />
        </button>
        <p className="note">Il manque un ingrédient dans la liste ? Dis-le à Claude : la table s'agrandit.</p>
        <div style={{ height: 40 }} />
      </div>
    </div>
  );
}
