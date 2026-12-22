/*************************************************************************
 * PATCH NOTES — MARVEL MULTIVERSE TRACKER
 *
 * Ordina gli elementi dalla patch più recente (indice 0) alla più vecchia.
 * Il campo `badgeText` del primo elemento (`PATCH_NOTES[0]`) aggiorna
 * automaticamente il badge in alto sia nella schermata di Login sia in Home.
 *************************************************************************/
const PATCH_NOTES = [
    {
        version: "Patch 2.1",
        badgeText: "PATCH 2.1 | VEDI LE ULTIME NOVITA'",
        date: "22 Dicembre 2026",
        subtitle: "Introdotte le Patch Notes e ulteriori migliorie al Catalogo.",
        changes: [
            "Introdotto il pannello Patch Notes accessibile cliccando sul badge in alto.",
            "Apportate migliorie al catalogo, in merito a date, ordini di uscita, cronologici e descrizioni."
        ]
    },
    {
        version: "Patch 2.0",
        badgeText: "PATCH 2.0 | VEDI LE ULTIME NOVITA'",
        date: "21 Dicembre 2026",
        subtitle: "Recupero password tramite domanda di sicurezza, mostra/nascondi password e sistemazione del catalogo.",
        changes: [
            "Aggiunto il recupero password tramite domanda di sicurezza configurabile in fase di registrazione o dalle Impostazioni.",
            "Aggiunto il pulsante mostra/nascondi password (icona occhio) in tutti i campi password dell'app.",
            "Sistemazione e riordino del catalogo e della timeline del Multiverso.",
            "Introdotto il pannello Patch Notes accessibile cliccando sul badge in alto."
        ]
    },
    {
        version: "Versione 1.0",
        badgeText: "LANCIO MARVEL MULTIVERSE TRACKER",
        date: "15 Dicembre 2026",
        subtitle: "Prima versione completa del tracker con sincronizzazione account. (*BETA PRIVATA*)",
        changes: [
            "Checklist completa consultabile per Saga, ordine Cronologico e ordine di Uscita.",
            "Filtri rapidi per stato di visione, formato e percorso Road to Doomsday.",
            "Salvataggio cloud su account personale con voti, note e progressi sincronizzati."
        ]
    }
];
