"""
Gera as versões do logo usadas no site a partir de marca/logo-original.png.
Uso: python3 marca/gerar-logos.py   (requer Pillow)
Se receber o logo em alta resolução ou em vetor, troque o arquivo original e rode de novo.
"""
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
ORIGINAL = RAIZ / "marca" / "logo-original.png"
SAIDA = RAIZ / "public" / "assets" / "marca"
SAIDA.mkdir(parents=True, exist_ok=True)


def sem_fundo(im):
    """Remove o fundo branco preservando as bordas suaves (cor-para-transparência)."""
    im = im.convert("RGBA")
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, _ = px[x, y]
            if min(r, g, b) >= 245:
                px[x, y] = (255, 255, 255, 0)
                continue
            alfa = max(255 - r, 255 - g, 255 - b) / 255
            cor = tuple(max(0, min(255, round(255 - (255 - c) / alfa))) for c in (r, g, b))
            px[x, y] = (*cor, round(alfa * 255))
    return im


def versao_clara(original, limpo):
    """Para fundo preto: partes cinza/pretas viram brancas; o laranja fica igual."""
    out = limpo.copy()
    po, pl = original.load(), out.load()
    for y in range(out.height):
        for x in range(out.width):
            r, g, b, _ = po[x, y]
            _, _, _, a = pl[x, y]
            if a and max(r, g, b) - min(r, g, b) <= 30:
                pl[x, y] = (246, 246, 246, min(255, round(a * 1.45)))
    return out


def caixa(im, filtro=lambda p: True):
    xs, ys = [], []
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            if px[x, y][3] > 20 and filtro((x, y)):
                xs.append(x)
                ys.append(y)
    return min(xs), min(ys), max(xs) + 1, max(ys) + 1


original = Image.open(ORIGINAL).convert("RGBA")
limpo = sem_fundo(original)
recorte = caixa(limpo)
recorte = (recorte[0] - 1, recorte[1] - 1, recorte[2] + 1, recorte[3] + 1)
escala = 3
for nome, im in [("logo-districell.png", limpo), ("logo-districell-claro.png", versao_clara(original, limpo))]:
    r = im.crop(recorte)
    r = r.resize((r.width * escala, r.height * escala), Image.LANCZOS)
    r.save(SAIDA / nome, optimize=True)
    print(nome, r.size)

# Ícone: só o desenho (sem o nome), centralizado num quadrado.
limite_icone = recorte[1] + round((recorte[3] - recorte[1]) * 0.62)
icone = limpo.crop(caixa(limpo, lambda p: p[1] < limite_icone))
lado = max(icone.size) + 4
quadrado = Image.new("RGBA", (lado, lado), (255, 255, 255, 0))
quadrado.paste(icone, ((lado - icone.width) // 2, (lado - icone.height) // 2), icone)
quadrado.resize((32, 32), Image.LANCZOS).save(RAIZ / "public" / "favicon.png", optimize=True)
quadrado.resize((192, 192), Image.LANCZOS).save(SAIDA / "icone-192.png", optimize=True)
fundo = Image.new("RGBA", (180, 180), (255, 255, 255, 255))
grande = quadrado.resize((140, 140), Image.LANCZOS)
fundo.paste(grande, (20, 20), grande)
fundo.convert("RGB").save(RAIZ / "public" / "apple-touch-icon.png", optimize=True)
print("ícones ok", icone.size)
