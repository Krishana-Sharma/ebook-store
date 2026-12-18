import React, { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { bookApi, catalogApi } from '../api';
import { BookCard } from '../components/BookCard';
import { LoadingCenter, EmptyState } from '../components/ui';
import { useWishlistIds } from '../hooks/useWishlist';

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'newest', label: 'Newest' },
  { value: 'best_selling', label: 'Best Selling' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'price_asc', label: 'Price ↑' },
  { value: 'price_desc', label: 'Price ↓' },
];

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const [sortBy, setSortBy] = useState('relevance');
  const [categoryId, setCategoryId] = useState('');
  const page = parseInt(searchParams.get('page') ?? '1', 10);
  const { wishlistIds } = useWishlistIds();

  const { data, isLoading } = useQuery({
    queryKey: ['search', query, sortBy, categoryId, page],
    queryFn: () => bookApi.search({ q: query, sortBy: sortBy as any, categoryId: categoryId || undefined, page, limit: 20 }),
    enabled: !!query,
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

  return (
    <div className="page-container">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span className="breadcrumb-sep">/</span>
        <span aria-current="page">Search: "{query}"</span>
      </nav>

      <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '1rem' }}>
        {pagination ? `${pagination.total.toLocaleString()} results for "${query}"` : `Searching for "${query}"…`}
      </h1>

      <div className="filters-bar" role="group" aria-label="Search filters">
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Category:</span>
        <select
          className="form-select"
          value={categoryId}
          onChange={e => setCategoryId(e.target.value)}
          aria-label="Filter by category"
          style={{ fontSize: '0.85rem', padding: '0.35rem 0.75rem' }}
        >
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>

        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Sort:</span>
        {SORT_OPTIONS.map(opt => (
          <button key={opt.value} className={`filter-chip ${sortBy === opt.value ? 'active' : ''}`} onClick={() => setSortBy(opt.value)} aria-pressed={sortBy === opt.value}>{opt.label}</button>
        ))}
      </div>

      {isLoading ? (
        <LoadingCenter />
      ) : !query ? (
        <EmptyState icon="🔍" title="Start searching" text="Enter a query in the search bar above" />
      ) : books.length === 0 ? (
        <EmptyState icon="😕" title="No results found" text={`No books match "${query}". Try different keywords.`} />
      ) : (
        <>
          <div className="book-grid">
            {books.map(b => <BookCard key={b.id} book={b} wishlistBookIds={wishlistIds} />)}
          </div>
          {pagination && pagination.totalPages > 1 && (
            <div className="pagination" role="navigation" aria-label="Page navigation">
              <button className="page-btn" onClick={() => setPage(page - 1)} disabled={!pagination.hasPrev}>‹</button>
              {Array.from({ length: Math.min(pagination.totalPages, 7) }, (_, i) => i + 1).map(p => (
                <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
              ))}
              <button className="page-btn" onClick={() => setPage(page + 1)} disabled={!pagination.hasNext}>›</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
