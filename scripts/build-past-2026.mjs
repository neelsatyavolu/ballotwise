// Builds the 2026 Senate and governor maps for the past-results page (app/elections/past): every county, and precincts
// in the states that have them so far (no one publishes 2026 precincts for the whole country yet). One PMTiles file
// per office, and a summary for the sidebar.
//
//   node scripts/build-past-2026.mjs [--fetch] [2026-senate | 2026-governor]
//
// County results come from civicAPI, kept in scripts/data/past-2026.json so the maps can be rebuilt if its feed changes
// or goes away; --fetch replaces that file with civicAPI's current numbers. civicAPI stopped short of the final count
// in some states (by 4% in New York), so races in scripts/data/past-2026-certified.json take their certified county
// results instead: from the state's own canvass (IL, KS, NY) or Wikipedia's tables of it, each checked to add up to the
// certified statewide total. Minor candidates those sources lump together are "Others" there.
//
// Precincts come from the Redistricting Data Hub, whose files need a free account and are for noncommercial, nonpartisan
// use with credit. Download each state's "2026 General Election Precinct-Level Results and Boundaries" and unzip it
// into .cache/precincts/rdh2026/<state, like "ga">/; a new state's folder is picked up on the next build.
//
// Needs mapshaper (a dev dependency) and
// tippecanoe (`brew install tippecanoe`). Tiles land in .cache/precincts/tiles/; upload them with
// `scripts/upload-precincts.sh 2026-senate 2026-governor`. Summaries go to public/midterms/past/.
//
// Shapes are the Census Bureau's 2020 counties, which match how the results are reported: Alaska by borough and
// Connecticut by its old counties.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const ROOT = new URL("../", import.meta.url).pathname;
const CACHE = `${ROOT}.cache/precincts`;
const OUT = `${ROOT}public/midterms/past`;
const SNAPSHOT = `${ROOT}scripts/data/past-2026.json`;
const CERTIFIED = `${ROOT}scripts/data/past-2026-certified.json`;
const RDH = `${CACHE}/rdh2026`;
const COUNTIES = `${CACHE}/census/counties-2020-named.geojson`;
const CENSUS = "https://www2.census.gov/geo/tiger/GENZ2020/shp/cb_2020_us_county_500k.zip";
const CIVIC = "https://civicapi.org/api/v2/";
const ELECTION_DATE = "2026-11-03";
const STATES = JSON.parse(readFileSync(`${ROOT}lib/midterms/states.json`, "utf8"));
const POSTAL = new Map(STATES.map(([fips, st]) => [fips, st]));
const POSTALS = new Set(POSTAL.values());
const ELECTIONS = [
  { id: "2026-senate", office: "Senate", rdh: "USS", search: "type=US%20Senate" },
  { id: "2026-governor", office: "Governor", rdh: "GOV", search: "type=Governor&election_type=Statewide" },
];
/** Votes a state counts without a county (overseas ballots in Alaska, Maine and Rhode Island) may be this share of its total. */
const MAX_OUTSIDE_COUNTIES = 0.01;
/** Unaffiliated names under this share of the vote are write-ins, some misspelled; they're counted together as Others. */
const STRAY_SHARE = 0.001;
/** A state's precincts may add up to this much more or less than its total: New Mexico withholds tiny counts, and Wyoming's write-ins are in its precincts only. */
const MAX_PRECINCT_GAP = 0.01;

const sh = (cmd, args) => execFileSync(cmd, args, { stdio: ["ignore", "inherit", "inherit"] });
const mapshaper = (args) => sh(process.execPath, [`${ROOT}node_modules/mapshaper/bin/mapshaper`, ...args, "-quiet"]);

/** Census county shapes with each one's code and name, downloaded once. */
async function countyShapes() {
  if (!existsSync(COUNTIES)) {
    mkdirSync(`${CACHE}/census`, { recursive: true });
    const zip = `${CACHE}/census/cb_2020_us_county_500k.zip`;
    if (!existsSync(zip)) {
      const res = await fetch(CENSUS);
      if (!res.ok) throw new Error(`${CENSUS}: HTTP ${res.status}`);
      writeFileSync(zip, Buffer.from(await res.arrayBuffer()));
    }
    sh("unzip", ["-o", "-q", "-d", `${CACHE}/census/counties-2020`, zip]);
    mapshaper(["-i", `${CACHE}/census/counties-2020/cb_2020_us_county_500k.shp`, "-proj", "wgs84", "-each", "co=GEOID, cn=NAME", "-filter-fields", "co,cn", "-o", COUNTIES, "precision=0.00001"]);
  }
  return JSON.parse(readFileSync(COUNTIES, "utf8")).features.filter((f) => POSTAL.has(f.properties.co.slice(0, 2)));
}

// ---- Snapshot ----

