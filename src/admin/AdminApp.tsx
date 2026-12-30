import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router';
import { LayoutDashboard, Package, ShoppingCart, Users, Star, Tags, Image as ImageIcon, Settings, Shield, LogOut, Menu, X, ExternalLink, ChevronRight } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import { cn } from '@/lib/format';
import { Logo } from '@/components/layout/Header';
import { Spinner } from '@/components/ui/Misc';
import type { UserDTO } from '@shared/types';
import { LoginPage } from './pages/Login';
import { DashboardPage } from './pages/Dashboard';
import { ProductsPage, ProductFormPage } from './pages/Products';
import { OrdersPage, OrderDetailPage } from './pages/Orders';
import { CustomersPage } from './pages/Customers';
import { ReviewsPage } from './pages/Reviews';
import { CategoriesPage } from './pages/Categories';
import { ContentPage } from './pages/Content';
import { SettingsPage } from './pages/Settings';
import { NotFoundPage } from '@/pages/NotFoundPage';

interface AdminAuth {
  user: UserDTO | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}
const Ctx = createContext<AdminAuth | null>(null);
export const useAdminAuth = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAdminAuth hors contexte');
  return c;
};

export default function AdminApp() {
  const [user, setUser] = useState<UserDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  useEffect(() => {
    api
      .get<{ user: UserDTO }>('/api/admin/me')
      .then((r) => setUser(r.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);
  const login = useCallback(async (email: string, password: string) => {
    const r = await api.post<{ user: UserDTO }>('/api/admin/auth/login', { email, password });
    setUser(r.user);
  }, []);
  const logout = useCallback(async () => {
    await api.post('/api/admin/auth/logout').catch(() => undefined);
    setUser(null);
    toast.info('Déconnexion', 'À bientôt.');
  }, [toast]);
  const value = useMemo<AdminAuth>(() => ({ user, loading, login, logout }), [user, loading, login, logout]);

  return (
    <Ctx.Provider value={value}>
      <Routes>
        <Route path="connexion" element={<LoginPage />} />
        <Route element={<RequireAdmin />}>
          <Route index element={<Navigate to="tableau-de-bord" replace />} />
          <Route path="tableau-de-bord" element={<DashboardPage />} />
          <Route path="produits" element={<ProductsPage />} />
          <Route path="produits/nouveau" element={<ProductFormPage />} />
          <Route path="produits/:id" element={<ProductFormPage />} />
          <Route path="commandes" element={<OrdersPage />} />
          <Route path="commandes/:id" element={<OrderDetailPage />} />
          <Route path="clients" element={<CustomersPage />} />
          <Route path="avis" element={<ReviewsPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="contenu" element={<ContentPage />} />
          <Route path="parametres" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Ctx.Provider>
  );
}

function RequireAdmin() {
  const { user, loading } = useAdminAuth();
  const location = useLocation();
  if (loading) return <div className="flex min-h-screen items-center justify-center"><Spinner /></div>;
  if (!user) return <Navigate to="/admin/connexion" replace state={{ from: location.pathname }} />;
  return <AdminLayout user={user} />;
}

const NAV = [
  { to: '/admin/tableau-de-bord', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/admin/produits', label: 'Produits', icon: Package },
  { to: '/admin/commandes', label: 'Commandes', icon: ShoppingCart },
  { to: '/admin/clients', label: 'Clients', icon: Users },
  { to: '/admin/avis', label: 'Avis', icon: Star },
  { to: '/admin/categories', label: 'Catégories', icon: Tags },
  { to: '/admin/contenu', label: 'Contenus & pages', icon: ImageIcon },
  { to: '/admin/parametres', label: 'Paramètres', icon: Settings },
];

function AdminLayout({ user }: { user: UserDTO }) {
  const { logout } = useAdminAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);
  return (
    <div className="min-h-screen bg-noir">
      {/* Barre mobile */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/[0.06] bg-noir/90 px-4 py-3 backdrop-blur lg:hidden">
        <Logo className="scale-[0.75] origin-left" imgClassName="h-12 w-12" />
        <span className="text-[11px] uppercase tracking-luxe text-cream/50">Administration</span>
        <button onClick={() => setMenuOpen(true)} className="flex h-10 w-10 items-center justify-center text-cream" aria-label="Ouvrir le menu"><Menu className="h-5 w-5" /></button>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-50 bg-noir/95 backdrop-blur lg:hidden" role="dialog" aria-modal="true">
          <div className="flex items-center justify-between p-4">
            <Logo className="scale-[0.75] origin-left" imgClassName="h-12 w-12" />
            <button onClick={() => setMenuOpen(false)} className="flex h-10 w-10 items-center justify-center text-cream" aria-label="Fermer le menu"><X className="h-5 w-5" /></button>
          </div>
          <nav className="px-6 pt-4">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cn('flex items-center justify-between border-b border-white/[0.06] py-4 text-lg', isActive ? 'text-rose-powder' : 'text-cream/75')}>
                <span className="flex items-center gap-3"><n.icon className="h-5 w-5" />{n.label}</span>
                <ChevronRight className="h-4 w-4 opacity-40" />
              </NavLink>
            ))}
          </nav>
        </div>
      )}

      <div className="flex">
        {/* Barre latérale desktop */}
        <aside className="sticky top-0 hidden h-screen w-64 flex-col border-r border-white/[0.06] bg-noir-2 lg:flex">
          <div className="px-6 pt-6">
            <Logo className="justify-start" imgClassName="h-16 w-16" />
            <p className="mt-1 text-[10px] uppercase tracking-luxe text-cream/40">Administration</p>
          </div>
          <nav className="mt-6 flex-1 space-y-1 px-3" aria-label="Administration">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cn('flex items-center gap-3 rounded-md px-4 py-2.5 text-sm transition-colors', isActive ? 'bg-rose-powder/10 text-rose-powder' : 'text-cream/65 hover:bg-white/5 hover:text-cream')}>
                <n.icon className="h-4 w-4" strokeWidth={1.7} />{n.label}
              </NavLink>
            ))}
          </nav>
          <div className="border-t border-white/[0.06] p-4">
            <div className="flex items-center gap-3 px-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-powder/15 text-sm font-semibold text-rose-powder">{(user.name || user.email)[0]?.toUpperCase()}</span>
              <div className="min-w-0">
                <p className="truncate text-sm text-cream">{user.name || 'Administrateur'}</p>
                <p className="truncate text-[11px] text-cream/45">{user.email}</p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => navigate('/admin/parametres#securite')} className="flex items-center justify-center gap-1.5 rounded-md border border-white/10 px-2 py-2 text-xs text-cream/70 hover:text-cream"><Shield className="h-3.5 w-3.5" /> Mot de passe</button>
              <button onClick={() => void logout()} className="flex items-center justify-center gap-1.5 rounded-md border border-white/10 px-2 py-2 text-xs text-cream/70 hover:text-rose-powder"><LogOut className="h-3.5 w-3.5" /> Quitter</button>
            </div>
            <a href="/" target="_blank" rel="noopener noreferrer" className="mt-2 flex items-center justify-center gap-1.5 rounded-md bg-white/[0.03] px-2 py-2 text-xs text-cream/60 hover:text-rose-powder"><ExternalLink className="h-3.5 w-3.5" /> Voir la boutique</a>
          </div>
        </aside>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{<Outlet />}</main>
      </div>
    </div>
  );
}

