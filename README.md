# Web de Bioplast

Sitio estático de **Bioplast Limitada** — fabricación nacional de piezas de plástico y bioplástico
PLA en Chile. HTML plano, sin build ni dependencias.

> *Lo que hoy importas, lo fabricamos acá.*

## Estructura

```
index.html                  Home: líneas de negocio, importar vs fabricar, capacidades, proceso
fabricacion.html            Fabricación para empresas: a quién le sirve, casos, 3D vs inyección, FAQ
envases.html                Envases y cubiertos de PLA + cartón, FAQ
materiales.html             PLA: propiedades medidas, compostabilidad, certificados del material
cotizar.html                Formulario de cotización + WhatsApp + contacto directo
politica-privacidad.html    Ley 19.628 / Ley 21.719
styles/bioplast.css         Sistema de diseño completo (único CSS)
assets/
  logo-bioplast.svg
  favicon-bioplast.svg
  og-bioplast.svg           Imagen para compartir en redes
  certificados/             Ficha técnica, FDA, RoHS y MSDS del filamento PLA+
robots.txt · sitemap.xml
.github/workflows/deploy-pages.yml
```

Para verlo en local basta abrir `index.html` en el navegador. No necesita servidor.

## Publicación

Cada push a `main` publica el sitio en GitHub Pages mediante
`.github/workflows/deploy-pages.yml` (Settings → Pages → Source: **GitHub Actions**).

## Criterios de contenido

- **No se nombra a clientes ni prospectos.** Los casos se describen por categoría; publicar un
  nombre requiere permiso de esa empresa.
- **Sin greenwashing.** El PLA se presenta como compostable en condiciones *industriales*, no como
  «biodegradable» a secas. Los PDF de `assets/certificados/` son informes de ensayo del filamento
  emitidos al fabricante del material, y el sitio los presenta como tales, no como certificación
  de producto terminado.
- **No se promete capacidad que no existe.** La inyección aparece como el salto de volumen, no
  como una máquina instalada.

## Pendientes

Marcados en el código con el comentario `COMPLETAR`.

1. **Dominio.** `bio-plast.cl` no resuelve en DNS todavía. Al registrarlo, crear un archivo
   `CNAME` en la raíz con el dominio. Mientras tanto, `canonical`, `og:url`, `og:image`,
   `sitemap.xml` y `robots.txt` apuntan a ese dominio y no a la URL de Pages.
2. **Correo de contacto.** Todo el sitio usa `contacto@bio-plast.cl`, que depende del dominio.
3. **Backend del formulario.** En `cotizar.html` la constante `WEBHOOK` está vacía. Mientras lo
   esté, el formulario no pierde el lead: arma el mensaje y abre WhatsApp. Para registrarlo,
   pegar ahí la URL de un webhook (por ejemplo n8n → Google Sheets).
4. **Fotos reales.** El sitio usa ilustraciones SVG. Mejora mucho con fotos propias: piezas
   terminadas sobre fondo claro, la impresora en marcha, una pieza en la mano para dar escala.
5. **Logo.** `assets/logo-bioplast.svg` es una reinterpretación vectorial del logo original;
   conviene reemplazarlo por la exportación oficial, manteniendo el nombre del archivo.
6. **Precios de referencia.** El sitio no publica precios hasta tener un costeo validado.
