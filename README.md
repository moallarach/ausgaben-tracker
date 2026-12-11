# Ausgaben-Tracker & Monatsauswertung

Persönliche Ausgabenverfolgung, Budgetverwaltung pro Kategorie und visuelle Monatsberichte – mit optionaler Echtzeit-Synchronisation über **Supabase** und Deployment über **GitHub + Netlify** (oder GitHub Pages).

## Funktionen

- Ausgaben erfassen, bearbeiten und löschen (Datum, Betrag, Kategorie, Notiz, Fixkosten)
- Monatsauswertung mit Budgetlimits pro Kategorie und Fortschrittsbalken
- Trendanalyse über mehrere Monate
- CSV-Import mit flexibler Spaltenzuordnung und CSV-Export
- Dark-/Light-Mode, mehrere Währungen (EUR, USD, MAD, CHF, GBP)
- **Ohne Login:** alles wird lokal im Browser gespeichert (offline nutzbar)
- **Mit Login:** geräteübergreifender Echtzeit-Abgleich über Supabase (Row Level Security)

## Lokal starten

**Voraussetzungen:** Node.js 20 oder neuer

```bash
npm install
npm run dev
```

Die App läuft dann auf `http://localhost:3000` – auch ohne Supabase-Konfiguration (dann rein lokal).

Optional für Cloud-Sync eine `.env.local` anlegen:

```env
VITE_SUPABASE_URL="https://DEIN-PROJEKT.supabase.co"
VITE_SUPABASE_ANON_KEY="DEIN_ANON_KEY"
```

## Deployment (genau wie die IZK-Kassel-App)

1. **Supabase-Projekt** erstellen (Region Frankfurt) und `supabase-setup.sql` im SQL-Editor ausführen.
2. **GitHub-Repository** anlegen und den Code hochladen.
3. **Netlify** mit dem Repository verbinden, Build `npm run build`, Publish `dist`.
4. Bei Netlify die Umgebungsvariablen `VITE_SUPABASE_URL` und `VITE_SUPABASE_ANON_KEY` setzen und deployen.

Die ausführliche Schritt-für-Schritt-Anleitung steht in **[ANLEITUNG-SUPABASE-NETLIFY.md](./ANLEITUNG-SUPABASE-NETLIFY.md)**.

Alternativ zu Netlify ist ein GitHub-Pages-Workflow enthalten (`.github/workflows/deploy-pages.yml`). Dafür im Repository unter **Settings → Secrets and variables → Actions** dieselben zwei Supabase-Werte als Secrets hinterlegen und unter **Settings → Pages** als Source „GitHub Actions“ wählen.

## Projektstruktur

```
src/
  components/        UI-Komponenten (Header, Formulare, Listen, Charts)
  lib/supabase.ts    Supabase-Client + Konfigurationsprüfung
  services/          StorageService (Cloud + lokaler Fallback)
  types.ts           Datenmodell
supabase-setup.sql   Datenbank, RLS und Realtime
netlify.toml         Netlify-Build-Konfiguration
```

## Sicherheit

- Nur der Supabase **anon/public** Key wird im Frontend verwendet.
- Row Level Security stellt sicher, dass jeder Nutzer ausschließlich seine eigenen Ausgaben und Einstellungen lesen/schreiben kann.
- Ohne gültige Supabase-Konfiguration bleibt die App vollständig lokal.
