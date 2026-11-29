# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**HWP Međugorje 2026** — interaktivni preglednik video snimaka duhovne obnove "Healing the Whole Person" (6.–10. listopada 2026., Majčino selo, Međugorje).

Objavljeno kao Claude Artifact: https://claude.ai/artifact/QG5vrSsxf2CAiuCy6ZeAkv

## Repository Contents

```
index.html        — glavna web aplikacija (self-contained, sve inline)
app_data.json     — strukturirani podaci: 5 dana, ~40 sesija, transkripti HR+EN, video timestampovi
add_captions.js   — Playwright skripta za automatsko dodavanje HR titlova na Google Drive videe
*.vtt / *.txt     — izvorne transkriptne datoteke (5 dana × HR + EN)
*.pdf             — radne bilježnice, raspored, brošura ispovijedi
```

## Architecture

### `index.html`
Potpuno samostalna (no-build, no-dependencies) web aplikacija. Sav JavaScript i CSS je inline. Podaci iz `app_data.json` su ugrađeni direktno u `<script>` blok kao `const APP_DATA = [...]`.

Struktura:
- **Day tabs** → `switchDay(id)` prikazuje odgovarajući `.day-panel`
- **Track tabs** (samo Utorak, 3 staze) → `switchTrack(dayId, trackId)`  
- **Session cards** → `toggleSession(id)` collapse/expand
- **Transcript toggle** → `setLang(sessId, 'hr'|'en')` prebacuje između HR/EN teksta
- **Theme toggle** → `toggleTheme()` dark/light mod via `data-theme` na `:root`

Video linkovi koriste format: `https://drive.google.com/file/d/{videoId}/view?t={seconds}`  
Gdje `seconds = wall_clock_time - recording_start_offset` po danu.

### `app_data.json`
JSON niz od 5 dana. Svaki dan:
```jsonc
{
  "id": "wed",
  "videoId": "12N9j0jS9D4JBslsfkQh-ijh0Op43d7CP",
  "audioId": "18d-9wjjR5sZIsGKtiG98O2yA2bkstLIc",
  "isMultiTrack": false,       // true samo za Utorak
  "sessions": [{
    "id": "wed-3",
    "time": "09:20", "endTime": "10:20",
    "type": "talk", "icon": "📖",
    "title": "...", "titleEn": "...",
    "speakers": ["dr. Bob Schuchts"],
    "desc": "...",
    "videoStart": 2046,        // sekunde od početka snimke
    "videoStartFmt": "0:34:06",
    "transcriptHr": "...",     // izvučeno iz .hr.vtt
    "transcriptEn": "..."      // izvučeno iz .en.vtt
  }]
}
```

Utorak ima `"tracks"` umjesto `"sessions"` (3 staze: `laity`, `clergy`, `therapists`).

### Recording start offsets
Svaki dan snimka počinje drugačije. Za računanje `videoStart`:
```
videoStart = max(0, session_wall_clock_seconds - recording_start_seconds)

recording_start = {
  tue: 08:30:00,  wed: 08:46:14,  thu: 08:49:34,  fri: 08:46:33,  sat: 08:57:48
}
```

### `add_captions.js`
Playwright skripta za Mac. Koristi postojeći Brave profil (`~/Library/Application Support/BraveSoftware/Brave-Browser`) koji je već prijavljen kao `karlo.magdic@gmail.com`. Preuzima SRT datoteke s Drive-a i dodaje ih kao caption trackove.

Pokretanje:
```bash
npm install playwright
node add_captions.js
```

## Google Drive File IDs

**Folder:** `18MziR8aNP9abU6nACna_tNlRm5XzhYhy`

| Dan | Video (MKV) | Audio (MP3) | HR SRT (na Drive-u) |
|-----|-------------|-------------|----------------------|
| Utorak | `1d-tI2qyrSXzpu0v2wTClHLPYv1NXd9WI` | `1LwboxepvxBagrf7d8VsJxFZaqoH4ZN5f` | `1VyznjW_lg0-5-JogECo8uCRA8KntVkC8` |
| Srijeda | `12N9j0jS9D4JBslsfkQh-ijh0Op43d7CP` | `18d-9wjjR5sZIsGKtiG98O2yA2bkstLIc` | `1XR7-nACoUlNYqq18x91VGGjtZDjBjSGr` |
| Četvrtak | `1LfbVor4srUGFPvC7s-3vXCFDfA41Z0oM` | `1BFWWHdSXO-Ni4UjWgVStUTDAUve1I2Wr` | `1P1qKKIhn5t1SYhFbzPjNg0g9NWI4oxSo` |
| Petak | `1-kvSrQ574gUeS6n0oICshOlEAlT-nNGg` | `1iJ4hQUt449-y4mxrzTtyjWOzJCYWKu1J` | `1bBei0RAd_csyijW1npSRw-CBqrq_HPIK` |
| Subota | `1BtARMgKHpnPZe6MY3ziQQXuEM7jw6_la` | `1eqzsNEclfZT3X5sCodyECq3wXDk6ETk5` | `1CsaAqaOwGnSjTo0B-50lcUeTPW-iJ_aR` |

**PDFs:**
- EN workbook: `1s8lf5GUC_88O_6guBCkxMVjXzL1-VDty`
- HR workbook: `1Ddt6wA9kwNEhxH51-oc9-yq4IzuyqjIP`
- Brošura ispovijedi: `1-7-2ctzsanoI3F4pl0VKsrNhcuf_LXIA`
- Dvojezični raspored: `1-eS-YCLj9V-hRu3b0MviwfCAhOIGf-j6`
- HR vodič: `1CC6mKr_tJwv0txUwk_UMFkJD0Z5WxqTi`

## Design Tokens (index.html)

```css
--blue: #1E4B8C    /* Marian blue */
--gold: #C4973B    /* accent */
--cream: #FAF7F0   /* pozadina */
```

Fontovi: **Cormorant Garamond** (naslovi), **Inter** (tijelo) — Google Fonts.

## Speakers

- **dr. Bob Schuchts** — JPII Healing Center, teolog
- **s. Miriam James Heidland SOLT** — redovnica, predavačica
- **Bart Schuchts** — sin Boba, voditelj
- **Danielle Noonan** — glazbena voditeljica
- **vlč. John Burns** — svećenik
- **biskup Jerry Vincke** — biskup
