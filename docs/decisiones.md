# Decisiones Técnicas · Reto Rosinelda (VibeThon 2026)

Este documento registra las decisiones técnicas tomadas durante el desarrollo para trazabilidad en el README y el pitch.

## 1. Gestor de paquetes: `pnpm`
- Se utiliza `pnpm` en lugar de `npm`/`yarn` para mayor velocidad, determinismo (`pnpm-lock.yaml`) y consistencia con las prácticas del proyecto.

## 2. Identidad visual oficial (Guía visual · La Rosinelda)
- Se incorporó el logotipo oficial `rosinelda_logo_Color.svg` en `public/vibe/logo.svg`, utilizado en el sitio promocional, login, barra lateral del panel y comprobantes imprimibles.
- Se aplicaron los **7 colores HEX exactos** de `Guía visual · La Rosinelda.pdf` únicamente mediante variables CSS en `src/app/globals.css`:
  - Marrón principal `#61340E` (`--foreground`), Marrón claro `#875C38` (`--muted-foreground`), Beige `#D9C090` (`--border`), Rojo `#BB1F34` (`--primary`), Amarillo `#FBD356` (`--accent`), Celeste `#7DCBE3` (`--secondary`), Blanco crema `#FFFFFF` (`--background`, `--card`).
- Tipografía: siguiendo la guía visual (*"Myriad Pro es una fuente comercial de Adobe y requiere licencia. Si no se puede usar en la web, usar Open Sans como respaldo"*), se configuró `Open Sans` vía `next/font/google`.

## 3. Base de datos local para desarrollo y pruebas
- Se usa `@libsql/client` con `TURSO_DATABASE_URL=file:local.db` por defecto en desarrollo local y pruebas de integración, y la URL remota `libsql://...` + `TURSO_AUTH_TOKEN` en producción (Vercel).

## 4. Exclusión de binarios pesados en Git
- La carpeta `Rosinelda /` (videos `.mp4` y fotos de alta resolución) y el PDF de bases se excluyen de Git mediante `.gitignore` para mantener el repositorio limpio y liviano. Las imágenes del catálogo y promociones se subirán a Vercel Blob mediante `scripts/seed.ts`.
