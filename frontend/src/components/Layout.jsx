import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const displayName = user?.name || '';

  const navClass = ({ isActive }) =>
    `px-4 py-2 rounded-lg font-medium transition-colors ${isActive ? 'bg-brand-500/20 text-brand-400' : 'text-ink-400 hover:text-slate-200 hover:bg-ink-800'}`;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-ink-700/50 bg-ink-900/50 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <NavLink to="/" className="text-xl font-bold text-brand-400 tracking-tight">
              AI Question Generator
            </NavLink>
            <nav className="flex items-center gap-2 flex-wrap">
              <NavLink to="/" end className={navClass}>Dashboard</NavLink>
              <NavLink to="/subjects" className={navClass}>Subjects</NavLink>
              <NavLink to="/questions" className={navClass}>Questions</NavLink>
              <NavLink to="/papers" className={navClass}>Papers</NavLink>
              <NavLink to="/papers/create" className="btn-primary text-sm">Create Paper</NavLink>
              <div className="flex items-center gap-3 border-l border-ink-600 pl-4 ml-2">
                <span className="text-sm text-ink-400">{displayName}</span>
                <button onClick={handleLogout} className="text-sm text-ink-400 hover:text-red-400 transition-colors">
                  Logout
                </button>
              </div>
            </nav>
          </div>
        </div>
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  );
}
