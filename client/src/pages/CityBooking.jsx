import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../lib/apiClient';
import { formatPrice } from '../lib/formatPrice';

const showTime = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const field = 'mt-2 block w-full rounded-lg border border-white/20 bg-neutral-900 p-3';

export default function CityBooking() {
  const [params, setParams] = useSearchParams();
  const [shows, setShows] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api.get('/api/show/customer-schedule', { signal: controller.signal }).then(({data}) => setShows(data.shows))
      .catch(() => { if (!controller.signal.aborted) setError('Unable to load showtimes.'); });
    return () => controller.abort();
  }, [retry]);
  const city = params.get('city') || '';
  const movie = params.get('movie') || '';
  const cities = [...new Set((shows || []).map(s => s.theatre.city))].sort();
  const local = (shows || []).filter(s => s.theatre.city === city);
  const movies = new Map(local.map(s => [s.movie._id, s.movie]));
  const screenings = local.filter(s => s.movie._id === movie);
  const venues = new Map(screenings.map(s => [s.theatre._id, s.theatre]));

  return <section className="mx-auto max-w-5xl px-5 pt-32 pb-20 min-h-[70vh]">
    <h1 className="text-4xl font-semibold mb-7">Book movie tickets</h1>
    {error ? <p role="alert">{error} <button className="underline" onClick={()=>{setError('');setRetry(n=>n+1);}}>Retry</button></p> :
      !shows ? <p role="status">Loading showtimes…</p> : !cities.length ? <p>No shows are open for booking in the next seven days.</p> :
      <>
        <label className="block max-w-xs">City<select aria-label="City" className={field} value={city} onChange={e => setParams(e.target.value ? { city: e.target.value } : {})}>
          <option value="">Select city</option>{cities.map(c => <option key={c}>{c}</option>)}
        </select></label>
        {city && !movies.has(movie) && <section className="mt-8">
          <h2 className="mb-5 text-2xl font-semibold">Now showing in {city}</h2>
          {!movies.size && <p>No bookable movies in this city.</p>}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {[...movies.values()].map(m => <Link key={m._id} to={'?' + new URLSearchParams({city, movie:m._id})}
              aria-label={'Showtimes for ' + m.title}
              className="group rounded-xl border border-white/15 bg-neutral-900 overflow-hidden hover:border-primary focus-visible:outline-primary">
              <img src={m.poster_path || '/demo-art/poster.png'} alt="" loading="lazy"
                onError={e => { if (!e.currentTarget.src.endsWith('/demo-art/poster.png')) e.currentTarget.src = '/demo-art/poster.png'; }}
                className="aspect-2/3 w-full object-cover"/>
              <div className="p-3"><h3 className="font-semibold">{m.title}</h3>
                {m.runtime > 0 && <span className="text-sm text-gray-400">{m.runtime} min</span>}</div>
            </Link>)}
          </div>
        </section>}
        {movies.has(movie) && <section className="mt-8">
          <Link className="text-sm underline" to={'?' + new URLSearchParams({city})}>All movies in {city}</Link>
          <h2 className="mt-4 text-3xl font-semibold">{movies.get(movie).title}</h2>
          <p className="mt-1 text-gray-300">Choose a showtime (IST)</p>
          {[...venues.values()].map(t => <article key={t._id} className="mt-4 rounded-xl border border-white/15 bg-neutral-900 p-5">
            <h3 className="text-lg font-semibold">{t.name}</h3>
            <div className="mt-3 flex flex-wrap gap-3">{screenings.filter(s => s.theatre._id === t._id).map(s => <Link key={s._id}
              className="rounded-lg border border-primary/60 px-4 py-3 hover:bg-primary/20"
              to={'/movies/'+encodeURIComponent(movie)+'/'+s.date+'?show='+encodeURIComponent(s._id)}>
              <strong>{showTime.format(new Date(s.showDateTime))}</strong><span className="block text-sm">{s.screen.name} · from {formatPrice(s.showPrice)}</span>
            </Link>)}</div>
          </article>)}
        </section>}
      </>}
  </section>;
}
