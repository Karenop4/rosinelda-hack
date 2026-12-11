# Inventario de Materiales · VibeThon 2026 · Reto Rosinelda

> Inventario generado al inicio de la **Fase 0**.

## 1. Documentos oficiales y de marca
| Archivo | Descripción | Uso en el proyecto |
|---|---|---|
| `VibeThon 2026 - Bases Oficiales .pdf` | Bases oficiales del reto (IEEE Computer Society UTN SBC). | Referencia maestra de requisitos, evaluación y reglas. |
| `Rosinelda /DOCUMENTO BRANDING ROSINELDA ORIGINAL con mockups.pdf` | Manual/documento de identidad visual y mockups de La Rosinelda (duplicado en `Copia de DOCUMENTO BRANDING ROSINELDA ORIGINAL con mockups.pdf`). | Referencia de identidad, historia y estilo de la marca patrocinadora. |
| `Rosinelda /Fonts/MyriadPro-Bold.otf` | Tipografía corporativa de marca. | Referencia de branding (se evaluará si usarla en títulos o fuentes web estándar). |

## 2. Recursos gráficos de La Rosinelda
| Archivo | Descripción | Uso en el proyecto |
|---|---|---|
| `Rosinelda /Copia de foto perfil y portada ROSINELDA_Mesa de trabajo 1.png` | Arte de perfil/logo de La Rosinelda. | Footer del sitio público / patrocinador y Open Graph. |
| `Rosinelda /Copia de foto perfil y portada ROSINELDA-04.png` | Variante de perfil/portada. | Sitio público (sección historia / branding). |
| `Rosinelda /Copia de foto perfil y portada ROSINELDA_Mesa de trabajo 1 copia 3.jpg` | Portada de La Rosinelda. | Hero / banner promocional del sitio público. |
| `Rosinelda /Copia de foto portada ROSINELDA v2.0-07.jpg` | Portada v2.0 de La Rosinelda. | Hero / Open Graph del sitio público. |
| `Rosinelda /Links/FRUTAS ALTA-03.png` | Composición de frutas en alta resolución. | Decoración / fondo en sitio público. |
| `Rosinelda /Links/FRUTAS DESENFOCADAS-03.png` | Composición de frutas desenfocadas. | Fondo sutil en secciones del sitio público. |
| `Rosinelda /Links/PRODUCTOS-03.png` | Composición de productos. | Banner / sección de menú o promociones. |

## 3. Fotografías de productos (`Rosinelda /FOTOS DE PRODUCTO/`)
- **`fotografias exportadas/`**: 20 carpetas con fotos reales en JPG (nota: contienen archivos ocultos `._*` de macOS que deben ignorarse):
  1. `01 copa rosinelda`
  2. `02 copa tropical`
  3. `03 copa amor`
  4. `04 copa mix`
  5. `05 copa payaso`
  6. `06 banana split`
  7. `07 fresas con crema`
  8. `08 duraznos con crema`
  9. `09 ensalada de frutas`
  10. `10 copa frisky`
  11. `11 Frozen de sabores`
  12. `12 Granizados de sabores`
  13. `13 Granizado natural`
  14. `14 Helados de palo`
  15. `15 sanduches`
  16. `16 crepes`
  17. `17 waffles`
  18. `18 desayuno`
  19. `19 afogato`
  20. `20 late frio`
  - **Uso:** Subir las fotos seleccionadas a **Vercel Blob** en el `seed.ts` para poblar el catálogo real (POS y sitio público).
- **`ARTES FOTOGRÁFICOS/`**: 21 artes promocionales (`ARTES Rosinelda 1ra parte-01..12.jpg`, `2da parte-01..09.jpg`).
  - **Uso:** Imágenes para promociones activas y galería del sitio público (subidas a Vercel Blob).

## 4. Videos (`Rosinelda /VIDEO PRODUCTOS/`)
- **`video individuales horizontal/`**: 20 videos `.mp4` por producto.
- **`video horizontal/video producto completo final 1.mp4`**: Video horizontal completo.
- **`video vertical/video productos vertical.mp4`**: Video vertical completo.
- **Uso:** Opcional para el sitio público o material de apoyo; no subir archivos pesados al repositorio Git (mantener fuera del repo o subir solo si es ligero a Vercel Blob).

---

## 5. Pendiente de confirmar (Vibe Pack)
Al momento del inventario **no se encontraron en la carpeta** los archivos del **Vibe Pack**:
- [ ] **Logotipo SVG** del Vibe Pack (para `public/vibe/`).
- [ ] **Paleta de 3 colores HEX** del Vibe Pack (para variables CSS en `globals.css`).
- [ ] **Micro-animación o componente obligatorio** del Vibe Pack (para `src/components/vibe/`).

> **Nota sobre Git:** La carpeta `Rosinelda /` contiene videos y fotos pesadas. Se recomienda agregarla a `.gitignore` (o no commitear los binarios pesados) y subir únicamente las imágenes optimizadas necesarias a Vercel Blob mediante el seed.
