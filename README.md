<img width="1598" height="915" alt="Bildschirmfoto 2026-06-22 um 15 56 34" src="https://github.com/user-attachments/assets/01af8277-70b2-4857-b22f-a277ba664e6a" />


# MySQL Query Tool

Lokale Web-App für MySQL-Abfragen. Minimalistisches Dark-Mode-Interface.

## Setup (einmalig)

```bash
# 1. Node.js-Abhängigkeit installieren
npm install mysql2

# 2. Proxy-Server starten
node proxy.js

# 3. index.html im Browser öffnen
open index.html   # macOS
start index.html  # Windows
xdg-open index.html  # Linux
```

## Verwendung

### Verbindung
- Host, Port, User, Passwort und optional Datenbank eingeben
- Auf **▶ Connect** klicken

### Terminal
- SQL-Befehle direkt eintippen und mit **Enter** oder **Ctrl+Enter** ausführen
- Mit **↑ / ↓** durch die History navigieren
- `help` für alle verfügbaren Befehle

### Bausteine
- **+ Neu** → Name + SQL-Befehl eingeben → Speichern
- Bausteine werden im Browser (localStorage) gespeichert
- **▶** führt den Baustein direkt aus
- **↓** lädt ihn ins Terminal (zum Bearbeiten)
- **✎** bearbeiten, **✕** löschen

## Technisches

- `index.html` — Frontend (reines HTML/CSS/JS, keine Abhängigkeiten)
- `proxy.js`   — Node.js HTTP-Proxy (Brücke zwischen Browser und MySQL)
  - Lauscht auf `http://localhost:3388`
  - Alternativer Port: `node proxy.js 3389`

## Sicherheitshinweis

Der Proxy ist nur für lokale Nutzung gedacht (`127.0.0.1`). Nicht für den Produktionsbetrieb öffentlich zugänglich machen.
