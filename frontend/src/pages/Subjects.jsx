import { useState, useEffect } from 'react';
import { api } from '../lib/api';

export default function Subjects() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', description: '' });
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [topicName, setTopicName] = useState('');
  const [topics, setTopics] = useState({});

  const fetchSubjects = async () => {
    try {
      const data = await api('/subjects');
      setSubjects(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchTopics = async (id) => {
    if (topics[id]) return;
    try {
      const data = await api(`/subjects/${id}/topics`);
      setTopics(prev => ({ ...prev, [id]: data }));
    } catch {}
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api('/subjects', { method: 'POST', body: JSON.stringify(form) });
      setForm({ name: '', code: '', description: '' });
      setShowForm(false);
      fetchSubjects();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddTopic = async (subjectId) => {
    if (!topicName.trim()) return;
    try {
      await api(`/subjects/${subjectId}/topics`, { method: 'POST', body: JSON.stringify({ name: topicName.trim() }) });
      setTopicName('');
      setTopics(prev => ({ ...prev, [subjectId]: undefined }));
      fetchTopics(subjectId);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div className="text-ink-400">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-100">Subjects</h1>
          <p className="text-ink-400 mt-1">Manage subjects and topics</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary">
          {showForm ? 'Cancel' : '+ Add Subject'}
        </button>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-500/10 text-red-400 text-sm">{error}</div>}

      {showForm && (
        <form onSubmit={handleCreate} className="card space-y-4">
          <h2 className="font-semibold">New Subject</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-ink-400 mb-1">Name</label>
              <input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} className="input" placeholder="e.g. Mathematics" required />
            </div>
            <div>
              <label className="block text-sm text-ink-400 mb-1">Code</label>
              <input value={form.code} onChange={(e) => setForm(f => ({ ...f, code: e.target.value }))} className="input" placeholder="e.g. MATH101" />
            </div>
          </div>
          <div>
            <label className="block text-sm text-ink-400 mb-1">Description</label>
            <textarea value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} className="input" rows={2} placeholder="Optional" />
          </div>
          <button type="submit" className="btn-primary">Create Subject</button>
        </form>
      )}

      <div className="grid gap-4">
        {subjects.map(s => (
          <div key={s._id} className="card">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-slate-200">{s.name}</h3>
                {s.code && <span className="text-ink-500 text-sm font-mono">{s.code}</span>}
                {s.description && <p className="text-ink-400 text-sm mt-1">{s.description}</p>}
              </div>
              <button onClick={() => { setExpanded(expanded === s._id ? null : s._id); fetchTopics(s._id); }} className="btn-secondary text-sm">
                {expanded === s._id ? 'Hide Topics' : 'View Topics'}
              </button>
            </div>
            {expanded === s._id && (
              <div className="mt-4 pt-4 border-t border-ink-700/50">
                <div className="flex gap-2 mb-3">
                  <input value={topicName} onChange={(e) => setTopicName(e.target.value)} className="input flex-1" placeholder="Add topic..." onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTopic(s._id))} />
                  <button onClick={() => handleAddTopic(s._id)} className="btn-primary">Add</button>
                </div>
                <ul className="space-y-1">
                  {(topics[s._id] || []).map(t => (
                    <li key={t._id} className="text-ink-300 text-sm">• {t.name}</li>
                  ))}
                  {topics[s._id]?.length === 0 && <li className="text-ink-500 text-sm">No topics yet</li>}
                </ul>
              </div>
            )}
          </div>
        ))}
        {subjects.length === 0 && <p className="text-ink-400 text-center py-12">No subjects yet. Add one to get started.</p>}
      </div>
    </div>
  );
}
