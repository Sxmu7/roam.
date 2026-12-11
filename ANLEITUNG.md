# ROAM – Anleitung

Kurz und ohne Fachchinesisch: wie ROAM live geht, wie du Dinge änderst und wo was liegt.

---

## 1. Was läuft gerade?

- **Live-Adresse:** https://roam-travel-teal.vercel.app (Vercel-Projekt `roam-travel`)
- Ohne Datenbank läuft ROAM als **Demo** mit 23 erfundenen Reisenden („Demo-Profil“).
- Sobald Supabase angeschlossen ist (Schritt 2), wird ROAM zur **echten App**: Anmeldung per E-Mail, echte Profile, Likes, Matches, Chat in Echtzeit, Foto-Upload.

### Auf dem Handy wie eine App (PWA)
- **iPhone:** Seite in **Safari** öffnen → **Teilen** → **Zum Home-Bildschirm** → **Hinzufügen**.
- **Android (Chrome):** Menü **⋮** → **App installieren**, oder einfach den Hinweis in der App antippen.
- Danach startet roam. im Vollbild mit eigenem Icon und Startbild, ohne Browser-Leiste. Ohne Netz zeigt sie zuletzt geladene Seiten und einen Offline-Hinweis.
- In der App unter **Du → App → roam. installieren** erscheint die Anleitung jederzeit wieder.
- Icons und Startbilder liegen in `public/icons/` und werden mit `scripts/gen-icons.mjs` erzeugt.

---

## 2. Echte App einschalten (einmalig, ca. 10 Minuten)

### a) Supabase-Projekt anlegen
1. Auf **supabase.com** einloggen → **New project**.
2. Name: `roam`, Region: **Frankfurt (eu-central-1)**, ein Datenbank-Passwort vergeben (gut aufheben, brauchst du hier aber nicht).

### b) Datenbank einrichten
1. Im Supabase-Projekt links auf **SQL Editor** → **New query**.
2. Die Datei **`supabase/setup.sql`** komplett öffnen, alles kopieren, einfügen, **Run** klicken.
3. Unten sollte „Success“ stehen. Die Datei darf später erneut ausgeführt werden (zum Beispiel nach Updates). Dabei geht nichts kaputt.

### c) Login-Links freischalten
**Authentication → URL Configuration**
- **Site URL:** `https://roam-travel-teal.vercel.app`
- **Redirect URLs** → hinzufügen: `https://roam-travel-teal.vercel.app/auth/callback`

### d) Die zwei Werte an Claude geben
**Project Settings → API** (bzw. „Data API“ / „API Keys“):
- **Project URL** (sieht aus wie `https://abcd1234.supabase.co`)
- **anon public** Key (langer Text, beginnt meist mit `eyJ…`). Dieser Schlüssel ist öffentlich und darf in den Chat.

⚠️ **Niemals** den `service_role`-Key weitergeben, der ist geheim.

Claude trägt beides in Vercel ein und deployt neu. Fertig.

---

## 3. Dinge selbst ändern: wo liegt was?

| Was du ändern willst | Datei |
| --- | --- |
| Farben | `src/app/globals.css` (oben, z. B. `--color-papaya: #FF593D;`) |
| Texte (Deutsch) | `messages/de.json` – andere Sprachen: `en.json`, `es.json`, `fr.json`, `it.json`, `nl.json`, `pt-PT.json`, `pt-BR.json` |
| Reiseziele (Städte, Länder, Fotos) | `src/data/destinations.ts` – danach `npm run db:seed` ausführen, damit `supabase/setup.sql` aktualisiert wird |
| Übersetzte Städtenamen (z. B. „Lissabon“) | `src/data/destinations.ts`, Abschnitt `CITY_NAMES` |
| Heimatländer & Städte im Onboarding | `src/data/places.ts` |
| Demo-Reisende | `src/data/profiles.ts` |
| Demo-Konto „Alex“ | `src/data/demo-account.ts` |
| Fotos / Bildlook | `src/data/photos.ts` |
| Onboarding-Fragen | `src/components/onboarding/` |
| Einzelne Screens | `src/components/` (z. B. `DiscoverScreen.tsx`, `ChatScreens.tsx`, `TripsScreen.tsx`) |
| Datenbank-Regeln | `supabase/migrations/` (danach `npm run db:seed`) |
| Impressum, Datenschutz, AGB | `src/content/legal.ts` – **oben deine Daten eintragen** (Name, Adresse, E-Mail) |
| Reisegruppen & Treffen | `src/components/GroupScreens.tsx`, Logik in `src/lib/community.ts` |
| Städte-Seiten (für Google) | `src/app/city/` – welche Städte: `src/lib/cities.ts` |
| Teilen-Vorschaubild | `src/app/api/og/route.tsx` |
| Admin / Moderation | `src/components/AdminScreen.tsx` (Seite `/admin`) |
| Weltkarte bei Reisen | `src/components/TripMap.tsx` |

**Am einfachsten:** Sag Claude einfach in normalen Worten, was du willst, zum Beispiel „Mach den Button auf der Startseite größer“ oder „Füge Kapstadt-Fotos hinzu“. Claude ändert, testet und deployt.

---

## 3b. Neue Funktionen in diesem Update

