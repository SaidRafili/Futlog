import PredictionStatsView from '@/components/views/PredictionStatsView';
import { pageMeta } from '@/lib/meta';

export const metadata = pageMeta('Proqnoz statistikası', 'Futlog-un bütün dövrlər üzrə proqnoz reytinqi: hər proqnozçu üçün xal, dəqiqlik, seriya və forma.');

export default function Page() {
  return <PredictionStatsView />;
}
