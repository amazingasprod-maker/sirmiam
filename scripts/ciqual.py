"""Génère src/db/ingredients.ts depuis la table CIQUAL 2020 de l'ANSES.

Usage : python -I scripts/ciqual.py <XML_2020_07_07.zip> <src/db/ingredients.ts>

Source : Anses, Table de composition nutritionnelle des aliments Ciqual 2020,
licence ouverte (data.gouv.fr). Le zip n'est pas dans le dépôt : il se
télécharge sur ciqual.anses.fr.

Conventions :
- énergie = constituant 328 (kcal, règlement UE 1169/2011), protéines = 25000,
  glucides = 31000, lipides = 40000, pour 100 g ;
- « traces » et « < seuil » comptent pour 0 ;
- une valeur absente (« - ») rend tout l'ingrédient inconnu (null), sauf
  l'énergie : quand la table ne la donne pas, elle est CALCULÉE avec les
  coefficients de l'annexe XIV du règlement (UE) n° 1169/2011 (protéines 4,
  glucides 4, lipides 9, fibres 2, alcool 7, acides organiques 3 kcal/g) et la
  source porte le suffixe « +calc ». Contrôle sur deux aliments qui ont une
  énergie dans la table : flocon d'avoine 363,8 calculé contre 367, carotte
  38,3 contre 40,2 ;
- le poids moyen d'une pièce (gParPiece) est une estimation de Claude, à
  corriger en pesant : la table ne le donne pas.
"""
import io
import re
import sys
import zipfile

CONSTITUANTS = {328: 'kcal', 25000: 'prot', 31000: 'gluc', 40000: 'lip', 34100: 'fib', 60000: 'alc', 65000: 'acid'}

# id, nom dans la liste de courses, rayon, unité, grammes par pièce, exclusions, code CIQUAL
INGREDIENTS = [
    ('poulet-filet', 'Blanc de poulet', 'viandes-poissons', 'g', None, [], 36017),
    ('poulet-cuisse', 'Hauts de cuisse de poulet', 'viandes-poissons', 'g', None, [], 36019),
    ('boeuf-hache', 'Bœuf haché 5 %', 'viandes-poissons', 'g', None, ['boeuf'], 6250),
    ('bavette', 'Bavette de bœuf', 'viandes-poissons', 'g', None, ['boeuf'], 6212),
    ('dinde', 'Escalopes de dinde', 'viandes-poissons', 'g', None, [], 36304),
    ('saumon', 'Pavés de saumon', 'viandes-poissons', 'g', None, ['poisson'], 26036),
    ('oeuf', 'Œufs', 'cremerie-oeufs', 'piece', 50, ['oeuf'], 22000),
    ('lait', 'Lait demi-écrémé', 'cremerie-oeufs', 'ml', None, ['lait'], 19041),
    ('skyr', 'Skyr ou fromage blanc 0 %', 'cremerie-oeufs', 'g', None, ['lait'], 19644),
    ('yaourt', 'Yaourt nature', 'cremerie-oeufs', 'g', None, ['lait'], 19593),
    ('mozzarella', 'Mozzarella', 'cremerie-oeufs', 'g', None, ['lait'], 19590),
    ('riz', 'Riz blanc', 'epicerie', 'g', None, [], 9100),
    ('penne', 'Penne', 'epicerie', 'g', None, ['gluten'], 9810),
    ('pates-completes', 'Pâtes complètes', 'epicerie', 'g', None, ['gluten'], 9870),
    ('avoine', "Flocons d'avoine", 'epicerie', 'g', None, ['gluten'], 9311),
    ('chia', 'Graines de chia', 'epicerie', 'g', None, [], 15047),
    ('lentilles-corail', 'Lentilles corail', 'epicerie', 'g', None, [], 20535),
    ('pois-chiches', 'Pois chiches en conserve', 'epicerie', 'g', None, [], 20532),
    ('haricots-rouges', 'Haricots rouges en conserve', 'epicerie', 'g', None, [], 20524),
    ('tomates-concassees', 'Tomates concassées en conserve', 'epicerie', 'g', None, [], 20169),
    ('thon', 'Thon au naturel', 'epicerie', 'g', None, ['poisson'], 26039),
    ('lait-coco', 'Lait de coco', 'epicerie', 'ml', None, [], 18041),
    ('huile-olive', "Huile d'olive", 'epicerie', 'g', None, [], 17270),
    ('miel', 'Miel', 'epicerie', 'g', None, [], 31008),
    ('beurre-cacahuete', 'Beurre de cacahuète', 'epicerie', 'g', None, [], 15202),
    ('galettes-riz', 'Galettes de riz soufflé', 'epicerie', 'g', None, [], 7352),
    ('noix', 'Cerneaux de noix', 'epicerie', 'g', None, [], 15005),
    ('paprika', 'Paprika', 'epicerie', 'g', None, [], 11049),
    ('curry', 'Curry en poudre', 'epicerie', 'g', None, [], 11005),
    ('pain-levain', 'Pain au levain', 'pain', 'g', None, ['gluten'], 7002),
    ('poivron', 'Poivrons', 'fruits-legumes', 'piece', 150, [], 20041),
    ('brocoli', 'Brocoli', 'fruits-legumes', 'g', None, [], 20057),
    ('patate-douce', 'Patates douces', 'fruits-legumes', 'g', None, [], 4101),
    ('pomme-de-terre', 'Pommes de terre', 'fruits-legumes', 'g', None, [], 4008),
    ('carotte', 'Carottes', 'fruits-legumes', 'g', None, [], 20009),
    ('courgette', 'Courgettes', 'fruits-legumes', 'piece', 200, [], 20020),
    ('concombre', 'Concombres', 'fruits-legumes', 'piece', 300, [], 20019),
    ('tomate', 'Tomates', 'fruits-legumes', 'piece', 120, [], 20047),
    ('oignon', 'Oignons', 'fruits-legumes', 'piece', 100, [], 20034),
    ('avocat', 'Avocats', 'fruits-legumes', 'piece', 150, [], 13004),
    ('banane', 'Bananes', 'fruits-legumes', 'piece', 120, [], 13005),
    ('haricots-verts', 'Haricots verts surgelés', 'surgeles', 'g', None, [], 20070),
    ('epinards', 'Épinards surgelés', 'surgeles', 'g', None, [], 20083),
    ('fruits-rouges', 'Fruits rouges surgelés', 'surgeles', 'g', None, [], 13997),
]


