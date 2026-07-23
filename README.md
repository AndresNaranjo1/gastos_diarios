# Mis gastos

Web minimalista para registrar gastos y ver resúmenes diarios, semanales y mensuales. Sin base de datos: los datos se guardan en el navegador (localStorage).

## Stack

- React + Vite + TypeScript
- Tailwind CSS

## Uso

```bash
npm install
npm run dev
```

Abre http://localhost:5173

## Sincronización entre dispositivos (opcional)

Usa Supabase (plan gratuito) para compartir gastos entre PC y celular:

1. Crea un proyecto en https://supabase.com
2. En el SQL Editor, ejecuta el contenido de `supabase.sql`
3. Copia `.env.example` a `.env` y pon tu `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (Settings → API)
4. En la app, escribe el mismo "código de sincronización" en todos tus dispositivos

Sin estas variables, la app funciona solo con localStorage.

## Scripts

- `npm run dev` — servidor de desarrollo
- `npm run build` — build de producción
- `npm run lint` — linter (oxlint)
