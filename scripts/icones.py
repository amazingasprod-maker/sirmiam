"""Dessine les icônes de l'app (une boîte, son couvercle, une portion braise).

Usage : python -I scripts/icones.py public
Aucune dépendance : le PNG est écrit à la main (zlib + struct). Les formes sont
des rectangles droits, donc nets à toutes les tailles sans lissage.
"""
import struct
import sys
import zlib

FOND, BLANC, BRAISE = (5, 5, 5), (255, 255, 255), (255, 74, 28)

# rectangles sur une grille de 512 : (x0, y0, x1, y1, couleur), dessinés dans l'ordre
FORMES = [
    (216, 286, 416, 386, BRAISE),  # la portion
    (82, 136, 430, 164, BLANC),  # bord haut
    (82, 372, 430, 400, BLANC),  # bord bas
    (82, 136, 110, 400, BLANC),  # bord gauche
    (402, 136, 430, 400, BLANC),  # bord droit
    (82, 208, 430, 236, BLANC),  # le couvercle
]


def png(pixels, taille):
    def bloc(nom, corps):
        return struct.pack('>I', len(corps)) + nom + corps + struct.pack('>I', zlib.crc32(nom + corps) & 0xFFFFFFFF)

    lignes = b''.join(b'\x00' + bytes(c for px in pixels[y] for c in px) for y in range(taille))
    return b'\x89PNG\r\n\x1a\n' + bloc(b'IHDR', struct.pack('>IIBBBBB', taille, taille, 8, 2, 0, 0, 0)) + bloc(b'IDAT', zlib.compress(lignes, 9)) + bloc(b'IEND', b'')


def dessiner(taille, echelle=1.0):
    """echelle < 1 : le dessin est réduit autour du centre (icône « maskable », zone sûre)."""
    pixels = [[FOND] * taille for _ in range(taille)]
    k = taille / 512
    vers = lambda v: round((256 + (v - 256) * echelle) * k)
    for x0, y0, x1, y1, couleur in FORMES:
        for y in range(vers(y0), vers(y1)):
            pixels[y][vers(x0):vers(x1)] = [couleur] * (vers(x1) - vers(x0))
    return png(pixels, taille)


if __name__ == '__main__':
    dossier = sys.argv[1]
    for nom, taille, echelle in [('icon-512.png', 512, 1.0), ('icon-192.png', 192, 1.0), ('apple-touch-icon.png', 180, 1.0), ('icon-maskable-512.png', 512, 0.72)]:
        with open(f'{dossier}/{nom}', 'wb') as f:
            f.write(dessiner(taille, echelle))
        print(nom, taille)