async function civic(path) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(CIVIC + path, { signal: AbortSignal.timeout(30_000) });
    if (res.ok) return res.json();
    if (attempt === 4) throw new Error(`civicAPI ${path}: HTTP ${res.status}`);
    await new Promise((r) => setTimeout(r, attempt * 1500));
  }
}

const placeKey = (name) => name.toLowerCase().replace(/[^a-z]/g, "");
const cleanName = (name) => name.replace(/\s+/g, " ").trim();

/**
 * One race, compacted: its candidates, and each county's votes in the candidates' order. New England's towns and Alaska's
 * House districts repeat the counties' votes and carry no county code, so only coded regions count, plus the few
 * counties whose code civicAPI leaves out ("Le Flore"), matched by name.
 */
function compact(race, office, codeByName) {
  const cands = race.candidates.map((c) => [cleanName(c.name), c.party ?? "", c.votes ?? 0]);
  const index = new Map(cands.map(([name], i) => [name, i]));
  const townState = /^(CT|MA|ME|NH|RI|VT|AK)$/.test(race.province);
  const counties = {};
  for (const region of Object.values(race.region_results ?? {})) {
    const co = region.fips ?? (townState ? undefined : codeByName.get(`${race.province}|${placeKey(region.name)}`));
    if (!co) {
      if (!townState) throw new Error(`${race.election_name}: no county named ${region.name}`);
      continue;
    }
    if (counties[co]) throw new Error(`${race.election_name}: ${region.name} (${co}) is listed twice`);
    const votes = cands.map(() => 0);
    for (const c of region.candidates ?? []) {
      const i = index.get(cleanName(c.name));
      if (i === undefined) throw new Error(`${race.election_name}: ${c.name} is in ${region.name} but not the race`);
      votes[i] += c.votes ?? 0;
    }
    counties[co] = votes;
  }
  return { id: race.id, st: race.province, office, name: race.election_name, updated: race.last_updated, cands, counties };
}

async function takeSnapshot(shapes) {
  const codeByName = new Map(shapes.map(({ properties: { co, cn } }) => [`${POSTAL.get(co.slice(0, 2))}|${placeKey(cn)}`, co]));
  const lists = await Promise.all(ELECTIONS.map(async ({ office, search }) => {
    const { races } = await civic(`race/search?country=US&startDate=${ELECTION_DATE}&endDate=${ELECTION_DATE}&${search}&limit=100`);
    return races.filter((r) => POSTALS.has(r.province)).map((r) => ({ id: r.id, office }));
  }));
  const races = [];
  const wanted = lists.flat();
  for (let i = 0; i < wanted.length; i += 5) {
    races.push(...(await Promise.all(wanted.slice(i, i + 5).map(async ({ id, office }) => compact({ ...(await civic(`race/${id}`)), id }, office, codeByName)))));
  }
  races.sort((a, b) => a.office.localeCompare(b.office) || a.st.localeCompare(b.st));
  mkdirSync(`${ROOT}scripts/data`, { recursive: true });
  const lines = races.map((r) => JSON.stringify(r)).join(",\n");
  writeFileSync(SNAPSHOT, `{"source":"https://civicapi.org","fetched":"${new Date().toISOString()}","races":[\n${lines}\n]}\n`);
  console.log(`snapshot: ${races.length} races`);
}

// ---- Maps ----

const PARTIES = { Democratic: "DEM", Republican: "GOP", Libertarian: "LIB", Green: "GRE", Independent: "IND", Constitution: "CST" };
const UNAFFILIATED = new Set(["", "Write-In", "Nonpartisan", "Other Party", "No Political Party"]);
const partyCode = (party) => PARTIES[party] ?? (UNAFFILIATED.has(party) ? "IND" : party.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase());

const sum = (list) => list.reduce((n, v) => n + v, 0);

/** A race's sidebar summary, and the position in its candidate list of the three the map tells apart. */
function summarize(race) {
  const total = sum(race.cands.map(([, , votes]) => votes));
  const isStray = ([name, party, votes]) => party === "Write-In" || /^write-?ins?$/i.test(name) || (UNAFFILIATED.has(party) && votes < total * STRAY_SHARE);
  const isNone = ([name]) => /^none of these/i.test(name);
  const named = race.cands
    .map((c, i) => ({ i, name: c[0], party: isNone(c) ? "" : partyCode(c[1]), votes: c[2], stray: isStray(c) }))
    .filter((c) => !c.stray && c.votes > 0)
    .sort((a, b) => b.votes - a.votes);
  const d = named.find((c) => c.party === "DEM");
  const r = named.find((c) => c.party === "GOP");
  const a = named.find((c) => c !== d && c !== r && c.party);
  const others = total - sum(named.map((c) => c.votes));
  const pick = (c) => c && { name: c.name, party: c.party };
  return {
    slots: { d: d?.i, r: r?.i, a: a?.i },
    summary: {
      slots: { d: pick(d), r: pick(r), a: pick(a) },
      cands: [...named.map(({ name, party, votes }) => ({ name, party, votes })), ...(others ? [{ name: "Others", party: "", votes: others }] : [])],
      total,
    },
  };
}

