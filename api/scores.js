// Vercel serverless proxy. Keeps your BALLDONTLIE_API_KEY off the public website.
const API_KEY = process.env.BALLDONTLIE_API_KEY;
const TODAY = new Date().toISOString().slice(0, 10);

const SPORTS = {
  nba: { label: 'NBA', emoji: '🏀', base: 'https://api.balldontlie.io/v1', path: '/games' },
  nfl: { label: 'NFL', emoji: '🏈', base: 'https://api.balldontlie.io/v1', path: '/nfl/games' },
  nhl: { label: 'NHL', emoji: '🏒', base: 'https://api.balldontlie.io/v1', path: '/nhl/games' },
  soccer: { label: 'Soccer', emoji: '⚽', base: 'https://api.balldontlie.io/v1', path: '/soccer/games' }
};

function demoGames() {
  return [
    { id: 'demo-nba-1', league: 'NBA', emoji: '🏀', away: 'NYK', home: 'BOS', awayScore: 104, homeScore: 101, status: 'Final', time: 'Final' },
    { id: 'demo-nfl-1', league: 'NFL', emoji: '🏈', away: 'DAL', home: 'PHI', awayScore: 17, homeScore: 21, status: 'Live', time: '4Q 8:12' },
    { id: 'demo-soc-1', league: 'Soccer', emoji: '⚽', away: 'Arsenal', home: 'Liverpool', awayScore: 2, homeScore: 1, status: 'Live', time: "78'" },
    { id: 'demo-nhl-1', league: 'NHL', emoji: '🏒', away: 'CAR', home: 'NYR', awayScore: 3, homeScore: 2, status: 'Final', time: 'Final' }
  ];
}

function normalizeGame(raw, sportKey) {
  const s = SPORTS[sportKey];
  const homeTeam = raw.home_team || raw.home || raw.homeTeam || raw.home_team_name || {};
  const awayTeam = raw.visitor_team || raw.away_team || raw.away || raw.awayTeam || raw.visitor_team_name || {};
  const homeName = homeTeam.abbreviation || homeTeam.name || homeTeam.full_name || raw.home_team_name || raw.home || 'HOME';
  const awayName = awayTeam.abbreviation || awayTeam.name || awayTeam.full_name || raw.visitor_team_name || raw.away_team_name || raw.away || 'AWAY';
  return {
    id: String(raw.id || `${sportKey}-${Math.random()}`),
    league: s.label,
    emoji: s.emoji,
    away: awayName,
    home: homeName,
    awayScore: raw.visitor_team_score ?? raw.away_team_score ?? raw.awayScore ?? raw.away_score ?? 0,
    homeScore: raw.home_team_score ?? raw.homeScore ?? raw.home_score ?? 0,
    status: raw.status || raw.period || raw.game_status || raw.state || 'Scheduled',
    time: raw.time || raw.clock || raw.status || raw.date || TODAY,
    date: raw.date || raw.datetime || TODAY
  };
}

async function fetchSport(sportKey) {
  const sport = SPORTS[sportKey];
  const url = `${sport.base}${sport.path}?dates[]=${TODAY}`;
  const res = await fetch(url, {
    headers: {
      Authorization: API_KEY || '',
      'Content-Type': 'application/json'
    }
  });
  if (!res.ok) throw new Error(`${sport.label} ${res.status}`);
  const json = await res.json();
  const rows = Array.isArray(json.data) ? json.data : Array.isArray(json.games) ? json.games : [];
  return rows.map((g) => normalizeGame(g, sportKey));
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=20, stale-while-revalidate=30');

  const sport = String(req.query.sport || 'all').toLowerCase();
  const keys = sport === 'all' ? Object.keys(SPORTS) : [sport].filter((k) => SPORTS[k]);

  if (!API_KEY) {
    return res.status(200).json({
      mode: 'demo',
      message: 'Add BALLDONTLIE_API_KEY in Vercel to turn on live data.',
      updatedAt: new Date().toISOString(),
      games: demoGames()
    });
  }

  try {
    const chunks = await Promise.allSettled(keys.map(fetchSport));
    const games = chunks.flatMap((x) => (x.status === 'fulfilled' ? x.value : []));
    return res.status(200).json({
      mode: games.length ? 'live' : 'empty',
      updatedAt: new Date().toISOString(),
      games: games.length ? games : demoGames(),
      note: games.length ? 'Live data loaded.' : 'No games returned for today, showing demo cards.'
    });
  } catch (err) {
    return res.status(200).json({
      mode: 'fallback',
      error: err.message,
      updatedAt: new Date().toISOString(),
      games: demoGames()
    });
  }
}
