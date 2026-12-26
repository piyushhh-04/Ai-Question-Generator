import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '../lib/api';

export default function Dashboard() {
  const [stats, setStats] = useState({ subjects: 0, questions: 0, papers: 0 });
  const [papers, setPapers] = useState([]);

  useEffect(() => {
    Promise.all([
      api('/subjects').then(s => setStats(prev => ({ ...prev, subjects: s.length }))).catch(() => {}),
      api('/questions').then(q => setStats(prev => ({ ...prev, questions: q.length }))).catch(() => {}),
      api('/papers').then(p => {
        setStats(prev => ({ ...prev, papers: p.length }));
        setPapers(p.slice(0, 5));
      }).catch(() => {})
    ]);
  }, []);

  const chartData = [
    { name: 'Subjects', count: stats.subjects, fill: '#0ea5e9' },
    { name: 'Questions', count: stats.questions, fill: '#38bdf8' },
    { name: 'Papers', count: stats.papers, fill: '#7dd3fc' }
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-100">Dashboard</h1>
        <p className="text-ink-400 mt-1">Overview of your question bank and papers</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <p className="text-ink-400 text-sm font-medium">Subjects</p>
          <p className="text-3xl font-bold text-brand-400 mt-1">{stats.subjects}</p>
          <Link to="/subjects" className="text-brand-400 text-sm mt-2 inline-block hover:underline">Manage subjects →</Link>
        </div>
        <div className="card">
          <p className="text-ink-400 text-sm font-medium">Questions</p>
          <p className="text-3xl font-bold text-brand-400 mt-1">{stats.questions}</p>
          <Link to="/questions" className="text-brand-400 text-sm mt-2 inline-block hover:underline">Manage questions →</Link>
        </div>
        <div className="card">
          <p className="text-ink-400 text-sm font-medium">Papers</p>
          <p className="text-3xl font-bold text-brand-400 mt-1">{stats.papers}</p>
          <Link to="/papers" className="text-brand-400 text-sm mt-2 inline-block hover:underline">View papers →</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Overview</h2>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h2 className="text-lg font-semibold mb-4">Recent Papers</h2>
          {papers.length === 0 ? (
            <p className="text-ink-400 text-sm">No papers yet. <Link to="/papers/create" className="text-brand-400 hover:underline">Create one</Link></p>
          ) : (
            <ul className="space-y-3">
              {papers.map(p => (
                <li key={p._id} className="flex justify-between items-center py-2 border-b border-ink-700/50 last:border-0">
                  <Link to={`/papers`} className="text-slate-200 hover:text-brand-400 transition-colors">{p.title}</Link>
                  <span className="text-ink-500 text-sm">{p.totalMarks} marks</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