const votesBySlot = (votes, slots) => ({ d: votes[slots.d] ?? 0, r: votes[slots.r] ?? 0, a: votes[slots.a] ?? 0, t: sum(votes) });

/** Stops the build when a state's counties are missing, unknown to the map or don't add up to its total. */
function check(race, shapes) {
  const known = new Set(shapes.map((f) => f.properties.co));
  const unknown = Object.keys(race.counties).filter((co) => !known.has(co));
  const missing = [...known].filter((co) => !race.counties[co]);
  if (unknown.length || missing.length) throw new Error(`${race.name}: unknown counties [${unknown}], missing [${missing}]`);
  race.cands.forEach(([name, , votes], i) => {
    const counted = sum(Object.values(race.counties).map((v) => v[i]));
    if (counted > votes) throw new Error(`${race.name}: ${name} has ${counted} votes in the counties but ${votes} statewide`);
  });
  const total = sum(race.cands.map((c) => c[2]));
  const outside = total - sum(Object.values(race.counties).flat());
  if (outside > total * MAX_OUTSIDE_COUNTIES) throw new Error(`${race.name}: ${outside} of ${total} votes are in no county`);
  if (outside) console.log(`${race.name}: ${outside} votes are in no county`);
}

// ---- Precincts ----

/** A shapefile table's field names. */
function dbfFields(path) {
  const b = readFileSync(path);
  const fields = [];
  for (let o = 32; b[o] !== 0x0d; o += 32) fields.push(b.toString("latin1", o, o + 11).replace(/\0.*$/, ""));
  return fields;
}

/**
 * The vote column of one of the map's three candidates. RDH names them by office, party letter and surname
 * ("G26USSDOSS" is Ossoff, D); a surname is only needed when the party letter fits several.
 */
function columnFor(columns, slot, name) {
  const letter = (col) => col[6];
  const fits = columns.filter((c) => (slot === "d" ? letter(c) === "D" : slot === "r" ? letter(c) === "R" : !/[DRO]/.test(letter(c))));
  if (fits.length === 1) return fits[0];
  const surname = name.normalize("NFD").replace(/[^A-Za-z ]/g, "").replace(/ (Jr|Sr|I+)$/, "").trim().split(" ").at(-1).slice(0, 3).toUpperCase();
  const named = fits.filter((c) => c.slice(7) === surname);
  if (named.length !== 1) throw new Error(`no single column for ${name} in ${columns}`);
  return named[0];
}

/** What each state's file calls a precinct, best first; Vermont's are towns, some split ("Colchester · Chittenden 20"). */
const PRECINCT_NAME = `(() => { const p = this.properties, town = p['City/Town'], n = String(p['E_Dist-Pre'] || p.Precinct || p.District || p.PREC_CODE || '').trim();
  const name = town ? (n && n !== '-' ? town + ' · ' + n : town) : n;
  return !name ? 'Precinct' : /^[\\w.-]+$/.test(name) && /\\d/.test(name) ? 'Precinct ' + name : name; })()`;

/** A state's precincts for one race as GeoJSON lines, or null when RDH has none for it here. */
function precinctsOf(race, prefix, slotNames, dir, countyNames) {
  const st = race.st.toLowerCase();
  const shp = `${RDH}/${st}/${st}_2026_gen_all_prec/${st}_2026_gen_all_prec.shp`;
  if (!existsSync(shp)) return null;
  const columns = dbfFields(shp.replace(/\.shp$/, ".dbf")).filter((f) => f.startsWith(`G26${prefix}`));
  if (!columns.length) return null;
  const votes = (cols) => cols.map((c) => `(+${c}||0)`).join("+") || "0";
  const slotVotes = ["d", "r", "a"].map((k) => `${k}=${slotNames[k] ? votes([columnFor(columns, k, slotNames[k].name)]) : "0"}`);
  const fips = STATES.find(([, postal]) => postal === race.st)[0];
  const out = `${dir}/precincts-${race.st}.geojsonl`;
  mapshaper([
    "-i", shp, "-proj", "wgs84", "-each", [`nm=${PRECINCT_NAME}`, `st='${race.st}'`, `co='${fips}' + String(COUNTYFP).padStart(3, '0')`, ...slotVotes, `t=${votes(columns)}`].join(", "),
    "-filter-fields", "st,co,nm,d,r,a,t", "-o", out, "format=geojson", "ndjson", "precision=0.00001",
  ]);
  const features = readFileSync(out, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line));
  const total = sum(race.cands.map((c) => c[2]));
  const counted = sum(features.map((f) => f.properties.t));
  if (Math.abs(counted - total) > total * MAX_PRECINCT_GAP) throw new Error(`${race.name}: precincts add up to ${counted}, not ${total}`);
  const stray = features.find((f) => !countyNames.has(f.properties.co));
  if (stray) throw new Error(`${race.name}: precinct ${stray.properties.nm} is in unknown county ${stray.properties.co}`);
  console.log(`${race.name}: ${features.length} precincts, ${(((counted - total) / total) * 100).toFixed(3)}% off the state total`);
  return features.map((f) => JSON.stringify({ ...f, properties: { ...f.properties, cn: countyNames.get(f.properties.co) } }));
}

