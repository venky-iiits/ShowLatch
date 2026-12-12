import { useEffect, useState } from 'react';
import api from '../lib/apiClient';

const indiaTime = value => new Date(value).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
const field = 'block w-full bg-neutral-900 rounded p-2';
const action = 'bg-primary rounded px-3 py-2';

export default function OwnerSchedule({ theatre, canAddScreen }) {
  const path = '/api/user/theatres/' + theatre._id;
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(null);
  const [view, setView] = useState('Screens');
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    api.get(path + '/schedule', { signal: controller.signal }).then(({data}) => setData(data))
      .catch(() => { if (!controller.signal.aborted) setMessage('Could not load the schedule. Try refreshing.'); });
    return () => controller.abort();
  }, [path, version]);

  async function save(event, target) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    if (target === 'shows') body.price = Number(body.price);
    setBusy(true);
    try {
      const updating = target === 'shows' && editing;
      if (updating) await api.put(path + '/shows/' + editing._id, body);
      else await api.post(path + '/' + target, body);
      if (updating) setEditing(null);
      form.reset();
      setMessage(target === 'screens' ? 'Screen added.' : updating ? 'Show updated.' : 'Show scheduled.');
      setVersion(v => v+1);
    } catch (e) { setMessage(e.response?.data?.message || 'Could not save. Please try again.'); }
    finally { setBusy(false); }
  }
  async function remove(show) {
    if (!window.confirm(`Delete ${show.movie?.title} at ${indiaTime(show.showDateTime)} from ${show.hall}?`)) return;
    setBusy(true);
    try {
      await api.delete(path + '/shows/' + show._id);
      if (editing?._id === show._id) setEditing(null);
      setVersion(v => v+1);
      setMessage('Show deleted.');
    } catch (e) { setMessage(e.response?.data?.message || 'Unable to delete show.'); }
    finally { setBusy(false); }
  }
  const editDateTime = editing ? new Date(new Date(editing.showDateTime).getTime() + 330 * 60000).toISOString() : '';
  const shows = new Map(data?.shows.map(show => [show._id,show]));
  return <section className="mt-4 space-y-4">
    <div className="owner-tools"><nav aria-label="Theatre management">{['Screens','Showtimes','Bookings'].map(item =>
      <button key={item} aria-pressed={view === item} onClick={() => {setView(item);setMessage('');}}>{item}</button>)}</nav>
    <button onClick={() => setVersion(v => v+1)} className="owner-refresh">Refresh</button></div>
    <p role="status">{message}</p>
    {!data && !message && <p>Loading theatre details…</p>}
    {data && <>
      {view === 'Screens' && <>
      <h4 className="font-semibold">Screens</h4>
      {!data.screens.length && <p>{canAddScreen ? 'Add your first screen to start scheduling shows.' : 'No screens registered.'}</p>}
      <ul className="owner-screens">{data.screens.map(s => <li key={s._id}>{s.name}</li>)}</ul>
      {canAddScreen && <form onSubmit={e => save(e,'screens')} className="grid gap-2">
        <label>Screen name<input className={field} name="name" required maxLength={80}/></label>
        <button className={action} disabled={busy}>Add screen</button>
      </form>}
      </>}
      {view === 'Showtimes' && <>
      {canAddScreen && !data.screens.length && <button onClick={() => setView('Screens')} className="underline">Add a screen to schedule a show</button>}
      {data.screens.length > 0 && <form id="owner-show-form" key={editing?._id || 'new'} onSubmit={e => save(e,'shows')} className="grid gap-2">
        <h4 className="font-semibold">{editing ? 'Edit show' : 'Schedule a show'}</h4>
        <label>Screen<select name="screenId" defaultValue={editing?.screen} className={field} required>{data.screens.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select></label>
        <label>Movie<select name="movieId" defaultValue={editing?.movie?._id} className={field} required>{data.movies.map(m => <option key={m._id} value={m._id}>{m.title}</option>)}</select></label>
        <label>Date<input type="date" name="date" defaultValue={editDateTime.slice(0,10)} className={field} required/></label>
        <label>Start time (India)<input type="time" name="time" defaultValue={editDateTime.slice(11,16)} className={field} required/></label>
        <label>Base ticket price<input type="number" name="price" defaultValue={editing?.showPrice} min="0.01" step="0.01" className={field} required/></label>
        <button className={action} disabled={busy}>{editing ? 'Save changes' : 'Schedule show'}</button>
        {editing && <button type="button" onClick={() => setEditing(null)}>Cancel edit</button>}
      </form>}
      <h4 className="font-semibold">Scheduled shows</h4>
      {data.shows.length ? data.shows.map(s => {
        const locked = data.bookings.some(b => b.show === s._id) || Object.keys(s.occupiedSeats || {}).length > 0;
        return <article className="rounded-xl border border-white/15 p-4" key={s._id}>
          <h5 className="font-semibold">{s.movie?.title}</h5><p>{s.hall}</p>
          <p>{indiaTime(s.showDateTime)} IST · Base price {import.meta.env.VITE_CURRENCY || '$'}{s.showPrice}</p>
          {locked ? <p>Booking history recorded · Schedule locked</p> : <div className="mt-3 flex gap-4">
            <button disabled={busy} className="underline" onClick={() => {setEditing(s); document.getElementById('owner-show-form')?.scrollIntoView({block:'center'});}}>Edit show</button>
            <button disabled={busy} className="text-rose-300" onClick={() => remove(s)}>Delete show</button>
          </div>}
        </article>;
      }) : <p>No shows scheduled.</p>}
      </>}
      {view === 'Bookings' && <>
      <h4 className="font-semibold">Bookings</h4>
      {data.bookings.length ? data.bookings.map(b => <p key={b._id}>{shows.get(b.show)?.movie?.title} · {indiaTime(shows.get(b.show).showDateTime)} · {b.bookedSeats.join(', ')} · {b.amount} · {b.isPaid ? 'Paid' : b.status}</p>) : <p>No bookings yet.</p>}
      </>}
    </>}
  </section>;
}
