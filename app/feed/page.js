import FeedView from '@/components/views/FeedView';
import { pageMeta } from '@/lib/meta';

export const metadata = pageMeta('Lent', 'Futlog-da izlədiyiniz futbol azarkeşlərinin qısa paylaşımları: matç reaksiyaları, qiymətlər və şəkillər.');

export default function Page() {
  return <FeedView />;
}
