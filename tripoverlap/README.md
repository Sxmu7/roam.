# TravelBuddies
Installierbare Travel-Matching-App-Oberfläche: Intro, elf Onboarding-Schritte, DE/EN, Suche nach überlappenden Reisedaten, Sprachpräferenz, simulierter Nearby-Modus, Likes und Demo-Chat.

## Starten
```sh
python3 -m http.server 4173
```
http://localhost:4173 öffnen. Kein Build und keine API-Keys. Auf dem iPhone die HTTPS-Version in Safari öffnen: Teilen → Zum Home-Bildschirm → Als Web-App öffnen.

## Demo-Grenzen
Das persönliche Profil und die Reiseplanung werden nur lokal gespeichert. Die getrennte Beispielansicht simuliert Profile, Standort und Chat; es gibt noch keinen Dienst für echte Nutzerkonten oder Nachrichten. Das lokale Profil kann in der App gelöscht werden. Nach einem erfolgreichen Online-Start kann der App-Inhalt offline laden; externe Fotos und Schriftarten brauchen weiterhin eine Verbindung. Bitte keine echten persönlichen Daten eingeben.
