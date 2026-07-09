import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, CalendarDays, Newspaper, PlayCircle, Search, Star, Trophy, Users } from 'lucide-react';
import './styles.css';

const leagues = [
  { key: 'all', label: 'Live', emoji: '🔥' },
  { key: 'nfl', label: 'NFL', emoji: '🏈' },
  { key: 'nba', label: 'NBA', emoji: '🏀' },
  { key: 'nhl', label: 'NHL', emoji: '🏒' },
  { key: 'soccer', label: 'Soccer', emoji: '⚽' }
];

const soccerLeagues = ['World Cup', 'Champions League', 'Premier League', 'MLS', 'La Liga', 'Liga MX', 'Bundesliga', 'Serie A', 'Ligue 1', 'Saudi Pro League'];

function formatScore(game) {
  return `${game.emoji} ${game.away} ${game.awayScore}  ${game.home} ${game.homeScore} | ${game.time || game.status}`;
}

function Header({ mode, updatedAt }) {
  return (
    <header className="hero">
      <div className="brandBlock">
        <img src="/streamchamps-logo.png" alt="StreamChamps" className="logo" />
        <div>
          <p className="eyebrow">Powered by StreamChamps</p>
          <h1>Live Score Hub</h1>
          <p className="sub">League-wide scores, news, schedules, standings, stats, and video hub.</p>
        </div>
      </div>
      <div className="statusPill"><span className={`dot ${mode}`}></span>{mode === 'live' ? 'Live Data' : mode === 'demo' ? 'Demo until API key added' : 'Ticker Ready'}<br/><small>{updatedAt ? new Date(updatedAt).toLocaleTimeString() : 'Loading'}</small></div>
    </header>
  );
}

function Ticker({ games }) {
  const text = games.length ? games.map(formatScore).join('     •     ') : '⚡ StreamChamps Live Score Ticker loading...';
  return <div className="ticker"><div className="tickerTrack">{text}</div></div>;
}

function GameCard({ game, onOpen }) {
  const live = String(game.status || '').toLowerCase().includes('live') || String(game.time || '').includes('Q') || String(game.time || '').includes("'");
  return (
    <button className="gameCard" onClick={() => onOpen(game)}>
      <div className="gameTop"><span>{game.emoji} {game.league}</span><b className={live ? 'liveBadge' : 'finalBadge'}>{live ? 'LIVE' : game.status || 'GAME'}</b></div>
      <div className="scoreRow"><span>{game.away}</span><strong>{game.awayScore}</strong></div>
      <div className="scoreRow"><span>{game.home}</span><strong>{game.homeScore}</strong></div>
      <div className="gameFoot">{game.time || game.date} · Tap for details</div>
    </button>
  );
}

function DetailModal({ game, onClose }) {
  if (!game) return null;
  return (
    <div className="modalBackdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose}>×</button>
        <p className="eyebrow">{game.emoji} {game.league} Game Center</p>
        <h2>{game.away} at {game.home}</h2>
        <div className="bigScore"><span>{game.away}<b>{game.awayScore}</b></span><span>{game.home}<b>{game.homeScore}</b></span></div>
        <p className="sub">Status: {game.status} · {game.time}</p>
        <div className="modalGrid">
          <div><Trophy size={18}/> Box score coming next</div>
          <div><Users size={18}/> Player leaders</div>
          <div><Activity size={18}/> Team stats</div>
          <div><PlayCircle size={18}/> Videos</div>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [active, setActive] = useState('all');
  const [data, setData] = useState({ games: [], mode: 'loading', updatedAt: '' });
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadScores(sport = active) {
    setLoading(true);
    try {
      const res = await fetch(`/api/scores?sport=${sport}`);
      const json = await res.json();
      setData(json);
    } catch (e) {
      setData({ games: [], mode: 'error', updatedAt: new Date().toISOString(), message: e.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadScores(active); const id = setInterval(() => loadScores(active), 30000); return () => clearInterval(id); }, [active]);

  const games = data.games || [];
  const featureCards = useMemo(() => [
    { icon: Newspaper, title: 'Breaking News', text: 'Sports news hub powered by StreamChamps.', action: 'Open News' },
    { icon: CalendarDays, title: 'Schedules', text: 'Today, tomorrow, and league calendars.', action: 'View Schedule' },
    { icon: Trophy, title: 'Standings', text: 'League tables and playoff races.', action: 'View Standings' },
    { icon: PlayCircle, title: 'Video Hub', text: 'Highlights, previews, and recaps.', action: 'Watch Videos' }
  ], []);

  return (
    <main>
      <Header mode={data.mode} updatedAt={data.updatedAt} />
      <Ticker games={games} />
      <nav className="tabs">{leagues.map((l) => <button key={l.key} onClick={() => setActive(l.key)} className={active === l.key ? 'active' : ''}>{l.emoji} {l.label}</button>)}</nav>
      <section className="panel">
        <div className="sectionTitle"><h2>{active === 'all' ? 'Live Scoreboard' : leagues.find(l=>l.key===active)?.label + ' Scoreboard'}</h2><button onClick={() => loadScores(active)}>{loading ? 'Refreshing...' : 'Refresh'}</button></div>
        <div className="cards">{games.map((g) => <GameCard key={g.id} game={g} onOpen={setSelected} />)}</div>
        {!games.length && <p className="empty">No games loaded yet. Add your API key in Vercel or check today's schedule.</p>}
      </section>
      <section className="features">{featureCards.map(({ icon: Icon, title, text, action }) => <button className="feature" key={title}><Icon/><b>{title}</b><span>{text}</span><small>{action} →</small></button>)}</section>
      <section className="soccerPanel"><h2>⚽ Soccer Coverage</h2><div className="chips">{soccerLeagues.map(l => <button key={l}>{l}</button>)}</div></section>
      <footer><img src="/streamchamps-logo.png" alt="StreamChamps"/> <span>StreamChamps Sports Hub · Built for live scores, news, videos, standings, schedules, and stats.</span></footer>
      <DetailModal game={selected} onClose={() => setSelected(null)} />
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
