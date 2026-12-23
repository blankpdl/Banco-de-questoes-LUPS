import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { FolderTree, ListChecks, LogIn, LogOut, Menu, Moon, Settings, Sun, Upload, X } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/utils/cn'

const NAV = [
  { to: '/questoes', label: 'Questões', icon: ListChecks, admin: false },
  { to: '/categorias', label: 'Categorias', icon: FolderTree, admin: false },
  { to: '/upload', label: 'Upload', icon: Upload, admin: true },
  { to: '/configuracoes', label: 'Configurações', icon: Settings, admin: true },
]

function useTheme() {
  const [light, setLight] = useState(() => document.documentElement.classList.contains('light'))
  const toggle = () => {
    const next = !light
    document.documentElement.classList.toggle('light', next)
    try {
      localStorage.setItem('qb-theme', next ? 'light' : 'dark') // apenas preferência visual
    } catch {
      /* ignorar */
    }
    setLight(next)
  }
  return { light, toggle }
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, isAdmin, signOut } = useAuth()
  const { light, toggle } = useTheme()

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-7 w-7" />
        <span className="text-lg font-semibold tracking-tight">QuestionBank</span>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {NAV.filter((n) => !n.admin || isAdmin).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive ? 'bg-accent/15 text-accent' : 'text-mute hover:bg-elevated hover:text-ink',
              )
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 border-t border-line p-3">
        <button onClick={toggle} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-mute hover:bg-elevated hover:text-ink">
          {light ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          {light ? 'Tema escuro' : 'Tema claro'}
        </button>
        {user ? (
          <button
            onClick={() => void signOut()}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-mute hover:bg-elevated hover:text-ink"
            title={user.email ?? undefined}
          >
            <LogOut className="h-4 w-4" /> Sair
          </button>
        ) : (
          <NavLink to="/login" onClick={onNavigate} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-mute hover:bg-elevated hover:text-ink">
            <LogIn className="h-4 w-4" /> Entrar (admin)
          </NavLink>
        )}
      </div>
    </div>
  )
}

export function AppLayout() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => {
    setOpen(false)
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="flex min-h-full">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-line bg-surface lg:block">
        <SidebarContent />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 animate-slide-in border-r border-line bg-surface">
            <button className="absolute right-3 top-4 text-mute" onClick={() => setOpen(false)} aria-label="Fechar menu">
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-surface/90 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} aria-label="Abrir menu" className="text-mute hover:text-ink">
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-semibold">Banco de Questões</span>
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
