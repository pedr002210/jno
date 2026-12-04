#!/usr/bin/env python3
"""
Importa fotos de produtos para o site.

Uso:
    python3 scripts/fotos.py "C:/caminho/da/pasta/de/fotos"

A pasta pode ter subpastas. Cada arquivo precisa começar com o Cód. Interno do
produto, seguido de " - " e do nome (ex.: "10101 - BATERIA IPHONE 11 KING FAST.webp").
Aceita .webp, .jpg, .jpeg e .png.

Para cada foto, grava duas versões em public/assets/produtos:
    <codigo>.webp      foto grande (até 500 px), usada ao ampliar
    p/<codigo>.webp    miniatura (160 px), usada nas listas e no carrinho

Uma foto nova com o mesmo código substitui a anterior. Depois rode
`npm run build` e publique de novo. Requer Pillow (pip install Pillow).
"""
import re
import sys
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
DESTINO = RAIZ / "public" / "assets" / "produtos"
EXTENSOES = {".webp", ".jpg", ".jpeg", ".png"}
NOME = re.compile(r"^(\d+)\s*-\s*")


def salvar(imagem: Image.Image, lado: int, arquivo: Path, qualidade: int) -> None:
    copia = imagem.copy()
    copia.thumbnail((lado, lado), Image.LANCZOS)
    arquivo.parent.mkdir(parents=True, exist_ok=True)
    copia.save(arquivo, "WEBP", quality=qualidade, method=6)


def principal() -> int:
    if len(sys.argv) != 2:
        print(__doc__)
        return 1
    origem = Path(sys.argv[1])
    if not origem.is_dir():
        print(f"Pasta não encontrada: {origem}")
        return 1

    feitas, ignoradas, vistos = 0, [], {}
    for arquivo in sorted(origem.rglob("*")):
        if not arquivo.is_file() or arquivo.suffix.lower() not in EXTENSOES:
            continue
        m = NOME.match(arquivo.name)
        if not m:
            ignoradas.append(f"{arquivo.name} (o nome não começa com o código)")
            continue
        codigo = m.group(1)
        if codigo in vistos:
            ignoradas.append(f"{arquivo.name} (código {codigo} repetido; ficou {vistos[codigo]})")
            continue
        try:
            with Image.open(arquivo) as im:
                im = im.convert("RGB")
                salvar(im, 500, DESTINO / f"{codigo}.webp", 80)
                salvar(im, 160, DESTINO / "p" / f"{codigo}.webp", 78)
        except OSError as erro:
            ignoradas.append(f"{arquivo.name} (não abriu: {erro})")
            continue
        vistos[codigo] = arquivo.name
        feitas += 1

    print(f"{feitas} foto(s) importada(s) para {DESTINO.relative_to(RAIZ)}")
    for item in ignoradas:
        print(f"  ignorada: {item}")
    print("Agora rode: npm run build")
    return 0


if __name__ == "__main__":
    sys.exit(principal())
