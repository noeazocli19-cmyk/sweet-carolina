import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Outlet } from 'react-router';
import { SettingsProvider } from '@/hooks/useSettings';
import { ToastProvider } from '@/hooks/useToast';
import { CartProvider } from '@/hooks/useCart';
import { AuthProvider } from '@/hooks/useAuth';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { FloatingWhatsApp } from '@/components/layout/FloatingWhatsApp';
import { ScrollToTop } from '@/components/layout/ScrollToTop';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { PageLoader } from '@/components/ui/Misc';
import { HomePage } from '@/pages/HomePage';
import { ShopPage } from '@/pages/ShopPage';
import { ProductPage } from '@/pages/ProductPage';
import { CartPage } from '@/pages/CartPage';
import { CheckoutPage } from '@/pages/CheckoutPage';
import { OrderConfirmationPage, TrackOrderPage } from '@/pages/OrderPages';
import { MarkdownPage } from '@/pages/MarkdownPage';
import { ContactPage } from '@/pages/ContactPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { LoginPage, AccountPage } from '@/pages/AccountPages';

const AdminApp = lazy(() => import('@/admin/AdminApp'));

function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:bg-rose-powder focus:px-4 focus:py-2 focus:text-noir">
        Aller au contenu
      </a>
      <Header />
      <main id="contenu" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <FloatingWhatsApp />
      <CartDrawer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <SettingsProvider>
        <ToastProvider>
          <CartProvider>
            <AuthProvider>
              <ScrollToTop />
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/admin/*" element={<AdminApp />} />
                  <Route element={<PublicLayout />}>
                    <Route index element={<HomePage />} />
                    <Route path="boutique" element={<ShopPage />} />
                    <Route path="produit/:slug" element={<ProductPage />} />
                    <Route path="panier" element={<CartPage />} />
                    <Route path="commande" element={<CheckoutPage />} />
                    <Route path="commande/:reference/confirmation" element={<OrderConfirmationPage />} />
                    <Route path="suivi-commande" element={<TrackOrderPage />} />
                    <Route path="connexion" element={<LoginPage />} />
                    <Route path="compte" element={<AccountPage />} />
                    <Route path="contact" element={<ContactPage />} />
                    <Route path=":slug" element={<MarkdownPage />} />
                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Routes>
              </Suspense>
            </AuthProvider>
          </CartProvider>
        </ToastProvider>
      </SettingsProvider>
    </BrowserRouter>
  );
}
