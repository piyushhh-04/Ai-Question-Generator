import { useState, useEffect } from 'react';
import { api } from '../lib/api';

export default function Questions() {
  const [questions, setQuestions] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showAI, setShowAI] = useState(false);
  const [filter, setFilter] = useState({ subject: '', type: '' });
  const [form, setForm] = useState({ text: '', type: 'mcq', marks: 2, subject: '', options: ['', '', '', ''], correctAnswer: '' });
  const [aiForm, setAiForm] = useState({ subject: '', subjectId: '', topic: '', type: 'mcq', count: 3, marks: 2 });
  const [error, setError] = useState('');

  const fetchData = async () => {
    try {
      const [qRes, sRes] = await Promise.all([api('/questions'), api('/subjects')]);
      setQuestions(qRes);
      setSubjects(sRes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (aiForm.subjectId) {
      const s = subjects.find(x => x._id === aiForm.subjectId);
      if (s) setAiForm(f => ({ ...f, subject: s.name }));
    }
  }, [aiForm.subjectId, subjects]);

  const filtered = questions.filter(q => {
    if (filter.subject && q.subject?._id !== filter.subject) return false;
    if (filter.type && q.type !== filter.type) return false;
    return true;
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = { ...form, options: form.options.filter(Boolean), subject: form.subject || undefined };
      if (!payload.subject) throw new Error('Select a subject');
      await api('/questions', { method: 'POST', body: JSON.stringify(payload) });
      setForm({ text: '', type: 'mcq', marks: 2, subject: '', options: ['', '', '', ''], correctAnswer: '' });
      setShowForm(false);
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAIGenerate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (!aiForm.subjectId) throw new Error('Select a subject');
      await api('/questions/generate', { method: 'POST', body: JSON.stringify(aiForm) });
      setShowAI(false);
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div className="text-ink-400">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-100">Questions</h1>
          <p className="text-ink-400 mt-1">Manage your question bank</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowAI(!showAI)} className="btn-secondary">✨ AI Generate</button>
          <button onClick={() => setShowForm(!showForm)} className="btn-primary">+ Add Question</button>
        </div>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-500/10 text-red-400 text-sm">{error}</div>}

      <div className="flex gap-4 flex-wrap">
        <select value={filter.subject} onChange={(e) => setFilter(f => ({ ...f, subject: e.target.value }))} className="input w-48">
          <option value="">All subjects</option>
          {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
        </select>
        <select value={filter.type} onChange={(e) => setFilter(f => ({ ...f, type: e.target.value }))} className="input w-40">
          <option value="">All types</option>
          <option value="mcq">MCQ</option>
          <option value="short">Short</option>
          <option value="long">Long</option>
          <option value="true-false">True/False</option>
        </select>
      </div>

      {showAI && (
        <form onSubmit={handleAIGenerate} className="card space-y-4">
          <h2 className="font-semibold">AI Question Generation</h2>
          <p className="text-ink-400 text-sm">Uses Groq through GROQ_API_KEY in backend .env</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm text-ink-400 mb-1">Subject</label>
              <select value={aiForm.subjectId} onChange={(e) => setAiForm(f => ({ ...f, subjectId: e.target.value }))} className="input" required>
                <option value="">Select subject</option>
                {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-ink-400 mb-1">Topic (optional)</label>
              <input value={aiForm.topic} onChange={(e) => setAiForm(f => ({ ...f, topic: e.target.value }))} className="input" placeholder="e.g. Algebra" />
            </div>
            <div>
              <label className="block text-sm text-ink-400 mb-1">Type</label>
              <select value={aiForm.type} onChange={(e) => setAiForm(f => ({ ...f, type: e.target.value }))} className="input">
                <option value="mcq">MCQ</option>
                <option value="short">Short</option>
                <option value="long">Long</option>
                <option value="true-false">True/False</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-ink-400 mb-1">Count</label>
              <input type="number" min={1} max={10} value={aiForm.count} onChange={(e) => setAiForm(f => ({ ...f, count: +e.target.value }))} className="input" />
            </div>
            <div>
              <label className="block text-sm text-ink-400 mb-1">Marks each</label>
              <input type="number" min={1} max={10} value={aiForm.marks} onChange={(e) => setAiForm(f => ({ ...f, marks: +e.target.value }))} className="input" />
            </div>
          </div>
          <button type="submit" className="btn-primary">Generate Questions</button>
        </form>
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="card space-y-4">
          <h2 className="font-semibold">New Question</h2>
          <div>
            <label className="block text-sm text-ink-400 mb-1">Question text</label>
            <textarea value={form.text} onChange={(e) => setForm(f => ({ ...f, text: e.target.value }))} className="input" rows={3} required />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm text-ink-400 mb-1">Subject</label>
              <select value={form.subject} onChange={(e) => setForm(f => ({ ...f, subject: e.target.value }))} className="input" required>
                <option value="">Select</option>
                {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-ink-400 mb-1">Type</label>
              <select value={form.type} onChange={(e) => setForm(f => ({ ...f, type: e.target.value }))} className="input">
                <option value="mcq">MCQ</option>
                <option value="short">Short</option>
                <option value="long">Long</option>
                <option value="true-false">True/False</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-ink-400 mb-1">Marks</label>
              <input type="number" min={1} value={form.marks} onChange={(e) => setForm(f => ({ ...f, marks: +e.target.value }))} className="input" />
            </div>
          </div>
          {form.type === 'mcq' && (
            <div>
              <label className="block text-sm text-ink-400 mb-1">Options</label>
              <div className="space-y-2">
                {form.options.map((opt, i) => (
                  <input key={i} value={opt} onChange={(e) => setForm(f => ({ ...f, options: f.options.map((o, j) => j === i ? e.target.value : o) }))} className="input" placeholder={`Option ${i + 1}`} />
                ))}
              </div>
              <div className="mt-2">
                <label className="block text-sm text-ink-400 mb-1">Correct answer</label>
                <input value={form.correctAnswer} onChange={(e) => setForm(f => ({ ...f, correctAnswer: e.target.value }))} className="input" placeholder="Exact option text" />
              </div>
            </div>
          )}
          <button type="submit" className="btn-primary">Add Question</button>
        </form>
      )}

      <div className="space-y-4">
        {filtered.map(q => (
          <div key={q._id} className="card">
            <div className="flex justify-between items-start gap-4">
              <div>
                <p className="text-slate-200">{q.text}</p>
                <div className="flex gap-2 mt-2">
                  <span className="text-xs px-2 py-0.5 rounded bg-ink-700 text-ink-300">{q.type}</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-brand-500/20 text-brand-400">{q.marks} marks</span>
                  {q.subject?.name && <span className="text-xs text-ink-500">{q.subject.name}</span>}
                </div>
                {q.options?.length > 0 && (
                  <ul className="mt-2 text-ink-400 text-sm space-y-1">
                    {q.options.map((o, i) => <li key={i}>• {o}</li>)}
                  </ul>
                )}
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <p className="text-ink-400 text-center py-12">No questions match. Add some or adjust filters.</p>}
      </div>
    </div>
  );
}
