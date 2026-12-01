# Web de Bioplast

Sitio estático de **Bioplast Limitada**: fabricación nacional de piezas de plástico y bioplástico
PLA en Chile. HTML plano, sin build. Las únicas dependencias externas son Google Fonts y, solo en la
portada, three.js desde jsdelivr para el charm 3D.

> *Lo que hoy importas, lo fabricamos acá.*

## Estructura

```
index.html                  Portada: líneas de negocio, charm 3D personalizable, importar vs fabricar,
                            capacidades, proceso, el PLA sin cuento
fabricacion.html            Fabricación para empresas: a quién, 3 casos con foto, calculadora 3D vs inyección,
                            personalización, cómo empezar, FAQ
envases.html                Envases y cubiertos de PLA + cartón (acento kraft), FAQ
materiales.html             PLA: propiedades (contadores), fin de vida (pestañas), certificados
cotizar.html                Formulario de cotización + WhatsApp + contacto directo (acepta ?tipo=piezas|envases)
politica-privacidad.html    Ley 19.628 / Ley 21.719
styles/bioplast.css         Sistema de diseño completo (único CSS)
assets/
  js/bioplast.js            Menú, animaciones al entrar, contadores, línea de tiempo, calculadora, pestañas, FAQ
  js/charm3d.js             Charm 3D (three.js 0.160, se carga solo al acercarse a la sección)
  3d/charm-font.json        Droid Sans Bold (Apache 2.0) recortada a A-Z, Ñ, 0-9 y &
  img/                      Fotos en WebP, dos tamaños: <nombre>-s.webp (800 px) y <nombre>.webp (1536 px)
  hoja.svg, equis.svg, mas.svg   Íconos que usa el CSS
  logo-bioplast.svg · favicon-bioplast.svg · og-bioplast.svg
  certificados/             Ficha técnica, FDA, RoHS y MSDS del filamento PLA+
herramientas/
  preparar-imagenes.py      Pasa fotos (PNG/JPG) a los dos WebP de assets/img
robots.txt · sitemap.xml
.github/workflows/deploy-pages.yml
```

Para verlo en local hace falta un servidor (el charm 3D carga módulos y un JSON, que el navegador
bloquea desde `file://`):

```
py -m http.server 8765
```

y abrir `http://localhost:8765/`.

## Diseño

- **Tipografía:** Instrument Serif (titulares, con la segunda parte en cursiva verde), Hanken Grotesk
  (texto e interfaz) e IBM Plex Mono (datos, etiquetas y números).
- **Color, en tres roles y nada más:**
  - Bosque `#1E5B38` / tinta `#0E2418`: la marca (botones, fondos oscuros, títulos).
  - Hoja `#7FBF3F`: acento, **solo sobre fondo oscuro o como relleno**. Sobre fondo claro el verde
    que se lee es `--moss` `#4C7A24` (contraste AA).
  - Kraft `#A8743A`: **solo** la línea de envases y el cartón.
  - Neutros cálidos (papel `#F6F3EC`), nunca blanco puro de fondo ni negro.
- **Movimiento:** aparición al entrar en pantalla, cinta que corre, línea de tiempo que se llena al bajar,
  paralaje suave. Todo respeta `prefers-reduced-motion` y el sitio se lee completo sin JS.
- **Interactivo:** charm 3D (letra, color y acabado), calculadora de 3D vs inyección con curvas
  ilustrativas, pestañas de fin de vida del PLA, preguntas que se abren con animación.

## Imágenes

Las fotos actuales son **imágenes referenciales generadas con IA** (OpenAI gpt-image-2, diciembre de
2026) y llevan la marca «Imagen referencial»; el pie del sitio lo aclara. Muestran el tipo de producto,
no piezas de un cliente ni capacidad que no exista (la inyección se ilustra con un dibujo, no con una
foto de máquina).

Para reemplazar una por una foto real: dejar la foto con el **mismo nombre** (`hero`, `charms`,
`soporte`, `piezas`, `impresion`, `envases`, `cucharitas`, `carton`, `origen`, `taller`, `hoja`) en una
carpeta y correr

```
py herramientas/preparar-imagenes.py <carpeta>
```

Después, quitar el `<span class="ref">Imagen referencial</span>` de esa imagen en el HTML.

## Publicación

Cada push a `main` publica el sitio en GitHub Pages mediante
`.github/workflows/deploy-pages.yml` (Settings → Pages → Source: **GitHub Actions**).
Hoy se ve en https://3dcommercecl.github.io/bioplast-web/.

## Criterios de contenido

- **No se nombra a clientes ni prospectos.** Los casos se describen por categoría; publicar un
  nombre requiere permiso de esa empresa.
- **Sin greenwashing.** El PLA se presenta como compostable en condiciones *industriales*, no como
  «biodegradable» a secas. Los PDF de `assets/certificados/` son informes de ensayo del filamento
  emitidos al fabricante del material, y el sitio los presenta como tales, no como certificación
  de producto terminado.
- **No se promete capacidad que no existe.** La inyección aparece como el salto de volumen, no
  como una máquina instalada. Las curvas de la calculadora son ilustrativas y lo dicen.
- **Poco texto.** Cada sección dice una idea; el detalle va en las preguntas frecuentes.

## Pendientes

Marcados en el código con el comentario `COMPLETAR`.

1. **Dominio.** `bio-plast.cl` no resuelve en DNS todavía. Al registrarlo, crear un archivo
   `CNAME` en la raíz con el dominio. Mientras tanto, `canonical`, `og:url`, `og:image`,
   `sitemap.xml` y `robots.txt` apuntan a ese dominio y no a la URL de Pages.
2. **Correo de contacto.** Todo el sitio usa `contacto@bio-plast.cl`, que depende del dominio.
3. **Backend del formulario.** En `cotizar.html` la constante `WEBHOOK` está vacía. Mientras lo
   esté, el formulario no pierde el lead: arma el mensaje y abre WhatsApp. Para registrarlo,
   pegar ahí la URL de un webhook (por ejemplo n8n → Google Sheets).
4. **Fotos reales.** Reemplazar las referenciales (ver «Imágenes»): piezas terminadas sobre fondo
   claro, la impresora en marcha, una pieza en la mano para dar escala.
5. **Logo.** `assets/logo-bioplast.svg` es una reinterpretación vectorial del logo original;
   conviene reemplazarlo por la exportación oficial, manteniendo el nombre del archivo.
6. **Precios de referencia.** El sitio no publica precios hasta tener un costeo validado.
7. **Imagen para compartir.** `og-bioplast.svg` es SVG, que WhatsApp, Facebook y LinkedIn no
   muestran: conviene una versión JPG de 1200 × 630 cuando exista el dominio.
