# AEROGUARD web explorer

Interactive demo for the FD001 remaining-useful-life study. Pick a test engine, replay its recorded cycles, compare three R regression estimates, reveal the official RUL at the last observation, then see the fleet-wide scores.

All statistics come from R. The app reads the R exports, validates them, and displays and compares the values. It needs no network, fonts, API keys or external services at run time.

## Run (Windows PowerShell, from this `web` folder)

```powershell
npm install          # once
npm run build        # copies the R exports, then builds
npm start            # http://localhost:3000
```

For development, use `npm run dev`.

## Refresh the data after changing the R analysis

The canonical data is `../explorer_data/`. The app never edits it. `npm run data:sync` copies it into `public/data/`, and `dev` and `build` run that step automatically.

```powershell
cd ..   # project root
& "C:\Program Files\R\R-4.6.1\bin\Rscript.exe" export_explorer_data.R   # test cycles + official scores
& "C:\Program Files\R\R-4.6.1\bin\Rscript.exe" export_cv_scores.R       # training cross-validation scores
cd web
npm run data:sync    # or simply npm run build
```

## Checks

```powershell
npm test             # parser, validation and endpoint-outcome logic against the real exports
npm run typecheck
npm run lint
npm run build
```

If the CSVs are missing or malformed, the page shows an error with the failing file, line and column, plus a Retry button.

## Design: "Test cell" (branch `design/claude`)

The page is laid out like an engine test-cell exhibit:

- **The stage.** A lit, half-section turbofan sits on a dark chamber stage. The upper half is cut away to show the fan, the cool steel compressors and the copper hot section; the lower half shows the closed nacelle.
- **The control deck.** One deck drives the whole instrument: the play button, the cycle readout and the scrubber, with the trace beneath.
- **The results board.** The board sits beside the stage. At the endpoint it turns into a verdict that answers three questions at one glance: the actual RUL, the closest model, and its signed error.

Three rules hold the layout together:

- **One primary action at a time.** Play is the amber action on arrival. Once the replay reaches the last recorded cycle, Reveal takes over.
- **Amber marks only the active state:** the current cycle, the active sensor and that one action.
- **Each model keeps a fixed colour and shape:** circle, square or diamond.

| Moment | What to look for |
|---|---|
| Opening | `docs/screenshots/desktop-1920-opening.png`, `desktop-1366-opening.png` |
| Mid-replay (mobile, docked deck) | `docs/screenshots/mobile-390-mid-replay.png` |
| Reveal, baseline win | `docs/screenshots/desktop-1366-reveal-engine-1.png`, `mobile-390-reveal.png` |
| Reveal, three-way tie at 1366×657 (browser chrome) | `docs/screenshots/desktop-1366x657-tie-engine-49.png` |
| Fleet, near-failure bias | `docs/screenshots/desktop-1920-fleet-near-failure.png` |

**Assets.** The engine is an original SVG drawn in `components/EngineIllustration.tsx`. The NASA Glenn photographs were used only as form references; none of their pixels or traced outlines ship. Fonts are system fonts: Bahnschrift on Windows supplies the condensed numerals, and other systems fall back to a plain sans. Nothing is fetched at run time except the three local CSVs.

**Sensor positions.** The probes sit at the stations that Table 2 of the C-MAPSS paper names for sensors 3, 11 and 4 (HPC outlet and LPT outlet). That holds only if the data columns follow the table's order, which the dataset readme does not confirm. The caption and the Method dialog both say so.
