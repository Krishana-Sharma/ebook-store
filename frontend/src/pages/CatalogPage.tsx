import React, { useState } from 'react';
import { useSearchParams, useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { bookApi, catalogApi } from '../api';
import { BookCard } from '../components/BookCard';
import { LoadingCenter, EmptyState } from '../components/ui';
import { useWishlistIds } from '../hooks/useWishlist';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'best_selling', label: 'Best Selling' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
];

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') ?? 'newest');
  const page = parseInt(searchParams.get('page') ?? '1', 10);
  const { wishlistIds } = useWishlistIds();

  const filters = {
    featured: searchParams.get('featured') === 'true' || undefined,
    bestSeller: searchParams.get('bestSeller') === 'true' || undefined,
    newLaunch: searchParams.get('newLaunch') === 'true' || undefined,
    sortBy: sortBy as any,
    page,
    limit: 20,
  };

  const { data, isLoading } = useQuery({
    queryKey: ['books', 'catalog', filters],
    queryFn: () => bookApi.getAll(filters),
    staleTime: 30000,
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => catalogApi.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const books = data?.data ?? [];
  const pagination = data?.pagination;
  const categories = categoriesData?.data ?? [];

  function setPage(p: number) {
    setSearchParams(prev => { prev.set('page', String(p)); return new URLSearchParams(prev); });
    window.scrollTo(0, 0);
  }

  const pageTitle = searchParams.get('featured') === 'true' ? 'Featured Books'
    : searchParams.get('bestSeller') === 'true' ? 'Best Sellers'
    : searchParams.get('newLaunch') === 'true' ? 'New Launches'
    : 'All Books';

  return (
    <div className="page-container">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span className="breadcrumb-sep" aria-hidden="true">/</span>
        <span aria-current="page">{pageTitle}</span>
      </nav>

      <div className="filters-bar" role="group" aria-label="Sort options">
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Sort:</span>
        {SORT_OPTIONS.map(opt => (
          <button
            key={opt.value}
            className={`filter-chip ${sortBy === opt.value ? 'active' : ''}`}
            onClick={() => setSortBy(opt.value)}
            aria-pressed={sortBy === opt.value}
          >
            {opt.label}
          </button>
        ))}
        {pagination && (
          <span style={{ marginLeft: 'auto', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {pagination.total.toLocaleString()} books
          </span>
        )}
      </div>

      {isLoading ? (
        <LoadingCenter />
      ) : books.length === 0 ? (
        <EmptyState icon="📚" title="No books found" text="Try adjusting your filters" />
      ) : (
        <>
          <div className="book-grid">
            {books.map(b => <BookCard key={b.id} book={b} wishlistBookIds={wishlistIds} />)}
          </div>
          {pagination && pagination.totalPages > 1 && (
            <div className="pagination" role="navigation" aria-label="Page navigation">
              <button className="page-btn" onClick={() => setPage(page - 1)} disabled={!pagination.hasPrev} aria-label="Previous page">‹</button>
              {Array.from({ length: Math.min(pagination.totalPages, 7) }, (_, i) => i + 1).map(p => (
                <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)} aria-label={`Page ${p}`} aria-current={p === page ? 'page' : undefined}>{p}</button>
              ))}
              <button className="page-btn" onClick={() => setPage(page + 1)} disabled={!pagination.hasNext} aria-label="Next page">›</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function CategoryPage() {
  const [searchParams] = useSearchParams();
  const { categoryId } = useParams<{ categoryId: string }>();
  const { wishlistIds } = useWishlistIds();
  const [sortBy, setSortBy] = useState('rating');
  const page = parseInt(searchParams.get('page') ?? '1', 10);

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => catalogApi.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['category-books', categoryId, sortBy, page],
    queryFn: () => catalogApi.getCategoryBooks(categoryId!, { sortBy: sortBy as any, page, limit: 20 }),
    enabled: !!categoryId,
    staleTime: 30000,
  });

  const category = (catData?.data ?? []).find(c => c.id === categoryId);
  const books = data?.data ?? [];

  return (
    <div className="page-container">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span className="breadcrumb-sep">/</span>
        <a href="/catalog">Catalog</a>
        <span className="breadcrumb-sep">/</span>
        <span aria-current="page">{category?.name ?? 'Category'}</span>
      </nav>

      <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem' }}>{category?.name ?? 'Category'}</h1>

      <div className="filters-bar" role="group" aria-label="Sort options">
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Sort:</span>
        {SORT_OPTIONS.map(opt => (
          <button key={opt.value} className={`filter-chip ${sortBy === opt.value ? 'active' : ''}`} onClick={() => setSortBy(opt.value)} aria-pressed={sortBy === opt.value}>{opt.label}</button>
        ))}
        {data?.pagination && <span style={{ marginLeft: 'auto', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{data.pagination.total.toLocaleString()} books</span>}
      </div>

      {isLoading ? <LoadingCenter /> : books.length === 0 ? <EmptyState icon="📚" title="No books in this category" /> : (
        <div className="book-grid">
          {books.map(b => <BookCard key={b.id} book={b} wishlistBookIds={wishlistIds} />)}
        </div>
      )}
    </div>
  );
}

export function AuthorPage() {
  const { authorId } = useParams<{ authorId: string }>();
  const { wishlistIds } = useWishlistIds();

  const { data: authorData } = useQuery({
    queryKey: ['author', authorId],
    queryFn: () => catalogApi.getAuthor(authorId!),
    enabled: !!authorId,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['author-books', authorId],
    queryFn: () => catalogApi.getAuthorBooks(authorId!, { limit: 20 }),
    enabled: !!authorId,
  });

  const author = authorData?.data;
  const books = data?.data ?? [];

  return (
    <div className="page-container">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span className="breadcrumb-sep">/</span>
        <span aria-current="page">{author?.name ?? 'Author'}</span>
      </nav>

      {author && (
        <div style={{ marginBottom: '1.5rem', padding: '1.25rem', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)' }}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700 }}>{author.name}</h1>
          {author.bio && <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>{author.bio}</p>}
        </div>
      )}

      {isLoading ? <LoadingCenter /> : (
        <div className="book-grid">
          {books.map(b => <BookCard key={b.id} book={b} wishlistBookIds={wishlistIds} />)}
        </div>
      )}
    </div>
  );
}
