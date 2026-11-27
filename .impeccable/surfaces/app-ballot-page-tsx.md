---
version: 1
slug: "app-ballot-page-tsx"
primary_target: "app/ballot/page.tsx"
related_targets: ["app/page.tsx","app/guide","app/interview","app/globals.css"]
---

# Voter guide (all non-midterms routes)

Scope: the whole Ballotwise voter guide (home, My ballot, race guides, interview, auth, account, method, legal). Visitor mode: Operate (home is the entry to a task, not a marketing page). The /midterms tracker keeps its own results-terminal look; only the shared header and footer cross into it.

Audience and job: a US voter preparing their own ballot, often weeks early and again in the final days; needs what's on the ballot, who agrees with them, what's left to mark, and what election comes next.

## Direction contract

THESIS: Civic information set like the best public print: the National Park Service Unigrid brochure system. Refuses the category default of white rounded cards with a blue accent, and the previous dark results terminal.

OWN-WORLD: Neutral uncoated paper ground, white panels, black ink; a heavy black title band (white bold narrow grotesque) heads every page and every election. One map green carries actions and the voter's own marks; no other hue near a candidate. Archivo at normal and condensed widths, tabular numerals. Square corners, 1px rules on a modular grid; state is line form (dashed rule = working, filled square = voted).

STORY: The voter sees the next election and the days left first, then each contest by ballot position, marks them off, and past elections fold away as the ballot rolls forward.

FIRST VIEWPORT: Black band header. My ballot h1 with address and a left/voted tally right. The next election as a black band with name, date and days-left numeral. Category tabs as a ruled strip. A four-column grid of numbered contest panels. Past elections folded to one ruled line.

FORM: Public brochure (Unigrid), position 6 on the grounded list; seed:4f85cd843909c0a3. Raises: state as line form (from emission rail), ballot-position numbers (from catalog sleeve), next election always first with days left (from terminal wayfinding).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
