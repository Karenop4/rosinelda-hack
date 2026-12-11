# Decisiones Técnicas · Reto Rosinelda (VibeThon 2026)

Este documento registra las decisiones técnicas tomadas durante el desarrollo para trazabilidad en el README y el pitch.

## 1. Gestor de paquetes: `pnpm`
- Se utiliza `pnpm` en lugar de `npm`/`yarn` para mayor velocidad, determinismo (`pnpm-lock.yaml`) y consistencia con las prácticas del proyecto.

## 2. Paleta inicial (Vibe Pack pendiente)
- Al iniciar la Fase 0, el participante cuenta con los materiales de marca de La Rosinelda (`DOCUMENTO BRANDING ROSINELDA ORIGINAL con mockups.pdf`).
- Se adoptan los 3 colores principales del branding oficial de La Rosinelda como variables CSS base en `src/app/globals.css`:
  - `--primary`: `#E81F76` (Frambuesa Rosinelda)
  - `--secondary`: `#6BC4E8` (Celeste Helado)
  - `--accent`: `#F5CE3E` (Amarillo Mango)
- Ningún componente usa colores de marca escritos a mano; si se entrega un Vibe Pack adicional, basta con actualizar estas variables y el SVG en `public/vibe/logo.svg`.

## 3. Base de datos local para desarrollo y pruebas
- Se usa `@libsql/client` con `TURSO_DATABASE_URL=file:local.db` por defecto en desarrollo local y pruebas de integración, y la URL remota `libsql://...` + `TURSO_AUTH_TOKEN` en producción (Vercel).

## 4. Exclusión de binarios pesados en Git
- La carpeta `Rosinelda /` (videos `.mp4` y fotos de alta resolución) y el PDF de bases se excluyen de Git mediante `.gitignore` para mantener el repositorio limpio y liviano. Las imágenes del catálogo y promociones se subirán a Vercel Blob mediante `scripts/seed.ts`.