| Funktion | Wo in der App | Was du dafür tun musst |
| --- | --- | --- |
| **Reisegruppen** pro Stadt und Monat mit Gruppenchat | Chats (oben) und bei jeder Reise „Reisegruppe“ | nichts |
| **Treffen** planen (mit Platzlimit) | in der Reisegruppe → Tab „Treffen“ | nichts |
| **Reise teilen** (Link mit schönem Vorschaubild) | Reisen → Ziel → Teilen-Symbol | nichts |
| **Weltkarte** der Route | Reisen → eine Reise öffnen | nichts |
| **Städte-Seiten** für Google (`/city`, `/city/lisbon` …) | öffentlich, ohne Login | nichts |
| **Freunde einladen** + Abzeichen „Founding roamer“ ab 3 Freunden | Du → Community | nichts |
| **Selfie-Verifizierung** | Du → Community → Verifizieren | Admin werden (siehe unten), um Selfies zu prüfen |
| **Moderation** von Meldungen und Selfies | `/admin` (Link unter Du → Rechtliches) | Admin werden (siehe unten) |
| **Impressum, Datenschutz, AGB** | Login-Seite unten und Du → Rechtliches | **Deine Daten in `src/content/legal.ts` eintragen und von einer Anwältin/einem Anwalt prüfen lassen** |
| **Push-Benachrichtigungen** | Du → Community → Benachrichtigungen | Schlüssel anlegen (siehe unten) – sonst nur in der Demo |
| **Besucherstatistik** | Vercel-Dashboard → Analytics | im Vercel-Projekt einmal „Enable“ bei Analytics und Speed Insights klicken |
| **Fehler-Protokoll** | Vercel-Dashboard → Logs, nach `roam/client-error` filtern | nichts |
| **Eigene Fotos** statt Unsplash | überall | `npm run photos` (lädt die Demo-Fotos nach `public/photos/`) oder eigene Bilder dort ablegen |
| **Eigene Domain** | – | in Vercel unter Settings → Domains hinzufügen, dann `NEXT_PUBLIC_SITE_URL=https://deine-domain.de` setzen |

### Admin werden (einmalig)
Im Supabase **SQL Editor** ausführen (mit deiner Login-E-Mail):

```sql
insert into public.admins (user_id) select id from auth.users where email = 'du@example.com';
```

### Push-Benachrichtigungen einschalten (optional, ca. 10 Minuten)
1. Im Terminal: `npx web-push generate-vapid-keys` – ergibt einen Public und einen Private Key.
2. In Vercel unter **Settings → Environment Variables** eintragen:
   `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (z. B. `mailto:du@deine-domain.de`),
   `PUSH_WEBHOOK_SECRET` (beliebiges langes Passwort) und `SUPABASE_SERVICE_ROLE_KEY` (Supabase → Settings → API, **geheim halten**).
3. In Supabase: **Database → Webhooks → Create** – Tabelle `notifications`, Ereignis `Insert`, Typ HTTP Request, Methode POST,
   URL `https://deine-domain/api/push`, Header `x-roam-secret` = dein `PUSH_WEBHOOK_SECRET`.
4. Neu deployen. Auf dem iPhone funktionieren Benachrichtigungen nur, wenn roam. zum Home-Bildschirm hinzugefügt wurde.

### Nach dem Entpacken dieses Updates
1. `npm install` (neue Pakete: Vercel Analytics, Speed Insights, web-push).
2. In Supabase den kompletten Inhalt von `supabase/setup.sql` noch einmal im SQL Editor ausführen. Das ist gefahrlos, bestehende Daten bleiben erhalten.
3. Deployen wie gewohnt.

---

## 4. Lokal ausprobieren (optional)

Voraussetzung: Node.js 20 oder neuer.

```bash
npm install
npm run dev
```

Dann http://localhost:3000 öffnen. Ohne `.env.local` läuft die Demo.
Für die echte App `.env.example` nach `.env.local` kopieren und die zwei Supabase-Werte eintragen.

Prüfen, ob alles heil ist:

```bash
npm test          # automatische Tests
npm run typecheck # Code-Prüfung
npm run build     # Produktions-Build
```

---

## 5. Neue Version online stellen

- **Jetzt:** Du bekommst Änderungen als ZIP, entpackst sie in deinen Projektordner (Dateien überschreiben) und lädst die neue Version hoch, z. B. mit `npx vercel deploy --prod`.
- **Besser (empfohlen):** GitHub verbinden. Dann geht jede Änderung automatisch live:
  1. Auf github.com ein leeres privates Repo `roam` anlegen.
  2. In Claude unter **Settings → Connectors** GitHub verbinden.
  3. Claude Bescheid geben. Claude pusht den Code und verbindet das Repo mit Vercel.

---

## 6. Gut zu wissen

- **Datenschutz:** Genaue Standorte werden nie angezeigt oder gespeichert, nur Entfernungsbereiche („unter 1 km“). Nearby funktioniert nur während einer aktiven Reise am Zielort und nur mit Zustimmung.
- **Fotos der Demo** kommen von Unsplash. Für den echten Start eigene oder lizenzierte Fotos verwenden.
- **Leere Entdecken-Seite?** In der echten App siehst du nur echte Nutzer mit überlappenden Reisen. Am Anfang gibt es noch keine.
- **Mehr technische Details:** `README.md` (Englisch).
