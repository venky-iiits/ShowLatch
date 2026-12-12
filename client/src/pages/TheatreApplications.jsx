import { useAppContext } from '../context/AppContext';
import { useEffect, useState } from 'react';
import { Building2, MapPin, Plus, RefreshCw } from 'lucide-react';
import './owner.css';
import TheatreStats from './admin/TheatreStats';
import './admin/catalog.css';
import OwnerSchedule from './OwnerSchedule';
import api from '../lib/apiClient';

const labels = { name: 'Theatre name', city: 'City', address: 'Street address' };

export default function TheatreApplications({ admin = false }) {
  const { isAdmin, adminChecked } = useAppContext();
  const path = admin ? '/api/admin/theatres' : '/api/user/theatres';
  const [theatres, setTheatres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [registering, setRegistering] = useState(false);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api.get(path, { signal: controller.signal }).then(({ data }) => setTheatres(data.theatres))
      .catch(() => { if (!controller.signal.aborted) setError('Could not load theatre applications.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [path, reload]);
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true); setError('');
    try {
      const { data } = await api.post(path, Object.fromEntries(new FormData(form)));
      setTheatres(current => [data.theatre, ...current]); form.reset(); setSelectedId(data.theatre._id); setRegistering(false);
    } catch (e) { setError(e.response?.data?.message || 'Unable to submit application.'); }
    finally { setBusy(false); }
  }
  async function review(id, status) {
    setBusy(true); setError('');
    try {
      const { data } = await api.patch(path + '/' + id, { status });
      setTheatres(current => current.map(item => item._id === id ? { ...item, status: data.theatre.status } : item));
    } catch (e) { setError(e.response?.data?.message || 'Unable to save decision.'); }
    finally { setBusy(false); }
  }
  if (!admin) {
    const selected = theatres.find(t => t._id === selectedId) || theatres[0];
    const showForm = registering || (!loading && !error && !selected);
    return <section className="owner-page">
      <header className="owner-heading"><h1>Theatre workspace</h1>
        {selected && <button className="owner-secondary" onClick={() => setRegistering(!registering)}>
          {registering ? 'Back to theatres' : <><Plus size={16}/> Register theatre</>}
        </button>}
      </header>
      {error && <p role="alert">{error}</p>}
      <div className="owner-columns">
        <aside className="owner-panel owner-picker"><div className="owner-line"><h2>Your theatres</h2>
          <button aria-label="Refresh theatre status" disabled={loading || busy} onClick={() => {setError('');setLoading(true);setReload(n => n+1);}}><RefreshCw size={16}/></button></div>
          {loading && <p role="status">Loading theatres…</p>}
          {!loading && !theatres.length && !error && <p>Your applications will appear here.</p>}
          {theatres.map(t => <button key={t._id} className="owner-choice" aria-pressed={!showForm && selected?._id === t._id}
            onClick={() => {setRegistering(false);setSelectedId(t._id);setError('');}}>
            <Building2 size={19}/><span><strong>{t.name}</strong><small>{t.city}</small></span>
          </button>)}
        </aside>
        {showForm ? <section className="owner-panel"><h2>Register a theatre</h2><p>Submit the theatre details for admin approval.</p>
          <form onSubmit={submit} className="owner-form">{Object.entries(labels).map(([key,label]) => <label key={key}>{label}
            <input required name={key} maxLength={{name:120,city:100,address:300}[key]} /></label>)}
            <button className="owner-submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit for approval'}</button>
          </form></section> : selected && <section className="owner-panel">
          <div className="owner-line"><h2>{selected.name}</h2><span className="owner-status" data-status={selected.status}>{selected.status}</span></div>
          <p className="owner-address"><MapPin size={15}/>{selected.address}, {selected.city}</p>
          {selected.status === 'approved' ? <OwnerSchedule key={selected._id} theatre={selected} canAddScreen={adminChecked && !isAdmin}/> :
            <p className="owner-note">{selected.status === 'pending' ? 'Your application is awaiting admin review. Screen and show management opens after approval.' : 'The admin rejected this theatre application.'}</p>}
        </section>}
      </div>
    </section>;
  }
  return <section className="catalog-admin">
    <h1 className="text-3xl font-semibold">Theatres</h1>
    <TheatreStats revision={reload}/>
    <h2 className="mt-6 text-xl">Review applications</h2>
    {error && <p role="alert">{error}</p>}
    <button className="underline my-2" disabled={busy || loading} onClick={() => {setError(''); setLoading(true); setReload(n => n+1);}}>Refresh</button>
    {loading ? <p>Loading applications…</p> : !error && !theatres.length && <p>No applications yet.</p>}
    {theatres.map(t => <article className="catalog-panel" key={t._id}>
      <h3 className="font-semibold">{t.name}</h3><p>{t.address}, {t.city}</p>
      {admin && <p>Applicant: {t.owner?.name || 'Registered user'}</p>}
      <p>Status: <span className="capitalize">{t.status}</span></p>
      {admin && t.status === 'pending' && <div className="flex gap-4 mt-2">
        <button disabled={busy} onClick={() => review(t._id,'approved')} className="bg-primary rounded px-3 py-1">Approve</button>
        <button disabled={busy} onClick={() => review(t._id,'rejected')} className="border rounded px-3 py-1">Reject</button>
      </div>}
    </article>)}
  </section>;
}
