import { Link, Outlet, useLocation } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { RoleSwitcher } from '@/features/auth/RoleSwitcher';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard' },
  { to: '/cases', label: 'Cases' },
];

export function AppShell() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to main content
      </a>
      <header className="border-b bg-card">
        <div className="container flex flex-wrap items-center justify-between gap-y-2 py-3">
          <div className="flex items-center gap-4 sm:gap-6">
            <Link to="/" className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <span>Conforme</span>
            </Link>
            <nav className="flex items-center gap-1" aria-label="Primary">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                      active
                        ? 'bg-secondary text-secondary-foreground'
                        : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          <RoleSwitcher />
        </div>
      </header>
      <main id="main-content" className="container py-8">
        <Outlet />
      </main>
    </div>
  );
}
