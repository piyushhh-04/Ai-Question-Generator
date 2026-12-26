import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

export default function CreatePaper() {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('manual');
  const [form, setForm] = useState({ title: '', subject: '', totalMarks: 100, duration: 60 });
  const [autoForm, setAutoForm] = useState({ mcq: 5, short: 3, long: 2 });
  const [selectedIds, setSelectedIds] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([api('/subjects'), api('/questions')])
      .then(([s, q]) => {
        setSubjects(s);
        setQuestions(q);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filteredQuestions = form.subject ? questions.filter(q => q.subject?._id === form.subject || q.subject === form.subject) : questions;

  const toggleQuestion = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (selectedIds.length === 0) throw new Error('Select at least one question');
      await api('/papers', {
        method: 'POST',
        body: JSON.stringify({ ...form, questions: selectedIds })
      });
      navigate('/papers');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAutoSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api('/papers/auto-generate', {
        method: 'POST',
        body: JSON.stringify({ ...form, questionTypes: autoForm })
      });
      navigate('/papers');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const totalSelected = selectedIds.reduce((sum, id) => {
    const q = questions.find(x => x._id === id);
    return sum + (q?.marks || 0);
  }, 0);

  if (loading) return <div className="text-ink-400">Loading...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-100">Create Question Paper</h1>
        <p className="text-ink-400 mt-1">Build a paper manually or auto-generate from your question bank</p>
      </div>

      <div className="flex gap-2">
        <button onClick={() => setMode('manual')} className={mode === 'manual' ? 'btn-primary' : 'btn-secondary'}>
          Manual Selection
        </button>
        <button onClick={() => setMode('auto')} className={mode === 'auto' ? 'btn-primary' : 'btn-secondary'}>
          Auto Generate
        </button>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-500/10 text-red-400 text-sm">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <div className="card space-y-4">
            <h2 className="font-semibold">Paper Details</h2>
            <div>
              <label className="block text-sm text-ink-400 mb-1">Title</label>
              <input value={form.title} onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))} className="input" placeholder="e.g. Mid-term Exam" required />
            </div>
            <div>
              <label className="block text-sm text-ink-400 mb-1">Subject</label>
              <select value={form.subject} onChange={(e) => setForm(f => ({ ...f, subject: e.target.value }))} className="input" required>
                <option value="">Select subject</option>
                {subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-ink-400 mb-1">Total Marks</label>
                <input type="number" value={form.totalMarks} onChange={(e) => setForm(f => ({ ...f, totalMarks: +e.target.value }))} className="input" />
              </div>
              <div>
                <label className="block text-sm text-ink-400 mb-1">Duration (min)</label>
                <input type="number" value={form.duration} onChange={(e) => setForm(f => ({ ...f, duration: +e.target.value }))} className="input" />
              </div>
            </div>
            {mode === 'auto' && (
              <div className="pt-4 border-t border-ink-700/50">
                <label className="block text-sm text-ink-400 mb-2">Question mix</label>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>MCQ</span>
                    <input type="number" min={0} value={autoForm.mcq} onChange={(e) => setAutoForm(f => ({ ...f, mcq: +e.target.value }))} className="input w-20 text-center" />
                  </div>
                  <div className="flex justify-between">
                    <span>Short</span>
                    <input type="number" min={0} value={autoForm.short} onChange={(e) => setAutoForm(f => ({ ...f, short: +e.target.value }))} className="input w-20 text-center" />
                  </div>
                  <div className="flex justify-between">
                    <span>Long</span>
                    <input type="number" min={0} value={autoForm.long} onChange={(e) => setAutoForm(f => ({ ...f, long: +e.target.value }))} className="input w-20 text-center" />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2">
          {mode === 'manual' ? (
            <>
              <div className="card mb-4">
                <p className="text-ink-400">Selected: {selectedIds.length} questions, {totalSelected} marks</p>
              </div>
              <form onSubmit={handleManualSubmit}>
                <div className="card">
                  <h2 className="font-semibold mb-4">Select Questions</h2>
                  {!form.subject ? (
                    <p className="text-ink-400">Select a subject first</p>
                  ) : (
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {filteredQuestions.map(q => (
                        <label key={q._id} className="flex items-start gap-3 p-3 rounded-lg hover:bg-ink-800/50 cursor-pointer">
                          <input type="checkbox" checked={selectedIds.includes(q._id)} onChange={() => toggleQuestion(q._id)} className="mt-1" />
                          <div>
                            <p className="text-slate-200 text-sm">{q.text}</p>
                            <span className="text-xs text-ink-500">{q.type} • {q.marks} marks</span>
                          </div>
                        </label>
                      ))}
                      {filteredQuestions.length === 0 && <p className="text-ink-400">No questions in this subject. Add some first.</p>}
                    </div>
                  )}
                </div>
                <button type="submit" disabled={submitting || selectedIds.length === 0} className="btn-primary mt-4">
                  {submitting ? 'Creating...' : 'Create Paper'}
                </button>
              </form>
            </>
          ) : (
            <form onSubmit={handleAutoSubmit}>
              <div className="card">
                <p className="text-ink-400 text-sm">Auto-generate will randomly pick questions from your bank based on the mix above. Ensure you have enough questions in the selected subject.</p>
              </div>
              <button type="submit" disabled={submitting} className="btn-primary mt-4">
                {submitting ? 'Generating...' : 'Auto Generate Paper'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
