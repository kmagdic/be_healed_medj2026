# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**HWP Međugorje 2026** — interaktivni preglednik video snimaka duhovne obnove "Healing the Whole Person" (6.–10. listopada 2026., Majčino selo, Međugorje). Sadržaj i UI su na hrvatskom, s EN prijevodima naslova i transkripata.

Objavljeno kao Claude Artifact: https://claude.ai/artifact/QG5vrSsxf2CAiuCy6ZeAkv — nakon izmjena `index.html` ponovno objaviti na isti URL.

GitHub (javni): https://github.com/kmagdic/be_healed_medj2026

GitHub Pages: https://kmagdic.github.io/be_healed_medj2026/ — `.github/workflows/pages.yml` na svaki push `index.html` na `main` objavljuje samo `index.html`.

## Layout

```
src/app.html               — predložak web aplikacije (CSS/JS inline, placeholder __PAYLOAD__)
index.html                 — GENERIRANO iz predloška + šifriranih podataka (scripts/build.mjs)
app_data.json              — izvor podataka: 5 dana, 40 sesija, HR+EN tekstovi, transkripti, video timestampovi
pdf_data.json              — dokumenti (Drive ID + HR/EN naziv)
scripts/build.mjs          — šifrira podatke lozinkom i gradi index.html
scripts/vtt_to_srt.py      — YouTube rolling VTT → čisti SRT (EN titlovi)
transcripts/{tue..sat}/    — izvorni .vtt (s vremenima) i .txt (čisti tekst), HR + EN po danu
subtitles/hwp_{day}_hr.srt — HR titlovi, lokalne kopije SRT-ova koji su na Google Driveu
pdfs/                      — radne bilježnice (EN/HR), dvojezični raspored, brošura ispovijedi
scripts/add_captions.js    — Playwright skripta za dodavanje HR titlova na Drive videe
```

Velike medijske datoteke (`*.mkv`, `*.mp3`, 140–940 MB svaka) postoje lokalno, ali su u `.gitignore` (GitHub limit 100 MB). Mediji se poslužuju s Google Drivea.

## Build i objava (važno)

`index.html` je **generiran** — ne uređuj ga ručno i ne objavljuj `src/app.html`.
Stranica je zaštićena lozinkom: `scripts/build.mjs` šifrira `{days: app_data.json, pdfs: pdf_data.json}` (PBKDF2-SHA256 400k → AES-GCM) i ugrađuje samo ciphertext u `index.html`. Bez lozinke u HTML-u nema sadržaja ni Drive ID-jeva (build to provjerava i prekida ako ID procuri).

```bash
node scripts/build.mjs   # src/app.html + JSON → index.html (lozinka iz .hwp_password ili HWP_PASSWORD)
```

Lozinka se ne sprema u repo: lokalno je u `.hwp_password` (gitignored, chmod 600); `HWP_PASSWORD` ima prednost. Svaki build daje novi salt, pa se zapamćeni ključevi ("Zapamti me") poništavaju.
Nakon builda objavi **`index.html`** na artifact URL. Izmjene izgleda/teksta UI-ja idu u `src/app.html` (CSS + `T` rječnik HR/EN + render funkcije), izmjene sadržaja u JSON.

Dvojezičnost: polja s nastavkom `En` (`titleEn`, `descEn`, `themeEn`, `dateEn`, `dayLabelEn`, staze `nameEn/audienceEn/locationEn/countEn`, PDF `nameEn/subtitleEn`); imena govornika za EN su u `SPEAKER_EN` u `src/app.html`. Zadani jezik je hrvatski; prekidač HR/EN mijenja jezik (pamti se u localStorage). Jezik je i u linku: `?lang=hr` / `?lang=en` (ili `#en`) ima prednost pred zapamćenim, a prekidač ažurira URL.

Artefakti ne dopuštaju iframeove, pa se video/audio/PDF otvaraju na Driveu u novom tabu (`rel=noreferrer`).

Ne postoji skripta koja generira `app_data.json` iz `.vtt` datoteka — transkripti po sesiji izrezani su iz VTT-a jednokratno. 8 od 40 sesija nema `transcriptHr`; polje `speakers` je opcionalno (prisutno u 21 sesiji).

## `app_data.json` schema

JSON niz od 5 dana (`tue`, `wed`, `thu`, `fri`, `sat`). Dan ima `id, date, dayLabel, num, title, titleEn, theme, videoId, audioId, isMultiTrack` i:
- `sessions: [...]` — za sve dane osim utorka
- `tracks: [{id, sessions}]` — samo utorak (`isMultiTrack: true`), 3 staze: `laity`, `clergy`, `therapists`; staze `clergy` i `therapists` imaju `noVideo: true` (nisu snimane — UI ih prigušuje i skriva video/audio/transkript)

