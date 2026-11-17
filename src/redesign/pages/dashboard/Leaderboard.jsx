import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Crown, Loader2, RefreshCw } from 'lucide-react';
import { useStore } from '../../lib/store';
import { Avatar, BadgeIcon } from '../../components/ProfileBits';
import { PageTitle } from '../../components/Controls';

export default function Leaderboard() {
  const { user, db } = useStore();
  const [rows, setRows] = useState([]);
  const [state, setState] = useState('loading');
  const load = async () => {
    setState('loading');
    try {
      const response = await fetch('/api/top-profiles');
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !Array.isArray(result.profiles)) throw new Error(result.error || 'Leaderboard could not be loaded.');
      setRows(result.profiles.slice(0, 50));
      setState('ready');
    } catch {
      const fallback = Object.values(db?.users || {})
        .filter((entry) => entry && !entry.banned)
        .map((entry) => ({
          username: entry.username,
          displayName: entry.profile?.displayName || entry.username,
          avatar: entry.profile?.media?.avatar || { type: 'image', src: '' },
          badges: entry.profile?.shownBadges || entry.profile?.badges || [],
          views: Number(entry.profile?.views) || 0,
        }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 50);
      if (fallback.length) {
        setRows(fallback);
        setState('ready');
      } else {
        setState('error');
      }
    }
  };
  useEffect(() => { load(); }, [Object.keys(db?.users || {}).length]);
  const podium = state === 'ready' ? rows.slice(0, 3) : [];
  const rest = state === 'ready' ? rows.slice(3) : [];
  const mine = rows.findIndex((entry) => entry.username === user.username);
  return (
    <div data-testid="leaderboard-page" className="ws-page">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle title="Leaderboard" sub="The most viewed pages on user.pet. Updated about once an hour." />
        {mine >= 0 && <p className="mb-6 text-sm text-muted-foreground">You're <span className="font-figure text-lg text-foreground">#{mine + 1}</span></p>}
      </div>
      {state === 'loading' && <div className="panel flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading view totals…</div>}
      {state === 'error' && <div className="panel grid place-items-center gap-3 p-10 text-sm text-muted-foreground"><p>The leaderboard could not load.</p><button onClick={load} className="inline-flex h-9 items-center gap-2 rounded-md border border-line-strong px-4 text-foreground hover:bg-surface-raised"><RefreshCw className="h-4 w-4" />Try again</button></div>}
      {state === 'ready' && !rows.length && <p className="panel p-10 text-center text-sm text-muted-foreground">No page views yet. Share your page and you could be first.</p>}
      {podium.length > 0 && (
        <div className={`grid gap-4 ${podium.length === 1 ? 'mx-auto max-w-xs' : podium.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`} data-testid="leaderboard-podium">
          {podium.map((entry, index) => (
            <Link key={entry.username} to={`/${entry.username}`} data-testid={`leaderboard-row-${entry.username}`} className={`panel flex flex-col items-center p-6 text-center hover:border-line-strong ${index === 0 ? 'sm:order-2 sm:-mt-0' : index === 1 ? 'sm:order-1 sm:mt-6' : 'sm:order-3 sm:mt-10'} ${entry.username === user.username ? 'border-primary/60' : ''}`}>
              <span className={`font-figure text-3xl ${index === 0 ? 'text-primary' : 'text-faint'}`}>{index === 0 ? <Crown className="size-7" aria-label="First" /> : `#${index + 1}`}</span>
              <Avatar media={entry.avatar} name={entry.username} size={index === 0 ? 72 : 60} className="mt-3" />
              <p className="mt-3 flex max-w-full items-center gap-1.5 truncate text-base text-foreground">{entry.displayName}{(entry.badges || []).slice(0, 2).map((badge) => <BadgeIcon key={badge} id={badge} size={11} />)}</p>
              <p className="text-xs text-faint">@{entry.username}</p>
              <p className="mt-3 flex items-center gap-1.5 text-sm tabular-nums text-muted-foreground"><Eye className="size-4" aria-hidden="true" />{Number(entry.views || 0).toLocaleString('en-GB')}</p>
            </Link>
          ))}
        </div>
      )}
      {rest.length > 0 && (
        <ol className="panel mt-4 divide-y divide-line overflow-hidden" start={4}>
          {rest.map((entry, index) => (
            <li key={entry.username}>
              <Link to={`/${entry.username}`} data-testid={`leaderboard-row-${entry.username}`} className={`flex items-center gap-4 px-5 py-3 hover:bg-surface-raised ${entry.username === user.username ? 'bg-surface-raised' : ''}`}>
                <span className="w-8 text-sm tabular-nums text-faint">#{index + 4}</span>
                <Avatar media={entry.avatar} name={entry.username} size={36} />
                <span className="min-w-0 flex-1"><span className="flex items-center gap-1.5 truncate text-sm text-foreground">{entry.displayName}{(entry.badges || []).slice(0, 3).map((badge) => <BadgeIcon key={badge} id={badge} size={11} />)}</span><span className="block text-xs text-faint">@{entry.username}</span></span>
                <span className="flex items-center gap-1.5 text-sm tabular-nums text-muted-foreground"><Eye className="size-4" aria-hidden="true" />{Number(entry.views || 0).toLocaleString('en-GB')}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
