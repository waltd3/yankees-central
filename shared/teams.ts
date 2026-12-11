// MLB opponents, keyed by the standard abbreviation.
export const TEAMS: Record<string, string> = {
  ATH: "Athletics",
  ATL: "Atlanta Braves",
  AZ: "Arizona Diamondbacks",
  BAL: "Baltimore Orioles",
  BOS: "Boston Red Sox",
  CHC: "Chicago Cubs",
  CIN: "Cincinnati Reds",
  CLE: "Cleveland Guardians",
  COL: "Colorado Rockies",
  CWS: "Chicago White Sox",
  DET: "Detroit Tigers",
  HOU: "Houston Astros",
  KC: "Kansas City Royals",
  LAA: "Los Angeles Angels",
  LAD: "Los Angeles Dodgers",
  MIA: "Miami Marlins",
  MIL: "Milwaukee Brewers",
  MIN: "Minnesota Twins",
  NYM: "New York Mets",
  PHI: "Philadelphia Phillies",
  PIT: "Pittsburgh Pirates",
  SD: "San Diego Padres",
  SEA: "Seattle Mariners",
  SF: "San Francisco Giants",
  STL: "St. Louis Cardinals",
  TB: "Tampa Bay Rays",
  TEX: "Texas Rangers",
  TOR: "Toronto Blue Jays",
  WSH: "Washington Nationals",
};

// Other spellings people type, mapped to the code above.
const ALIASES: Record<string, string> = {
  OAK: "ATH", ARI: "AZ", ARZ: "AZ", CHW: "CWS", KAN: "KC", KCR: "KC",
  SDP: "SD", SDG: "SD", SFG: "SF", SFO: "SF", TBR: "TB", TBD: "TB",
  WAS: "WSH", WSN: "WSH", ANA: "LAA", FLA: "MIA",
};

export function teamName(code: string): string {
  return TEAMS[code] ?? code;
}

/** Find a team from a code, an alias, or (part of) its name. */
export function findTeam(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  const upper = raw.toUpperCase();
  if (TEAMS[upper]) return upper;
  if (ALIASES[upper]) return ALIASES[upper];
  const lower = raw.toLowerCase();
  const hit = Object.entries(TEAMS).find(
    ([, name]) => name.toLowerCase() === lower || name.toLowerCase().endsWith(" " + lower) || name.toLowerCase().includes(lower),
  );
  return hit ? hit[0] : null;
}
