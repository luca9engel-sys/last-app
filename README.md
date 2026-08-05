# LAST

Trainingslog für Kraftsport. Next.js 14 (App Router), Tailwind mit
eigenem Token-System, Lucide.

## Was diese Version ausmacht

**Eigenes Design-System statt Tailwind-Standardskala.**
Eigene Farbskala (leichter Blaustich in den dunklen, Warmstich in den
hellen Werten), eigene Schattenstufen, eigene Radien, eigene
Bewegungskurven. Genau der Punkt, an dem "sieht aus wie jede andere
Tailwind-App" aufhört. Alles in `app/globals.css` und
`tailwind.config.js` an einer Stelle definiert.

**Echter Navigations-Stack.**
`lib/nav.js` — jeder Drill-down ist ein eigener Eintrag mit eigenem
Scroll-Zustand. Übergänge laufen über die native View Transitions API
(Safari 18+, kein Zusatzpaket). Wo der Browser sie nicht kennt,
springt der Screen ohne Animation um.

**Blockstruktur statt flacher Übungsliste.**
Jede Routine gliedert sich in Aufwärmen / Hauptteil / Abschluss.
Mobilitätsarbeit ist damit Teil jeder Einheit statt eines separaten
Termins, den man auslässt.

**Stepper statt Freitextfelder.**
Die alte Zahleneingabe hatte auf dem iPhone ein Mis-Tap-Problem —
schmale Felder nebeneinander, iOS-eigenes Verhalten am Feldrand.
Jetzt klar getrennte Ziele mit Halte-Beschleunigung. Die Zahl selbst
bleibt für Direkteingabe antippbar.

**Zwei Themes.**
Hell und dunkel, umschaltbar unter Mehr. Weder Bodybuilding-Schwarz
noch verspieltes Weiß — beide auf demselben Token-System.

## Starten

```bash
npm install
npm run dev
```

Für Handybreite gebaut. Am Rechner im Responsive-Modus ansehen
(Safari ⌘⌥R, Chrome ⌘⌥I dann Gerätesymbol).

## Deployen

```bash
git add . && git commit -m "Design-System" && git push
```

Vercel deployt automatisch bei jedem Push auf `main`.

## Supabase

Schema liegt unter `supabase/schema.sql`. Beim Umstieg wird nur der
`repo`-Block in `lib/store.js` ersetzt — über jeder Methode steht der
passende Query als Kommentar. Der Rest der App spricht ausschließlich
über `repo.*`.

## Struktur

```
app/
  globals.css        Token-System: Farben, Typo, Flächen, Bewegung
  layout.js          Theme-Init vor dem ersten Paint
components/
  App.jsx            Shell, Tab-Routing, Session-Lebenszyklus
  ui.jsx             Primitive: Stepper, Toggle, Segmented, Badge, Sheet
  ExerciseImage.jsx  Zwei-Phasen-Fotoanimation mit Duotone
  MuscleMap.jsx      Anatomische Muskelkarte
  screens/
    Today.jsx        Startscreen mit Wochenvolumen und Hauptkarte
    RoutineDetail.jsx Zwischenebene: Blöcke, Kennzahlen, Start
    Workout.jsx      Aktives Training
    Library.jsx      Katalog, Detailansicht, Übungsauswahl
    Manage.jsx       Pläne, Verlauf, Einstellungen
lib/
  data.js            Katalog, deutsche Namen, Startroutinen mit Blöcken
  store.js           Repository, Reducer, Kennzahlen, Scheibenrechner
  nav.js             Navigations-Stack mit View Transitions
public/
  exercises.json     873 Übungen (free-exercise-db, Public Domain)
```
