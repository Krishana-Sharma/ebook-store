import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

import { AuthProvider } from './features/auth/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import { RootLayout, CatalogLayout, ProtectedLayout } from './layouts';

import { HomePage } from './pages/HomePage';
import { CatalogPage, CategoryPage, AuthorPage } from './pages/CatalogPage';
import { BookDetailPage } from './pages/BookDetailPage';
import { SearchPage } from './pages/SearchPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { OrdersPage, OrderDetailPage } from './pages/OrdersPage';
import { LibraryPage, LibraryBookPage } from './pages/LibraryPage';
import { WishlistPage } from './pages/WishlistPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { ProfilePage, AddressesPage, WalletPage } from './pages/ProfilePages';
import { AdminDashboard, AdminUsersPage, AdminOrdersPage } from './pages/AdminPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30000,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              {/* Public auth pages */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Main app layout */}
              <Route element={<RootLayout />}>
                {/* Catalog layout with sidebar */}
                <Route element={<CatalogLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/catalog" element={<CatalogPage />} />
                  <Route path="/catalog/category/:categoryId" element={<CategoryPage />} />
                  <Route path="/catalog/author/:authorId" element={<AuthorPage />} />
                  <Route path="/book/:bookId" element={<BookDetailPage />} />
                  <Route path="/search" element={<SearchPage />} />
                </Route>

                {/* Protected routes */}
                <Route element={<ProtectedLayout />}>
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} />
                  <Route path="/order/:orderId/confirmation" element={<OrderConfirmationPage />} />
                  <Route path="/orders" element={<OrdersPage />} />
                  <Route path="/orders/:orderId" element={<OrderDetailPage />} />
                  <Route path="/library" element={<LibraryPage />} />
                  <Route path="/library/:bookId" element={<LibraryBookPage />} />
                  <Route path="/wishlist" element={<WishlistPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/profile/addresses" element={<AddressesPage />} />
                  <Route path="/profile/wallet" element={<WalletPage />} />

                  {/* Admin */}
                  <Route path="/admin" element={<AdminDashboard />} />
                  <Route path="/admin/users" element={<AdminUsersPage />} />
                  <Route path="/admin/orders" element={<AdminOrdersPage />} />
                </Route>

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
          <ReactQueryDevtools initialIsOpen={false} />
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
