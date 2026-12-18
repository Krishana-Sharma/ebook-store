import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StarRating, Badge, PriceDisplay, EmptyState } from '../../src/components/ui';

describe('StarRating', () => {
  it('renders correct number of stars', () => {
    render(<StarRating rating={4} count={100} />);
    const stars = screen.getByLabelText('4 out of 5 stars');
    expect(stars).toBeInTheDocument();
    expect(screen.getByText('(100)')).toBeInTheDocument();
  });

  it('renders without count', () => {
    render(<StarRating rating={3} />);
    expect(screen.getByLabelText('3 out of 5 stars')).toBeInTheDocument();
  });
});

describe('Badge', () => {
  it('renders children with correct variant class', () => {
    render(<Badge variant="green">Bestseller</Badge>);
    const badge = screen.getByText('Bestseller');
    expect(badge).toHaveClass('badge-green');
  });

  it('defaults to muted variant', () => {
    render(<Badge>Default</Badge>);
    expect(screen.getByText('Default')).toHaveClass('badge-muted');
  });
});

describe('PriceDisplay', () => {
  it('shows price in Indian format', () => {
    render(<PriceDisplay price={399} />);
    expect(screen.getByText('₹399')).toBeInTheDocument();
  });

  it('shows discount percentage when originalPrice differs', () => {
    render(<PriceDisplay price={299} originalPrice={399} />);
    expect(screen.getByText('₹299')).toBeInTheDocument();
    expect(screen.getByText('₹399')).toBeInTheDocument();
    expect(screen.getByText('25% off')).toBeInTheDocument();
  });

  it('does not show discount when prices are equal', () => {
    render(<PriceDisplay price={399} originalPrice={399} />);
    expect(screen.queryByText(/% off/)).not.toBeInTheDocument();
  });
});

describe('EmptyState', () => {
  it('renders title and text', () => {
    render(<EmptyState title="Nothing here" text="Try searching for something" />);
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    expect(screen.getByText('Try searching for something')).toBeInTheDocument();
  });

  it('renders action button when provided', () => {
    render(<EmptyState title="Empty" action={<button>Browse</button>} />);
    expect(screen.getByRole('button', { name: 'Browse' })).toBeInTheDocument();
  });
});
