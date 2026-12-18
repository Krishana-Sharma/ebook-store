import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { libraryApi } from '../api';
import { LoadingCenter, EmptyState, Badge } from '../components/ui';
import { useToast } from '../components/ui/Toast';

export function LibraryPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['library'],
    queryFn: () => libraryApi.getAll(),
  });

  const items = data?.data ?? [];

  return (
    <div className="page-container">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span className="breadcrumb-sep">/</span>
        <span aria-current="page">My Library</span>
      </nav>

      <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '1.5rem' }}>My Library</h1>

      {isLoading ? (
        <LoadingCenter />
      ) : items.length === 0 ? (
        <EmptyState
          icon="📖"
          title="Your library is empty"
          text="Purchase ebooks to access them here."
          action={<Link to="/catalog" className="btn btn-primary">Browse Books</Link>}
        />
      ) : (
        <div className="library-grid">
          {items.map(item => (
            <article key={item.id} className="library-card" aria-label={item.book.title}>
              <img
                src={item.book.coverImageUrl}
                alt={`Cover of ${item.book.title}`}
                className="library-card-cover"
              />
              <div className="library-card-body">
                <Link to={`/library/${item.bookId}`}>
                  <h3 style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.book.title}</h3>
                </Link>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{item.book.author?.name}</p>
                <Badge variant="green">
                  {item.accessStatus === 'GRANTED' ? '✓ Access Granted' : item.accessStatus}
                </Badge>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>
                  Purchased {new Date(item.grantedAt).toLocaleDateString('en-IN')}
                </div>
              </div>
              <div className="library-card-actions">
                <Link to={`/library/${item.bookId}`} className="btn btn-primary btn-sm">📖 Read</Link>
                <DownloadButton bookId={item.bookId} />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function DownloadButton({ bookId }: { bookId: string }) {
  const toast = useToast();
  const mutation = useMutation({
    mutationFn: () => libraryApi.download(bookId),
    onSuccess: (res) => {
      toast.success('Download link ready! (Mock)');
      // In a real app: window.open(res.data.downloadUrl)
      console.info('Download URL:', res.data.downloadUrl);
    },
    onError: () => toast.error('Download failed'),
  });

  return (
    <button className="btn btn-secondary btn-sm" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
      {mutation.isPending ? '…' : '⬇ Download'}
    </button>
  );
}

export function LibraryBookPage() {
  const { bookId } = useParams<{ bookId: string }>();
  const toast = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ['library-book', bookId],
    queryFn: () => libraryApi.getBook(bookId!),
    enabled: !!bookId,
  });

  const downloadMutation = useMutation({
    mutationFn: () => libraryApi.download(bookId!),
    onSuccess: (res) => {
      toast.success('Download link generated! (Mock)');
      console.info('Download URL:', res.data.downloadUrl);
    },
    onError: () => toast.error('Download failed'),
  });

  if (isLoading) return <div className="page-container"><LoadingCenter /></div>;
  if (!data?.data) return <div className="page-container"><p>Access denied or book not found.</p></div>;

  const item = data.data;

  return (
    <div className="page-container" style={{ maxWidth: '720px', margin: '0 auto' }}>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span className="breadcrumb-sep">/</span>
        <Link to="/library">Library</Link>
        <span className="breadcrumb-sep">/</span>
        <span aria-current="page">{item.book.title}</span>
      </nav>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '2rem', textAlign: 'center' }}>
        <img src={item.book.coverImageUrl} alt="" style={{ width: '140px', borderRadius: 'var(--radius)', margin: '0 auto 1.5rem', boxShadow: 'var(--shadow)' }} />
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.4rem' }}>{item.book.title}</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>{item.book.author?.name}</p>

        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
          {item.book.assets?.map(asset => (
            <div key={asset.fileType} style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
              <Badge variant="blue">{asset.fileType}</Badge>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {(asset.fileSize / 1024 / 1024).toFixed(1)}MB
              </span>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.875rem', justifyContent: 'center' }}>
          <button
            className="btn btn-primary btn-lg"
            onClick={() => toast.info('Reader would open here in a full implementation.')}
          >
            📖 Read Now
          </button>
          <button
            className="btn btn-secondary btn-lg"
            onClick={() => downloadMutation.mutate()}
            disabled={downloadMutation.isPending}
          >
            {downloadMutation.isPending ? '…' : '⬇ Download'}
          </button>
        </div>

        <div style={{ marginTop: '1.5rem', padding: '0.875rem', background: 'var(--blue-dim)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 'var(--radius)', fontSize: '0.82rem', color: 'var(--blue)' }}>
          ℹ In a production implementation, clicking Read Now would open the ebook in a web reader, and Download would provide a secure signed URL to download the file.
        </div>
      </div>
    </div>
  );
}
