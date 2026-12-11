# Anleitung: Ausgaben-Tracker kostenlos auf Supabase + Netlify veröffentlichen

Diese Anleitung entspricht dem Setup der IZK-Kassel-App: **Supabase** als Datenbank, **GitHub** als Code-Repository und **Netlify** als Hosting. Alles ist dauerhaft kostenlos und ohne Kreditkarte nutzbar.

---

## Schritt 1: Kostenlose Supabase-Datenbank einrichten (ca. 3 Min.)

1. Gehe auf **[supabase.com](https://supabase.com)** und melde dich kostenlos an (z. B. mit Google oder E-Mail).
2. Klicke auf **„New Project“**:
   - **Name:** z. B. `ausgaben-tracker`
   - **Database Password:** sicheres Passwort notieren (wird nur für das Supabase-Dashboard gebraucht)
   - **Region:** `Frankfurt (eu-central-1)` (DSGVO-nah & schnell in Deutschland)
3. Warte ca. 1–2 Minuten, bis das Projekt bereit ist.
4. Öffne links im Menü **„SQL Editor“** → **„New query“**.
5. Kopiere den gesamten Inhalt der Datei **`supabase-setup.sql`** aus diesem Projekt in das Feld und klicke auf **„Run“**.
   - Damit werden die Tabellen `expenses` und `settings`, alle Indizes, die Zugriffsregeln (Row Level Security), die Realtime-Synchronisation und der `updated_at`-Trigger eingerichtet.
6. Öffne links im Menü **„Project Settings“** (Zahnrad) → **„API“** und kopiere zwei Werte:
   - **Project URL** (z. B. `https://xyz123.supabase.co`)
   - **anon / public key** (niemals den `service_role` Key verwenden!)

### E-Mail-Anmeldung vereinfachen (empfohlen)

Standardmäßig verlangt Supabase eine E-Mail-Bestätigung nach der Registrierung. Für den privaten Gebrauch kannst du das abschalten:

- **Authentication → Sign In / Providers → Email** → **„Confirm email“** deaktivieren → **Save**

Danach kann direkt nach der Registrierung synchronisiert werden. Alternativ bleibt die Bestätigung aktiv – die App zeigt dann einen entsprechenden Hinweis an.

> Optional: Unter **Authentication → URL Configuration** die spätere Netlify-URL als **Site URL** eintragen (z. B. `https://ausgaben-tracker.netlify.app`).

---

## Schritt 2: Code zu GitHub hochladen (ca. 2 Min.)

1. Erstelle auf **[github.com/new](https://github.com/new)** ein neues Repository, z. B. `ausgaben-tracker` (öffentlich oder privat).
2. Lade den Projektordner hoch. Mit Git im Terminal:

   ```bash
   git init
   git add .
   git commit -m "Ausgaben-Tracker mit Supabase"
   git branch -M main
   git remote add origin https://github.com/DEIN-BENUTZER/ausgaben-tracker.git
   git push -u origin main
   ```

   Alternativ kannst du den Ordner im Browser über **„Add file“ → „Upload files“** hochladen (ohne `node_modules` und `dist`).

---

## Schritt 3: App auf Netlify veröffentlichen (ca. 2 Min.)

1. Melde dich kostenlos auf **[netlify.com](https://netlify.com)** an.
2. Klicke auf **„Add new site“** → **„Import an existing project“** → **GitHub** und wähle dein Repository.
   - Die Datei `netlify.toml` stellt Build-Befehl (`npm run build`) und Zielordner (`dist`) automatisch ein.
3. Unter **„Environment variables“** (bzw. *Site configuration → Environment variables*) zwei Werte eintragen:
   - `VITE_SUPABASE_URL` = deine Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = dein Supabase `anon` public Key
4. Klicke auf **„Deploy site“** (bzw. *Deploys → Trigger deploy → Clear cache and deploy site*).

Nach dem Build ist die App unter einer URL wie `https://ausgaben-tracker.netlify.app` erreichbar.

---

## Schritt 4: Geräte verbinden

1. Öffne die Netlify-URL.
2. Tippe oben rechts auf **„Geräte-Sync“**.
3. Lege im Tab **„Neues Konto“** ein Konto mit E-Mail und Passwort an (oder melde dich an).
4. Wiederhole das auf dem Smartphone – beide Geräte sind nun in Echtzeit synchron.
5. Falls auf einem Gerät bereits lokale Ausgaben existieren: Im Sync-Dialog auf **„lokale Ausgaben in die Cloud übernehmen“** tippen.

---

## Optional: GitHub Pages statt Netlify

Das Repository enthält bereits den Workflow `.github/workflows/deploy-pages.yml`.

1. Im Repository unter **Settings → Secrets and variables → Actions** anlegen:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
2. Unter **Settings → Pages** als **Source** „GitHub Actions“ auswählen.
3. Auf `main` pushen – der Workflow baut die App und veröffentlicht sie unter
   `https://DEIN-BENUTZER.github.io/ausgaben-tracker/`.

---

## Wichtige Hinweise

- **Nur den `anon`/public Key** verwenden. Der `service_role` Key darf niemals ins Frontend.
- Die Daten sind durch **Row Level Security** geschützt: Jeder Nutzer sieht nur seine eigenen Ausgaben.
- Ohne gesetzte Supabase-Variablen funktioniert die App weiterhin vollständig lokal (offline).
- Alle Änderungen werden nach einem `git push` automatisch neu deployed.