function build({ id, office, rdh }, races, shapes) {
  const dir = `${CACHE}/out/${id}`;
  mkdirSync(dir, { recursive: true });
  const states = {};
  const stateVotes = new Map();
  const features = [];
  const precincts = [];
  const countyNames = new Map(shapes.map((f) => [f.properties.co, f.properties.cn]));
  for (const race of races) {
    const fips = STATES.find(([, st]) => st === race.st)[0];
    const own = shapes.filter((f) => f.properties.co.startsWith(fips));
    check(race, own);
    const { slots, summary } = summarize(race);
    if (states[race.st]) throw new Error(`${race.name}: ${race.st} has two ${office} races`);
    states[race.st] = summary;
    stateVotes.set(race.st, votesBySlot(race.cands.map((c) => c[2]), slots));
    precincts.push(...(precinctsOf(race, rdh, summary.slots, dir, countyNames) ?? []));
    for (const f of own) features.push({ ...f, properties: { st: race.st, ...f.properties, ...votesBySlot(race.counties[f.properties.co], slots) } });
  }
  const counties = `${dir}/counties.geojson`;
  const outlines = `${dir}/states.geojson`;
  writeFileSync(counties, JSON.stringify({ type: "FeatureCollection", features }));
  mapshaper(["-i", counties, "-dissolve", "st", "-o", outlines, "precision=0.00001"]);
  // A state shows its own total, which includes the votes in no county.
  const dissolved = JSON.parse(readFileSync(outlines, "utf8"));
  writeFileSync(outlines, JSON.stringify({ ...dissolved, features: dissolved.features.map((f) => ({ ...f, properties: { ...f.properties, ...stateVotes.get(f.properties.st) } })) }));

  mkdirSync(`${CACHE}/tiles`, { recursive: true });
  writeFileSync(`${dir}/precincts.geojsonl`, `${precincts.join("\n")}\n`);
  const shared = ["--force", "-z", "11", "--generate-ids", "--detect-shared-borders", "--quiet"];
  // Counties are few enough to keep every one at every zoom, so none are merged and each keeps its own votes.
  sh("tippecanoe", ["-o", `${dir}/places.pmtiles`, ...shared, "-Z", "2", "--no-feature-limit", "--no-tile-size-limit", "--no-tiny-polygon-reduction", "-L", `counties:${counties}`, "-L", `states:${outlines}`]);
  // Precincts start at the zoom where single counties are big enough to look inside; from afar the map is all counties.
  sh("tippecanoe", [
    "-o", `${dir}/precincts.pmtiles`, ...shared, "-Z", "6", "--coalesce-densest-as-needed", "--extend-zooms-if-still-dropping",
    ...["d", "r", "a", "t"].map((k) => `--accumulate-attribute=${k}:sum`), "-L", `precincts:${dir}/precincts.geojsonl`,
  ]);
  sh("tile-join", ["-o", `${CACHE}/tiles/${id}.pmtiles`, "--force", "--no-tile-size-limit", "--quiet", `${dir}/places.pmtiles`, `${dir}/precincts.pmtiles`]);
  writeFileSync(`${OUT}/${id}.json`, JSON.stringify({ id, year: 2026, office, states }));
  console.log(`${id}: ${races.length} states, ${features.length} counties, ${precincts.length} precincts, ${sum([...stateVotes.values()].map((v) => v.t)).toLocaleString()} votes`);
}

const shapes = await countyShapes();
if (process.argv.includes("--fetch") || !existsSync(SNAPSHOT)) await takeSnapshot(shapes);
const certified = JSON.parse(readFileSync(CERTIFIED, "utf8")).races;
const races = JSON.parse(readFileSync(SNAPSHOT, "utf8")).races.map((race) => ({ ...race, ...certified.find((c) => c.st === race.st && c.office === race.office) }));
const wanted = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
for (const election of ELECTIONS) if (!wanted.length || wanted.includes(election.id)) build(election, races.filter((r) => r.office === election.office), shapes);
