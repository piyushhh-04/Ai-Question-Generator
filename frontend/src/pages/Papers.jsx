import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

export default function Papers() {
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api('/papers')
      .then(setPapers)
      .catch(() => setPapers([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-ink-400">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-100">Question Papers</h1>
          <p className="text-ink-400 mt-1">View and manage generated papers</p>
        </div>
        <Link to="/papers/create" className="btn-primary">+ Create Paper</Link>
      </div>

      <div className="grid gap-4">
        {papers.map(p => (
          <div key={p._id} className="card">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-slate-200">{p.title}</h3>
                <p className="text-ink-400 text-sm mt-1">{p.subject?.name} • {p.totalMarks} marks • {p.duration || 60} min</p>
              </div>
              <button onClick={() => setSelected(selected === p._id ? null : p._id)} className="btn-secondary text-sm">
                {selected === p._id ? 'Hide' : 'View Questions'}
              </button>
            </div>
            {selected === p._id && p.questions?.length > 0 && (
              <div className="mt-4 pt-4 border-t border-ink-700/50 space-y-3">
                {p.questions.map((q, i) => (
                  <div key={q._id || i} className="text-sm text-ink-300 pl-4 border-l-2 border-brand-500/30">
                    <span className="text-ink-500 font-mono mr-2">{i + 1}.</span>
                    {typeof q === 'object' ? q.text : q}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
        {papers.length === 0 && (
          <p className="text-ink-400 text-center py-12">
            No papers yet. <Link to="/papers/create" className="text-brand-400 hover:underline">Create your first paper</Link>
          </p>
        )}
      </div>
    </div>
  );
}
