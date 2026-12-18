import { useQuery } from '@tanstack/react-query';
import { wishlistApi } from '../api';
import { useAuth } from '../features/auth/AuthContext';

export function useWishlistIds() {
  const { isAuthenticated } = useAuth();

  const { data } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => wishlistApi.get(),
    enabled: isAuthenticated,
    staleTime: 60000,
  });

  const wishlistIds = new Set(
    (data?.data?.items ?? []).map(item => item.bookId)
  );

  return { wishlistIds };
}
