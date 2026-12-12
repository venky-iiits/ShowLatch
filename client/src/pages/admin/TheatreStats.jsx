import { useEffect, useState } from 'react';
import api from '../../lib/apiClient';

export default function TheatreStats({ revision }) {
  const [group,setGroup] = useState('theatres');
  const [stats,setStats] = useState(null);
  const [error,setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    api.get('/api/admin/theatre-stats',{signal:controller.signal}).then(({data}) => {setStats(data);setError('');})
      .catch(() => {if (!controller.signal.aborted) setError('Could not load statistics. Use Refresh to retry.');});
    return () => controller.abort();
  }, [revision]);
  return <section className="catalog-panel"><h2>Performance</h2><p>All-time shows, paid bookings, tickets sold, and revenue.</p>
    <nav className="catalog-actions" aria-label="Group statistics">{['theatres','screens','movies'].map(key =>
      <button key={key} aria-pressed={group === key} onClick={() => setGroup(key)}>{key}</button>)}</nav>
    {error ? <p role="alert">{error}</p> : !stats ? <p>Loading statistics…</p> :
    <div className="catalog-scroll"><table><thead><tr>{[group,'Shows','Paid bookings','Tickets','Revenue'].map(x=><th key={x}>{x}</th>)}</tr></thead>
      <tbody>{stats[group].map(row=><tr key={row.id}><th>{row.name}</th><td>{row.shows}</td><td>{row.bookings}</td><td>{row.tickets}</td><td>{import.meta.env.VITE_CURRENCY || '$'}{row.revenue.toLocaleString()}</td></tr>)}</tbody>
    </table>{!stats[group].length && <p>No records yet.</p>}</div>}
  </section>;
}
