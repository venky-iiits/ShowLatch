import { useEffect, useState } from 'react';
import './catalog.css';
import api from '../../lib/apiClient';

const empty = { title: '', overview: '', original_language: 'te', release_date: '', runtime: '', genre: '', poster_path: '' };
const labels = { title: 'Title', overview: 'Synopsis', original_language: 'Language code', release_date: 'Release date', runtime: 'Duration (minutes)', genre: 'Genres (comma separated)', poster_path: 'Poster URL (optional)' };

export default function ManageMovies() {
  const [movies, setMovies] = useState([]);
  const [id, setId] = useState('');
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(false);
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api.get('/api/admin/movies', { signal: controller.signal }).then(({data}) => {setMovies(data.movies);setLoaded(true);})
      .catch(() => { if (!controller.signal.aborted) setMessage('Could not load movies. Refresh to retry.'); });
    return () => controller.abort();
  }, [revision]);
  function select(value) {
    const movie = movies.find(item => item._id === value);
    setId(value);
    setEditing(true);
    setMessage('');
    setForm(movie ? { ...movie, genre: movie.genres.map(item => item.name).join(', '), poster_path: movie.poster_path === '/demo-art/poster.png' ? '' : movie.poster_path } : empty);
  }
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const body = Object.fromEntries(Object.keys(empty).map(key => [key, form[key]]));
      body.runtime = Number(body.runtime);
      const { data } = id ? await api.put('/api/admin/movies/' + id, body) : await api.post('/api/admin/movies', body);
      setMovies(current => [...current.filter(item => item._id !== data.movie._id), data.movie].sort((a,b) => a.title.localeCompare(b.title)));
      setId(data.movie._id);
      setEditing(false);
      setMessage('Movie saved.');
    } catch (error) { setMessage(error.response?.data?.message || 'Unable to save movie.'); }
    finally { setBusy(false); }
  }
  async function remove(movie) {
    if (!window.confirm(`Remove “${movie.title}” from the movie catalog?`)) return;
    setBusy(true);
    try {
      await api.delete('/api/admin/movies/' + movie._id);
      setMovies(current => current.filter(m => m._id !== movie._id));
      setMessage('Movie removed from the catalog.');
    } catch (error) { setMessage(error.response?.data?.message || 'Unable to delete movie.'); }
    finally { setBusy(false); }
  }
  const filtered = movies.filter(m => m.title.toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="catalog-admin"><header><h1>Manage movies</h1>
    {!editing && <button className="catalog-primary" disabled={busy} onClick={() => select('')}>Add movie</button>}</header>
    {message && <p role="status">{message}</p>}
    {editing ? <form className="catalog-panel" onSubmit={save}><h2>{id ? 'Edit movie' : 'New movie'}</h2>
      <fieldset disabled={busy} className="catalog-fields">{Object.entries(labels).map(([key,label]) => <label key={key}>{label}
        {key === 'overview' ? <textarea required rows={4} value={form[key]} onChange={e => setForm({...form,[key]:e.target.value})}/> :
        <input type={({release_date:'date',runtime:'number',poster_path:'url'})[key] || 'text'} min={key === 'runtime' ? 1 : undefined}
          required={key !== 'poster_path'} value={form[key] ?? ''} onChange={e => setForm({...form,[key]:e.target.value})}/>}</label>)}
        <div className="catalog-actions"><button className="catalog-primary">{busy ? 'Saving…' : 'Save movie'}</button>
          <button type="button" onClick={() => setEditing(false)}>Cancel</button></div>
      </fieldset></form> : <>
      <div className="catalog-tools"><input type="search" aria-label="Search catalog" placeholder="Search by movie title" value={query} onChange={e=>setQuery(e.target.value)}/>
        {loaded && <span>{filtered.length} movies</span>}</div>
      {!loaded && <button onClick={() => setRevision(v=>v+1)}>Reload catalog</button>}
      {loaded && !filtered.length && <p>No matching movies.</p>}
      <div className="catalog-grid">{filtered.map(movie => <article className="catalog-panel" key={movie._id}>
        <img loading="lazy" src={movie.poster_path} alt="" onError={e=>{e.currentTarget.onerror=null;if(!e.currentTarget.src.endsWith('/demo-art/poster.png')) e.currentTarget.src='/demo-art/poster.png';}}/>
        <h2>{movie.title}</h2><p>{movie.release_date} · {movie.runtime} min · {movie.original_language}</p>
        <details><summary>Movie details</summary><p>{movie.genres.map(g=>g.name).join(', ')}</p><p>{movie.overview}</p></details>
        <div className="catalog-actions"><button disabled={busy} onClick={() => select(movie._id)}>Edit</button>
          <button className="catalog-danger" disabled={busy} onClick={() => remove(movie)}>Delete</button></div>
      </article>)}</div>
    </>}
  </section>;
}