def teneur(texte):
    """Texte CIQUAL -> nombre, ou None si la valeur manque."""
    t = texte.strip().replace(',', '.')
    if t in ('', '-'):
        return None
    if t.lower() == 'traces' or t.startswith('<'):
        return 0.0
    try:
        return float(t)
    except ValueError:
        return None


def main(chemin_zip, sortie):
    z = zipfile.ZipFile(chemin_zip)
    lire = lambda prefixe: z.read([n for n in z.namelist() if n.lower().startswith(prefixe)][0]).decode('cp1252', 'replace')
    noms = {int(c): n.strip() for c, n in re.findall(r'<alim_code>\s*(\d+)\s*</alim_code>\s*<alim_nom_fr>\s*(.*?)\s*</alim_nom_fr>', lire('alim_2'), re.S)}
    voulus = {code for *_, code in INGREDIENTS}
    valeurs = {code: {} for code in voulus}
    motif = re.compile(r'<alim_code>\s*(\d+)\s*</alim_code>\s*<const_code>\s*(\d+)\s*</const_code>\s*<teneur>\s*(.*?)\s*</teneur>', re.S)
    for m in motif.finditer(lire('compo')):
        code, const = int(m.group(1)), int(m.group(2))
        if code in voulus and const in CONSTITUANTS:
            valeurs[code][CONSTITUANTS[const]] = teneur(m.group(3))

    lignes = [
        '// Généré par scripts/ciqual.py. Ne pas éditer à la main : corriger le script et relancer.',
        '// Source : Anses, table Ciqual 2020 (licence ouverte). Valeurs pour 100 g.',
        "import type { Ingredient } from '../domain/types';",
        '',
        'export const INGREDIENTS: Ingredient[] = [',
    ]
    for ident, nom, rayon, unite, piece, contient, code in INGREDIENTS:
        if code not in noms:
            raise SystemExit(f'code CIQUAL inconnu : {code} ({ident})')
        v = valeurs[code]
        calc = ''
        if v.get('kcal') is None and all(v.get(k) is not None for k in ('prot', 'gluc', 'lip')):
            v['kcal'] = round(4 * v['prot'] + 4 * v['gluc'] + 9 * v['lip'] + 2 * (v.get('fib') or 0) + 7 * (v.get('alc') or 0) + 3 * (v.get('acid') or 0), 1)
            calc = '+calc'
        complet = all(v.get(k) is not None for k in ('kcal', 'prot', 'gluc', 'lip'))
        pour100 = '{ kcal: %g, prot: %g, gluc: %g, lip: %g }' % (v['kcal'], v['prot'], v['gluc'], v['lip']) if complet else 'null'
        piece_txt = f' gParPiece: {piece},' if piece else ''
        contient_txt = ', '.join(f"'{c}'" for c in contient)
        nom_txt = nom.replace("'", "\\'")
        lignes.append(f"  // {code} {noms[code]}")
        lignes.append(f"  {{ id: '{ident}', nom: '{nom_txt}', rayon: '{rayon}', unite: '{unite}',{piece_txt} pour100: {pour100}, source: 'ciqual:{code}{calc}', contient: [{contient_txt}] }},")
        print(f'{ident:20} {code:6}{calc:6} {pour100:55} {noms[code]}')
    lignes += ['];', '']
    io.open(sortie, 'w', encoding='utf-8', newline='\n').write('\n'.join(lignes))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main(sys.argv[1], sys.argv[2])
