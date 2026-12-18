import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { bookApi, catalogApi } from '../api';
import { BookCard } from '../components/BookCard';
import { LoadingCenter } from '../components/ui';
import { useAuth } from '../features/auth/AuthContext';
import { useWishlistIds } from '../hooks/useWishlist';

function BookStrip({ books, loading }: { books: any[]; loading: boolean }) {
  if (loading) return <LoadingCenter />;
  return (
    <div className="books-strip">
      {books.map(b => <BookCard key={b.id} book={b} />)}
    </div>
  );
}

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { wishlistIds } = useWishlistIds();

  const { data: featuredData, isLoading: featuredLoading } = useQuery({
    queryKey: ['books', 'featured'],
    queryFn: () => bookApi.getAll({ featured: true, limit: 10 }),
    staleTime: 60000,
  });

  const { data: bestSellerData, isLoading: bestSellerLoading } = useQuery({
    queryKey: ['books', 'bestsellers'],
    queryFn: () => bookApi.getAll({ bestSeller: true, limit: 10 }),
    staleTime: 60000,
  });

  const { data: newLaunchData, isLoading: newLoading } = useQuery({
    queryKey: ['books', 'newlaunch'],
    queryFn: () => bookApi.getAll({ newLaunch: true, limit: 10 }),
    staleTime: 60000,
  });

  const { data: recommendationsData, isLoading: recoLoading } = useQuery({
    queryKey: ['recommendations'],
    queryFn: () => catalogApi.getRecommendations(),
    staleTime: 60000,
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => catalogApi.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const featured = featuredData?.data ?? [];
  const bestSellers = bestSellerData?.data ?? [];
  const newLaunches = newLaunchData?.data ?? [];
  const recommendations = recommendationsData?.data ?? [];
  const categories = (categoriesData?.data ?? []).slice(0, 10);

  return (
    <div className="page-container">
      {/* Hero */}
      <section className="hero" aria-labelledby="hero-heading">
        <h1 id="hero-heading">Discover Your <span>Next Great Read</span></h1>
        <p>Thousands of ebooks at your fingertips. Instant access, any device.</p>
        <div className="hero-actions">
          <button className="btn btn-primary btn-lg" onClick={() => navigate('/catalog')}>
            Browse Books
          </button>
          <button className="btn btn-secondary btn-lg" onClick={() => navigate('/catalog')}>
            Explore Categories
          </button>
        </div>
      </section>

      {/* Categories quick nav */}
      {categories.length > 0 && (
        <section aria-label="Browse categories" style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {categories.map(cat => (
              <Link key={cat.id} to={`/catalog/category/${cat.id}`} className="filter-chip">
                {cat.name}
              </Link>
            ))}
            <Link to="/catalog" className="filter-chip active">View All →</Link>
          </div>
        </section>
      )}

      {/* Recommendations */}
      <section aria-labelledby="reco-heading" style={{ marginBottom: '2.5rem' }}>
        <div className="section-header">
          <h2 className="section-title" id="reco-heading">
            {isAuthenticated ? 'Recommended For You' : 'Popular This Week'}
          </h2>
          <Link to="/catalog" className="section-link">View All</Link>
        </div>
        <BookStrip books={recommendations.slice(0, 8)} loading={recoLoading} />
      </section>

      {/* Best Sellers */}
      <section aria-labelledby="bs-heading" style={{ marginBottom: '2.5rem' }}>
        <div className="section-header">
          <h2 className="section-title" id="bs-heading">🏆 Best Sellers</h2>
          <Link to="/catalog?bestSeller=true" className="section-link">View All</Link>
        </div>
        <BookStrip books={bestSellers} loading={bestSellerLoading} />
      </section>

      {/* New Launches */}
      <section aria-labelledby="nl-heading" style={{ marginBottom: '2.5rem' }}>
        <div className="section-header">
          <h2 className="section-title" id="nl-heading">🆕 New Launches</h2>
          <Link to="/catalog?newLaunch=true" className="section-link">View All</Link>
        </div>
        <BookStrip books={newLaunches} loading={newLoading} />
      </section>

      {/* Featured */}
      {featured.length > 0 && (
        <section aria-labelledby="feat-heading" style={{ marginBottom: '2.5rem' }}>
          <div className="section-header">
            <h2 className="section-title" id="feat-heading">⭐ Featured Books</h2>
            <Link to="/catalog?featured=true" className="section-link">View All</Link>
          </div>
          <div className="book-grid">
            {featured.slice(0, 8).map(b => (
              <BookCard key={b.id} book={b} wishlistBookIds={wishlistIds} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
