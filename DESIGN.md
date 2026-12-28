---
name: Ballotwise
description: A nonpartisan voter guide set like public print.
colors:
  paper: "#edeeec"
  sheet: "#ffffff"
  ink: "#151515"
  muted: "#50544e"
  rule: "#c6c9c3"
  field-line: "#7d827a"
  band: "#151515"
  band-ink: "#ffffff"
  band-muted: "#b8bcb5"
  map-green: "#23573a"
  map-green-deep: "#1a4430"
  green-tint: "#dfe9e2"
  danger: "#a4271f"
typography:
  hero:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(38px, 5.4vw, 64px)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.035em"
  display:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(32px, 4.4vw, 46px)"
    fontWeight: 800
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  numeral:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "44px"
    fontWeight: 800
    lineHeight: 1
    fontVariation: "'wdth' 75"
  headline:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
    fontFeature: "'tnum'"
  label:
    fontFamily: "Archivo, Helvetica Neue, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 600
rounded:
  control: "2px"
  none: "0px"
spacing:
  xs: "8px"
  sm: "16px"
  md: "24px"
  lg: "32px"
  xl: "64px"
components:
  button-primary:
    backgroundColor: "{colors.map-green}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.map-green-deep}"
  button-secondary:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.sheet}"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
    height: "46px"
  tab-selected:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-ink}"
    padding: "12px 18px"
    height: "46px"
  title-band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-ink}"
    padding: "16px 24px"
---

# Design System: Ballotwise

## Overview

**Creative North Star: "The Park Service Brochure"**

The voter guide is civic information set like the best public print (the NPS Unigrid system): neutral uncoated paper, white panels, black ink, and a heavy black title band that heads every page and every election. One map green carries actions and the voter's own marks. Everything is square, ruled in 1px lines on a modular grid, and set in one grotesque at normal and condensed widths. It reads as an authority's handout, not an app: dense, plain, and fair to every candidate.

State is drawn as line form, never as color or glow: a dashed rule means working, a filled square means voted, a dashed square means estimated.

**Key Characteristics:**
- Black title bands (site header, election heads, tab selection, dialog heads)
- Paper ground, white panels, 1px rules instead of cards and shadows
- Archivo only; condensed heavy numerals for counts and countdowns
- One green, reserved for actions and the voter

## Colors

A neutral grey-paper palette with a single map green.

### Primary
- **Map Green** (`map-green`): buttons, links, focus rings, caret, selection, progress fill, and every mark the voter makes (their answer squares, chat bubbles, "you" labels, the voted toggle). `map-green-deep` is its hover. `green-tint` is the hover wash on markable squares, toggles and combobox options, and the claim highlight.

### Neutral
- **Paper** (`paper`): page ground, disabled buttons, done or past panels.
- **Sheet** (`sheet`): panels, fields, contest panels, dialogs.
- **Ink** (`ink`): text, rules that start a section, candidates' stance squares, selected chips.
- **Band** (`band`, `band-ink`, `band-muted`): the black title band and its white text and grey secondary text.
- **Muted** (`muted`): secondary text and labels. **Rule** (`rule`): hairlines between rows and panels. **Field Line** (`field-line`): input, chip and source-tag borders, dashed working rules.
- **Danger** (`danger`): errors and destructive buttons only.

### Dark
Follows the system setting (`prefers-color-scheme: dark` in `app/globals.css`); there is no toggle. The same roles invert: paper `#131513`, sheet `#1b1e1b`, ink `#eceeea`, green lightens to `#7fcb9c` with dark text on green buttons. Bands go pure black with a 1px `band-edge` hairline so they still read on the dark ground, and the open tab (`select`) turns light, since black would barely show. Never hard-code a colour in a component; every colour must come from a token so both themes work.

### Named Rules
**The No Party Color Rule.** No hue ever maps to a candidate or party in the voter guide. Party is text only, in muted grey.

**The Ink and Green Rule.** Ink marks what candidates said; green marks only actions and the voter's own marks. If a green element is not clickable and not the voter's, it is wrong.

## Typography

**Font:** Archivo variable with the `wdth` axis (`--font-archivo`, fallback Helvetica Neue, Arial). Nothing else in the guide.

**Character:** A plain grotesque that can tighten into a narrow poster face for numbers and band titles, so one family does both the reading and the signage.

