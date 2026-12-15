import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BookMarked, Code2, History, Home, LogOut, MoreHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';
import { BRAND, LogoMark } from '../../components/ui';
import { useAuth } from '../../store';
import { cn } from '../../lib/utils';

const NAV = [
  { to: '/app', label: 'Workspace', icon: Code2, end: true },
  { to: '/app/library', label: 'Library', icon: BookMarked },
  { to: '/app/activity', label: 'Activity', icon: History },
];

export default function AppShell() {
  return (
    <div className="flex h-full overflow-hidden bg-app-bg text-app-text">
      <aside className="flex w-14 shrink-0 flex-col border-r border-app-line bg-app-panel lg:w-[212px]">
        <Link to="/" className="flex h-12 items-center gap-2.5 border-b border-app-line px-4" title="Home page">
          <LogoMark dark className="h-[22px] w-[22px]" />
          <span className="hidden truncate text-[13px] font-semibold tracking-tightish lg:block">{BRAND}</span>
        </Link>

        <nav className="flex-1 space-y-0.5 p-2">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={label}
              className={({ isActive }) =>
                cn(
                  'flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors',
                  isActive ? 'bg-app-hover text-app-text' : 'text-app-muted hover:bg-app-raised hover:text-app-text',
                )
              }
            >
              <Icon size={15} strokeWidth={1.75} className="shrink-0" />
              <span className="hidden lg:block">{label}</span>
            </NavLink>
          ))}
        </nav>

        <AccountMenu />
      </aside>

      <main className="flex min-w-0 flex-1 flex-col overflow-y-auto lg:overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}

function AccountMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  if (!user) return null;
  const initials = user.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div ref={ref} className="relative border-t border-app-line p-2">
      {open && (
        <div className="absolute bottom-full left-2 z-50 mb-1 w-52 overflow-hidden rounded-lg border border-app-line bg-app-raised py-1 shadow-xl shadow-black/40">
          <div className="border-b border-app-line px-3 py-2">
            <div className="truncate text-[13px] text-app-text">{user.name}</div>
            <div className="truncate text-xs text-app-muted">{user.email}</div>
          </div>
          <MenuItem icon={<Home size={14} />} onClick={() => navigate('/')}>Home page</MenuItem>
          <MenuItem
            icon={<LogOut size={14} />}
            onClick={() => { logout(); toast.success('Signed out'); navigate('/'); }}
          >
            Sign out
          </MenuItem>
        </div>
      )}
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2.5 rounded-md p-1.5 text-left transition-colors hover:bg-app-raised"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2B2A27] text-[10px] font-semibold text-app-text">
          {initials}
        </span>
        <span className="hidden min-w-0 flex-1 lg:block">
          <span className="block truncate text-[13px]">{user.name}</span>
        </span>
        <MoreHorizontal size={14} className="hidden text-app-faint lg:block" />
      </button>
    </div>
  );
}

function MenuItem({ icon, children, onClick }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-2.5 px-3 py-1.5 text-[13px] text-app-muted hover:bg-app-hover hover:text-app-text">
      {icon} {children}
    </button>
  );
}
