/**
 * Legal pages: Impressum, Datenschutzerklärung, Nutzungsbedingungen.
 *
 * ⚠️ TEMPLATES — fill in LEGAL below and have the texts checked by a lawyer
 * before you launch publicly. They describe how roam. actually handles data,
 * but they are not legal advice.
 *
 * German is the binding version; English is a courtesy translation.
 * All other app languages show the English text.
 */
export const LEGAL = {
  /** Name of the person or company responsible. */
  operator: "[Vor- und Nachname / Firma]",
  street: "[Straße und Hausnummer]",
  city: "[PLZ Ort]",
  country: "Deutschland",
  email: "[kontakt@deine-domain.de]",
  phone: "[optional: Telefonnummer]",
  /** Only for companies: register court and number, VAT id. Leave empty otherwise. */
  register: "",
  vatId: "",
  /** Person responsible for content (§ 18 Abs. 2 MStV). */
  contentResponsible: "[Vor- und Nachname, Anschrift wie oben]",
  /** Date shown as "last updated". */
  updated: "2026-12-11",
};

export type LegalPage = "imprint" | "privacy" | "terms";
export const LEGAL_PAGES: LegalPage[] = ["imprint", "privacy", "terms"];
export type LegalDoc = { title: string; intro?: string; sections: { h: string; p: string[] }[] };

const L = LEGAL;