### Hierarchy
- **Hero** (800, clamp 38–64px, 1.0, -0.035em): home page only, max 13ch.
- **Display** (800, clamp 32–46px, -0.025em): page h1.
- **Numeral** (800, 34–44px, `font-stretch` 75–80%): tallies, days left, match scores, ballot progress percent. Election band titles use 700 at 28px, stretch 78%.
- **Headline** (700, 22px; 26px/800 for candidate names): h2, panel and dialog heads.
- **Title** (700, 17–18px): h3, contest panel titles.
- **Body** (400, 16px/1.55, tabular numerals everywhere): reading column 680px. Lede 19–20px muted.
- **Label** (600–700, 13–14px, muted, sentence case): table headers, card labels, profile section heads.

### Named Rules
**The Sentence Case Rule.** No uppercase tracked labels or eyebrows. Labels are small, bold or muted, in sentence case.

## Layout

Page container 1200px with 32px gutters (24px under 860px, 16px under 620px); reading column 680px. Sections open with a 1px ink rule (4px for the footer, home principles and the past-elections fold) and rows divide with 1px `rule` hairlines. Contest panels form a hairline grid (`auto-fill, minmax(250px, 1fr)`), four across at 1440. The comparison grid is a 230px issue column plus one column per candidate, collapsing to stacked cells with a left rule under 860px. Multi-column groups (principles, profiles) separate with vertical hairlines, not gaps. Spacing runs 8 / 16 / 24 / 32 / 64.

## Elevation & Depth

Flat. Depth comes from the black band against paper and from white sheets on grey paper, edged in 1px lines. The single shadow is on the floating combobox list (`0 10px 24px rgb(21 21 21 / 0.14)`), which must read above content; the dialog uses a 55% ink backdrop instead.

**The Rules Not Shadows Rule.** A container is a 1px border or a ruled line, never a shadow or a rounded card.

## Shapes

Square. Controls (buttons, inputs, chips, toggles) take a 2px radius; panels, bands, tabs, marks and source tags take none. The only circle is the loading spinner.

## Components

### Buttons
- **Primary:** green fill, white text, 600/15px, 44px tall (56px in the home search, 36px in the header).
- **Secondary:** white with ink border; inverts to ink on hover.
- **Quiet:** an underlined green text link (1px underline, 2px on hover).
- **In the header band** the primary inverts to white on black.

### Chips
White with field-line border, 36px tall; pressed state is solid ink with white text.

### Inputs
White, 46px, field-line border; hover darkens the border to ink; focus is a 2px green outline.

### Navigation
Black band, 60px, brand in Archivo 800 at 88% width beside a square mark. Links are white with a 2px bottom border: grey on hover, white when current.

### Tabs
A ruled strip with 1px ink border and hairline dividers; the selected tab becomes a black band. Counts sit beside labels in muted text.

### Title band
The election head: black band with condensed title, grey date, and a condensed days-left numeral at the right. Past elections switch to a white sheet with ink border.

### Marks (signature)
Five squares make a stance scale (18px read-only, 28px when markable). Candidates fill in ink; the voter fills in green; the voter's answer on a candidate's row is a green ring. Estimated stances are dashed and lighter. Filling a square is a 0.32s left-to-right wipe, the only decorative motion. On a contest panel, the voted square fills green with a white check, and the title is struck through.

### Sources
Every claim ends with small bordered source tags (site name, or numbers in tight table cells) that invert to ink on hover; hovering a claim highlights it with a green-tint underlay.

### Contest panel
White panel in the hairline grid: title and voted square on top, match or status pinned to the bottom. Working state is a dashed top rule with spinner and a thin green progress bar.

## Do's and Don'ts

### Do:
- **Do** use the identical template for every candidate, and shuffle candidate order on each load with a visible note saying so.
- **Do** show sources inline after every claim; say plainly when a position is unsourced.
- **Do** head each page section or election with the black title band, and the next election first with days left.
- **Do** honour `prefers-reduced-motion` (all animation off).

### Don't:
- **Don't** use party colors, or any hue, to mark a candidate or party; party is text only.
- **Don't** show candidate photos.
- **Don't** use green for candidates' stances or for decoration.
- **Don't** use shadows, rounded cards, gradients or uppercase tracked labels.

## The /elections tracker

`/elections` deliberately keeps the earlier dark results-terminal look. Its styles live in `app/elections/terminal.css`, scoped under `:where(body:has(.mt-zone))`, with the `.mt-zone` wrapper in `app/elections/layout.tsx`; its tokens are in `app/elections/elections.css`. It uses party hues because it reports counted votes, not candidate positions. Only `.site-header` and `.site-footer` are shared; guide styles in `app/globals.css` are scoped to `:where(body:not(:has(.mt-zone)))`, so neither stylesheet reaches the other.
