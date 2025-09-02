# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Package Manager

This project uses **pnpm** exclusively. Use `pnpm` for all package management operations.

## Commands

**Development:**

- `pnpm dev` - Start development server with Turbopack
- `pnpm build` - Build production bundle with Turbopack
- `pnpm start` - Start production server
- `pnpm lint` - Run ESLint

**Key Notes:**

- All build commands use Turbopack (`--turbopack` flag) for faster compilation
- Development server runs on http://localhost:3000

## Architecture Overview

This is a **Next.js 15.5.2** application using **React 19.1.0** with the App Router architecture:

- **App Router Structure**: Uses `src/app/` directory with file-based routing
- **Root Layout**: `src/app/layout.tsx` defines HTML structure, font loading, and global metadata
- **Home Page**: `src/app/page.tsx` contains the main landing page
- **Server Components**: All components are React Server Components by default
- **TypeScript**: Strict TypeScript configuration with Next.js plugin integration

## Styling & UI

- **Tailwind CSS v4**: Configured via `@tailwindcss/postcss` in `postcss.config.mjs`
- **Fonts**: Geist Sans and Geist Mono from Google Fonts, loaded in `layout.tsx`
- **Dark Mode**: CSS custom properties in `globals.css` with `prefers-color-scheme` media queries
- **Global Styles**: Defined in `src/app/globals.css` using Tailwind's `@import`

## Configuration Details

**TypeScript:**

- Path alias: `@/*` maps to `./src/*`
- Target: ES2017 with strict mode enabled
- JSX: preserve mode for Next.js processing

**ESLint:**

- Flat config format (`eslint.config.mjs`)
- Extends `next/core-web-vitals` and `next/typescript`
- Ignores build directories and generated files

**Next.js:**

- Minimal config in `next.config.ts`
- Uses App Router by default
- Image optimization enabled
- Font optimization with `next/font`

## Project Structure

```
src/
  app/
    favicon.ico          # App favicon
    globals.css          # Global Tailwind styles + CSS custom properties
    layout.tsx           # Root layout with fonts and metadata
    page.tsx             # Home page component
eslint.config.mjs        # ESLint flat configuration
next.config.ts           # Next.js configuration
package.json             # pnpm scripts and dependencies
postcss.config.mjs       # PostCSS with Tailwind plugin
tsconfig.json            # TypeScript configuration
```

## Development Conventions

- **Component Location**: Page components live in `src/app/` following App Router conventions
- **Styling Approach**: Utility-first with Tailwind classes; global styles in `globals.css`
- **Font Variables**: CSS custom properties (`--font-geist-sans`, `--font-geist-mono`) available globally
- **Image Assets**: Static assets in `public/` directory, referenced with absolute paths
- **Color Scheme**: Uses CSS custom properties for `--background` and `--foreground` with dark mode support
