import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Switch, Router as WouterRouter, useLocation } from 'wouter';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import Home from './pages/Home';
import NotFound from '@/pages/not-found';
import CategoryPage from '@/pages/collections/CategoryPage';
import ProductDetailPage from '@/pages/collections/ProductDetailPage';
import SearchPage from '@/pages/Search';
import CustomOrders from '@/pages/CustomOrders';
import AdminLogin from '@/pages/admin/Login';
import AdminResetPassword from '@/pages/admin/ResetPassword';
import AdminDashboard from '@/pages/admin/Dashboard';
import AdminProducts from '@/pages/admin/Products';
import AddProduct from '@/pages/admin/AddProduct';
import EditProduct from '@/pages/admin/EditProduct';
import AdminCategories from '@/pages/admin/Categories';
import { getGeneralEnquiryMessage, getWhatsAppUrl } from '@/lib/whatsapp';
import { SpeedInsights } from "@vercel/speed-insights/react";
import { shouldShowFooter, shouldShowPublicChrome } from '@/lib/routes';
import { AuthProvider } from '@/hooks/useAuth';
import { ScrollToTop } from '@/components/ScrollToTop';

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/collections/:slug" component={CategoryPage} />
      <Route path="/products/:code" component={ProductDetailPage} />
      <Route path="/search" component={SearchPage} />
      <Route path="/custom-orders" component={CustomOrders} />
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin/reset-password" component={AdminResetPassword} />
      <Route path="/admin/products/new" component={AddProduct} />
      <Route path="/admin/products/:id/edit" component={EditProduct} />
      <Route path="/admin/products" component={AdminProducts} />
      <Route path="/admin/categories" component={AdminCategories} />
      <Route path="/admin" component={AdminDashboard} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const [location] = useLocation();
  const showChrome = shouldShowPublicChrome(location);
  const showFooter = shouldShowFooter(location);

  return (
    <>
      {showChrome && <Navbar />}
      <Router />
      {showChrome && showFooter && <Footer />}
      {showChrome && (
        <a 
          href={getWhatsAppUrl(getGeneralEnquiryMessage())}
          target="_blank" 
          rel="noopener noreferrer"
          className="fixed bottom-[max(1.5rem,env(safe-area-inset-bottom))] right-[max(1.5rem,env(safe-area-inset-right))] z-[100] bg-[#25D366] text-white p-4 rounded-full shadow-lg hover:scale-110 transition-transform duration-300 flex items-center justify-center animate-[pulse_2s_ease-in-out_infinite]"
          aria-label="Contact us on WhatsApp"
        >
          <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
          </svg>
        </a>
      )}
      <SpeedInsights />
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <WouterRouter>
          <ScrollToTop />
          <AppContent />
        </WouterRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
