[Français](../../TECHNICAL_SPECIFICATIONS.md) · [English](./TECHNICAL_SPECIFICATIONS.en.md) · [Español](./TECHNICAL_SPECIFICATIONS.es.md) · [Português](./TECHNICAL_SPECIFICATIONS.pt.md) · **Deutsch** · [Русский](./TECHNICAL_SPECIFICATIONS.ru.md)

*(Standard-Dokument: [Français](../../TECHNICAL_SPECIFICATIONS.md))*

# Technisches & Funktionales Pflichtenheft — CS2 Life Sim (`v0.0.1`)

> **Autor / Eigentümer:** Paria (`Paria-hub`)  
> **Aktueller Status:** Spielbare Pre-Alpha **`v0.0.1`** auf `https://paria-hub.github.io/cs2-life-sim/` (`main`).  
> **Versionierung:** [`VERSIONING.md`](../../VERSIONING.md) • **Changelog:** [`CHANGELOG.md`](../../CHANGELOG.md).

---

## 1. Produktvision & Ziele

**CS2 Life Sim** ist ein Browser- & PWA-Esports-Karrieresimulator für **Counter-Strike (CS:GO → CS2, 2013–2027+)** — schnell zugänglich, realistisch im Fortschritt und gegen Exploits geschützt.

### Leitprinzipien
- **Schnell & zugänglich**: klare Monatsrunden (`6 AP`), automatisches lokales Speichern (`4` Slots mit atomarem Backup).
- **Authentisches Counter-Strike**: jährliche Dezember-HLTV-Rankings (`2013–2027+`), 3-Säulen-HLTV-Modell (`Achievements 500 + Form 200 + Recent LANs 300`), offizielles FACEIT Elo (`K=50`), Knife Round (`!stay` / `!switch`), 14-stufige ESEA-Rangliste (`D- → Rank S`) und echte Akademien.
- **Ausbalanciert & sicher**: kein endloses AFK-Farming, Schutz vor Pro-Nicknames & Leetspeak, Supabase durch RLS & Admin-RBAC geschützt.

---

## 2. Technische Architektur, TypeScript & PWA

Entwickelt mit **Vite + React 18 + striktem TypeScript** (`63` Vitest-Tests, `0` Build-Fehler) und **vollständiger PWA** ([MDN — Progressive web apps](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)):

- **Striktes TypeScript**: `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `forceConsistentCasingInFileNames` — alle ✅ aktiv.
- **Installierbare PWA (Android / iOS / PC)**: `manifest.webmanifest`, PNG-Icons `192×192` & `512×512`, Service Worker (`public/sw.js`) für Offline-Spiel, `📲 Install`-Button und mobiles Responsive-Design (`≤ 640px`, `safe-area-inset-*`).

---

## 3. Funktionsumfang & Qualitätssicherung

1. **Charakter-Creator & 4 Speicherplätze**: 8 Ären (`2013–2027+`), 6 Regionen, 6 Rollen (inkl. geheimem `Coach`), F5-geschützte Spins.
2. **Wettkampf**: `5v5 Match Room` (Veto, Knife, 48 Rolle × Map-Szenarien, Integritätssystem), `FACEIT`, `ESEA`, `LAN / Cups`, `Struktur` & `Akademien`.
3. **HLTV-Szene & Medien**: Jährliche Top 32 + Dezember-HLTV-Archiv, `480/480` echte Roster, `Major Pick'Em`, `HLTV Awards`, `𝕏 Pulse`, `YT / Twitch`, `Cases`, `Schwarzmarkt` & `Hall of Fame`.
4. **Mehrsprachigkeit & QA**: Vollständige Unterstützung (**`FR / EN / ES / PT / RU`** im Spiel + `DE` Doku), verifiziert durch Vitest QA Gate (`63/63` PASS) & GitHub Pages CI/CD.