const de: Record<LegalPage, LegalDoc> = {
  imprint: {
    title: "Impressum",
    intro: "Angaben gemäß § 5 Digitale-Dienste-Gesetz (DDG)",
    sections: [
      { h: "Anbieter", p: [L.operator, L.street, L.city, L.country] },
      { h: "Kontakt", p: [`E-Mail: ${L.email}`, L.phone].filter((x) => !x.startsWith("[optional")) },
      ...(L.register ? [{ h: "Registereintrag", p: [L.register] }] : []),
      ...(L.vatId ? [{ h: "Umsatzsteuer-ID", p: [L.vatId] }] : []),
      { h: "Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV", p: [L.contentResponsible] },
      { h: "Verbraucherstreitbeilegung", p: ["Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen."] },
      { h: "Demo-Profile", p: ["Die mit „Demo-Profil“ gekennzeichneten Reisenden sind frei erfunden. Ähnlichkeiten mit echten Personen sind zufällig."] },
    ],
  },
  privacy: {
    title: "Datenschutzerklärung",
    intro: `Stand: ${L.updated}. Wir erklären hier, welche Daten roam. verarbeitet, wozu und welche Rechte du hast.`,
    sections: [
      { h: "1. Verantwortlicher", p: [`${L.operator}, ${L.street}, ${L.city}, ${L.country} · ${L.email}`] },
      { h: "2. Ohne Konto (Demo)", p: [
        "In der Demo bleiben alle Eingaben (Profil, Reisen, Likes, Chats) ausschließlich in deinem Browser (localStorage). Wir erhalten davon nichts. Du löschst sie, indem du dich abmeldest oder die Browserdaten löschst.",
      ] },
      { h: "3. Mit Konto", p: [
        "Für die Anmeldung verarbeiten wir deine E-Mail-Adresse (Login per Link). Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Vertrag).",
        "Profil: Name, Geburtsdatum (für die Altersprüfung ab 18 und die Altersanzeige, die du ausblenden kannst), Heimatort, Sprachen, Reisestil, Absichten, Antworten, Fotos und deine Reisepläne. Diese Angaben sehen andere Mitglieder, solange dein Profil sichtbar ist.",
        "Likes, Matches, Nachrichten, Einladungen, Gruppen und Treffen speichern wir, damit die App funktioniert. Nachrichten sehen nur die Beteiligten bzw. Gruppenmitglieder.",
      ] },
      { h: "4. Standort (Nearby)", p: [
        "Den Standort fragen wir nur ab, wenn du Nearby während einer laufenden Reise selbst einschaltest (Einwilligung, Art. 6 Abs. 1 lit. a DSGVO). Gespeichert wird nur deine letzte, gerundete Position am Reiseziel. Andere sehen nie Koordinaten, sondern nur grobe Entfernungen (z. B. „1–5 km“). Es gibt keinen Bewegungsverlauf. Nach Ende der Reise wird Nearby automatisch deaktiviert.",
      ] },
      { h: "5. Selfie-Verifizierung", p: [
        "Wenn du dich verifizierst, laden wir ein Selfie mit einer vorgegebenen Geste in einen privaten Speicher hoch. Nur unser Moderationsteam kann es ansehen, um es mit deinen Profilfotos zu vergleichen. Wir löschen es spätestens 30 Tage nach der Entscheidung. Es findet keine biometrische Auswertung statt. Rechtsgrundlage: Einwilligung.",
      ] },
      { h: "6. Übersetzung von Nachrichten", p: [
        "Nur wenn du zustimmst, werden einzelne Nachrichten zur Übersetzung verarbeitet. Das Original bleibt jederzeit sichtbar.",
      ] },
      { h: "7. Push-Benachrichtigungen", p: [
        "Wenn du Benachrichtigungen erlaubst, speichern wir die technische Adresse deines Geräts beim Push-Dienst deines Browsers (z. B. Apple, Google, Mozilla). Die Mitteilungen enthalten keine Nachrichteninhalte. Du kannst sie jederzeit unter „Du“ oder in den Geräteeinstellungen abschalten.",
      ] },
      { h: "8. Meldungen und Moderation", p: [
        "Wenn du jemanden meldest, speichern wir Meldung, Grund und Zeitpunkt, um Verstöße zu prüfen (berechtigtes Interesse, Art. 6 Abs. 1 lit. f DSGVO). Gemeldete Personen erfahren nicht, wer sie gemeldet hat.",
      ] },
      { h: "9. Dienstleister", p: [
        "Hosting: Vercel Inc. (USA) – Auslieferung der App, Server-Logs (IP-Adresse, Zeitpunkt, aufgerufene Seite), Fehlerprotokolle ohne Inhalte.",
        "Datenbank und Speicher: Supabase Inc. – Server-Region in der EU (Frankfurt), sofern so eingerichtet.",
        "Mit beiden bestehen Auftragsverarbeitungsverträge; Übermittlungen in die USA erfolgen auf Grundlage des EU-US Data Privacy Framework bzw. der Standardvertragsklauseln.",
      ] },
      { h: "10. Reichweitenmessung", p: [
        "Wir nutzen Vercel Web Analytics und Speed Insights. Sie arbeiten ohne Cookies und ohne geräteübergreifende Profile; gezählt werden Seitenaufrufe und Ladezeiten anonymisiert (berechtigtes Interesse an einer funktionierenden, schnellen App).",
      ] },
      { h: "11. Speicherdauer", p: [
        "Solange dein Konto besteht. Wenn du dein Konto unter „Du → Konto löschen“ löschst, entfernen wir Profil, Fotos, Reisen, Likes, Matches, Nachrichten und Gruppenbeiträge sofort. Server-Logs werden nach spätestens 30 Tagen gelöscht.",
      ] },
      { h: "12. Deine Rechte", p: [
        "Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch sowie auf Widerruf erteilter Einwilligungen. Schreib uns dazu an die oben genannte E-Mail-Adresse.",
        "Du kannst dich bei einer Datenschutz-Aufsichtsbehörde beschweren, z. B. der deines Wohnorts.",
      ] },
    ],
  },
  terms: {
    title: "Nutzungsbedingungen",
    intro: `Stand: ${L.updated}`,
    sections: [
      { h: "1. Worum es geht", p: ["roam. verbindet Reisende, deren Pläne sich überschneiden. roam. ist keine Dating-App und kein Reiseveranstalter. Treffen vereinbart ihr selbst und in eigener Verantwortung."] },
      { h: "2. Wer mitmachen darf", p: ["Du musst mindestens 18 Jahre alt sein und wahre Angaben machen. Pro Person ist ein Konto erlaubt."] },
      { h: "3. Fair bleiben", p: [
        "Nicht erlaubt sind: falsche Identitäten, Belästigung, Hassrede, sexuelle Inhalte, Werbung und Spam, kommerzielle Angebote, das Teilen fremder Daten sowie alles, was gegen Gesetze verstößt.",
        "Triff dich beim ersten Mal an öffentlichen Orten und sag jemandem Bescheid, wo du bist.",
      ] },
      { h: "4. Deine Inhalte", p: ["Du behältst die Rechte an deinen Fotos und Texten. Du erlaubst uns, sie innerhalb von roam. anzuzeigen, solange dein Konto besteht. Lade nur Inhalte hoch, an denen du die Rechte hast."] },
      { h: "5. Moderation", p: ["Wir prüfen Meldungen und können Inhalte entfernen oder Konten sperren, wenn gegen diese Bedingungen verstoßen wird. Bei Sperrung informieren wir dich und du kannst widersprechen."] },
      { h: "6. Verfügbarkeit und Haftung", p: ["Wir bemühen uns um einen störungsfreien Betrieb, garantieren ihn aber nicht. Für Vorsatz und grobe Fahrlässigkeit sowie bei Verletzung von Leben, Körper oder Gesundheit haften wir unbeschränkt, im Übrigen nur bei Verletzung wesentlicher Pflichten und begrenzt auf den vorhersehbaren Schaden. Für das Verhalten anderer Mitglieder bei Treffen haften wir nicht."] },
      { h: "7. Kündigung", p: ["Du kannst dein Konto jederzeit in der App löschen."] },
      { h: "8. Änderungen", p: ["Wir können diese Bedingungen anpassen und informieren dich rechtzeitig vorher in der App."] },
      { h: "9. Recht", p: ["Es gilt deutsches Recht. Zwingende Verbraucherschutzvorschriften deines Wohnsitzlandes bleiben unberührt."] },
    ],
  },
};