Sesija:
```jsonc
{
  "id": "wed-3", "time": "09:20", "endTime": "10:20",
  "type": "talk", "icon": "📖",
  "title": "...", "titleEn": "...", "desc": "...",
  "speakers": ["dr. Bob Schuchts"],   // opcionalno
  "videoStart": 2046, "videoStartFmt": "0:34:06",
  "transcriptHr": "...", "transcriptEn": "..."
}
```

### Video timestampovi

Linkovi: `https://drive.google.com/file/d/{videoId}/view?t={videoStart}`. Snimka svakog dana počinje u drugo vrijeme, pa:

```
videoStart = max(0, session_wall_clock_seconds - recording_start_seconds)
recording_start = { tue: 08:30:00, wed: 08:46:14, thu: 08:49:34, fri: 08:46:33, sat: 08:57:48 }
```

VTT/SRT vremena su relativna na početak snimke (ne wall-clock).

## `index.html` UI

- Day tabs → `switchDay(id)`; track tabs (samo utorak) → `switchTrack(dayId, trackId)`
- Session cards → `toggleSession(id)`; transkript HR/EN → `setLang(sessId, 'hr'|'en')`
- Tema → `toggleTheme()` preko `data-theme` na `:root`
- Fontovi: Cormorant Garamond (naslovi), Inter (tijelo) s Google Fonts. Boje (paleta s naslovnice knjige *Be Healed*: zelena trava + nebesko plava): `--accent #4A8A26` (zelena: gumbi, vremena), `--sky #1C82AB` (plava: naslovi dana, govornici), `--bg #F6FAFB` sa svijetloplavim prijelazom na vrhu (`--sky-wash`). Header + tabovi dana + sadržaj dijele isti centrirani stupac (`--maxw: 860px`).
- Responsivno: `<meta name="viewport">` je obavezan (bez njega GitHub Pages na mobitelu prikazuje desktop širinu). Mobilna pravila su u `@media (max-width: 600px)` i `(max-width: 360px)` na kraju CSS-a u `src/app.html`: staze utorka složene okomito, Video/Audio gumbi i dokumenti preko cijele širine, transkript max 55vh, safe-area insets; `@media (hover: none)` gasi hover efekte. Za provjeru: build s probnom lozinkom u scratch mapu (ne u `index.html`) i prikaz u okviru širine 390 px.

## `scripts/add_captions.js`

Pokreće se ručno na Macu, koristi postojeći prijavljeni Brave profil (`~/Library/Application Support/BraveSoftware/Brave-Browser`; Brave mora biti zatvoren). SRT-ove preuzima s Drivea (po `srtId`), ne iz lokalne mape `subtitles/`, i uploada ih kao Croatian caption track na svaki video.

```bash
npm install playwright
node scripts/add_captions.js
```

## Google Drive File IDs

**Folder:** `18MziR8aNP9abU6nACna_tNlRm5XzhYhy`

| Dan | Video (MKV) | Audio (MP3) | HR SRT |
|-----|-------------|-------------|--------|
| Utorak | `1d-tI2qyrSXzpu0v2wTClHLPYv1NXd9WI` | `1LwboxepvxBagrf7d8VsJxFZaqoH4ZN5f` | `1VyznjW_lg0-5-JogECo8uCRA8KntVkC8` |
| Srijeda | `12N9j0jS9D4JBslsfkQh-ijh0Op43d7CP` | `18d-9wjjR5sZIsGKtiG98O2yA2bkstLIc` | `1XR7-nACoUlNYqq18x91VGGjtZDjBjSGr` |
| Četvrtak | `1LfbVor4srUGFPvC7s-3vXCFDfA41Z0oM` | `1BFWWHdSXO-Ni4UjWgVStUTDAUve1I2Wr` | `1P1qKKIhn5t1SYhFbzPjNg0g9NWI4oxSo` |
| Petak | `1-kvSrQ574gUeS6n0oICshOlEAlT-nNGg` | `1iJ4hQUt449-y4mxrzTtyjWOzJCYWKu1J` | `1bBei0RAd_csyijW1npSRw-CBqrq_HPIK` |
| Subota | `1BtARMgKHpnPZe6MY3ziQQXuEM7jw6_la` | `1eqzsNEclfZT3X5sCodyECq3wXDk6ETk5` | `1CsaAqaOwGnSjTo0B-50lcUeTPW-iJ_aR` |

**PDFs:** EN workbook `1s8lf5GUC_88O_6guBCkxMVjXzL1-VDty` · HR workbook `1Ddt6wA9kwNEhxH51-oc9-yq4IzuyqjIP` · brošura ispovijedi `1-7-2ctzsanoI3F4pl0VKsrNhcuf_LXIA` · dvojezični raspored `1-eS-YCLj9V-hRu3b0MviwfCAhOIGf-j6` · HR vodič `1CC6mKr_tJwv0txUwk_UMFkJD0Z5WxqTi` (HR vodič nije u `pdfs/`)

## Govornici

dr. Bob Schuchts (JPII Healing Center) · s. Miriam James Heidland SOLT · Bart Schuchts (voditelj) · Danielle Noonan (glazba) · vlč. John Burns · biskup Jerry Vincke
