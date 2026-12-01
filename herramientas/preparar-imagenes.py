"""Pasa las imágenes del sitio a WebP en dos tamaños (para srcset).

Uso:
    py herramientas/preparar-imagenes.py <carpeta con PNG/JPG>

Por cada archivo <nombre>.png|jpg deja en assets/img/:
    <nombre>-s.webp   lado mayor de 800 px  (celular)
    <nombre>.webp     lado mayor de 1536 px (computador)

Para reemplazar una imagen referencial por una foto real basta con poner la foto
con el mismo nombre (hero, charms, envases, ...) en la carpeta y volver a correrlo.
"""
import sys
from pathlib import Path

from PIL import Image, ImageOps

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "assets" / "img"
TAMANOS = {"-s": 800, "": 1536}
CALIDAD = 80


def preparar(origen: Path):
    im = ImageOps.exif_transpose(Image.open(origen)).convert("RGB")
    for sufijo, lado in TAMANOS.items():
        copia = im.copy()
        copia.thumbnail((lado, lado), Image.LANCZOS)
        destino = SALIDA / f"{origen.stem}{sufijo}.webp"
        copia.save(destino, "WEBP", quality=CALIDAD, method=6)
        print(f"{destino.relative_to(RAIZ)}  {copia.width}x{copia.height}  {destino.stat().st_size // 1024} KB")


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    carpeta = Path(sys.argv[1])
    SALIDA.mkdir(parents=True, exist_ok=True)
    archivos = sorted(p for p in carpeta.iterdir() if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"})
    if not archivos:
        sys.exit(f"No hay imágenes en {carpeta}")
    for p in archivos:
        preparar(p)


if __name__ == "__main__":
    main()