const en: Record<LegalPage, LegalDoc> = {
  imprint: {
    title: "Legal notice",
    intro: "Information pursuant to § 5 of the German Digital Services Act (DDG)",
    sections: [
      { h: "Provider", p: [L.operator, L.street, L.city, L.country] },
      { h: "Contact", p: [`Email: ${L.email}`, L.phone].filter((x) => !x.startsWith("[optional")) },
      ...(L.register ? [{ h: "Commercial register", p: [L.register] }] : []),
      ...(L.vatId ? [{ h: "VAT ID", p: [L.vatId] }] : []),
      { h: "Responsible for content (§ 18 (2) MStV)", p: [L.contentResponsible] },
      { h: "Consumer dispute resolution", p: ["We are neither willing nor obliged to take part in dispute resolution proceedings before a consumer arbitration board."] },
      { h: "Demo profiles", p: ["Travellers marked “Demo profile” are fictional. Any resemblance to real people is coincidental."] },
    ],
  },
  privacy: {
    title: "Privacy policy",
    intro: `Last updated: ${L.updated}. This is a courtesy translation; the German version is binding.`,
    sections: [
      { h: "1. Controller", p: [`${L.operator}, ${L.street}, ${L.city}, ${L.country} · ${L.email}`] },
      { h: "2. Without an account (demo)", p: ["In the demo everything you enter stays in your browser (localStorage). We receive none of it."] },
      { h: "3. With an account", p: [
        "We process your email address to sign you in (magic link), your profile (name, birthday for the 18+ check, home town, languages, travel style, intentions, answers, photos) and your travel plans, which other members see while your profile is visible.",
        "Likes, matches, messages, invitations, groups and meetups are stored so the app works. Messages are visible only to the people in the conversation or group.",
      ] },
      { h: "4. Location (Nearby)", p: ["Only when you switch on Nearby during an active trip. We keep only your latest rounded position at the destination. Others never see coordinates, only rough distance ranges. No movement history is kept. Nearby switches off automatically after the trip."] },
      { h: "5. Selfie verification", p: ["Your selfie goes to private storage that only our moderators can open, to compare it with your profile photos. It is deleted at the latest 30 days after the decision. No biometric processing takes place."] },
      { h: "6. Message translation", p: ["Only with your consent. The original is always available."] },
      { h: "7. Push notifications", p: ["If you allow them, we store your device's push address with your browser's push service. Notifications never contain message text. Switch them off at any time."] },
      { h: "8. Reports and moderation", p: ["Reports are stored to review violations. Reported people never learn who reported them."] },
      { h: "9. Processors", p: ["Hosting: Vercel Inc. (USA). Database and storage: Supabase Inc., EU region (Frankfurt) where configured. Data processing agreements are in place; transfers to the US rely on the EU-US Data Privacy Framework or standard contractual clauses."] },
      { h: "10. Analytics", p: ["Vercel Web Analytics and Speed Insights — cookie-free, anonymised page views and load times."] },
      { h: "11. Retention", p: ["As long as your account exists. Deleting your account under You → Delete account removes your profile, photos, trips, likes, matches, messages and group posts immediately. Server logs are deleted after 30 days at the latest."] },
      { h: "12. Your rights", p: ["Access, rectification, erasure, restriction, portability, objection and withdrawal of consent — email us at the address above. You can also complain to a data protection authority."] },
    ],
  },
  terms: {
    title: "Terms of use",
    intro: `Last updated: ${L.updated}. Courtesy translation; the German version is binding.`,
    sections: [
      { h: "1. What roam. is", p: ["roam. connects travellers whose plans overlap. It is not a dating app or a tour operator. You arrange meetups yourselves, at your own responsibility."] },
      { h: "2. Who can join", p: ["You must be 18 or older and give truthful information. One account per person."] },
      { h: "3. Play fair", p: ["No fake identities, harassment, hate speech, sexual content, advertising, spam, commercial offers, sharing other people's data or anything illegal. Meet in public places the first time and let someone know where you are."] },
      { h: "4. Your content", p: ["You keep the rights to your photos and texts and let us show them inside roam. while your account exists."] },
      { h: "5. Moderation", p: ["We review reports and may remove content or suspend accounts that break these terms. We tell you and you can object."] },
      { h: "6. Availability and liability", p: ["We aim for reliable service but cannot guarantee it. Liability is limited as far as the law allows; we are not liable for other members' behaviour at meetups."] },
      { h: "7. Ending", p: ["You can delete your account in the app at any time."] },
      { h: "8. Law", p: ["German law applies; mandatory consumer protection in your country of residence remains unaffected."] },
    ],
  },
};

export function legalDoc(page: LegalPage, locale: string): LegalDoc {
  return (locale === "de" ? de : en)[page];
}
