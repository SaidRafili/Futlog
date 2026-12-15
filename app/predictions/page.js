import PredictionsView from '@/components/views/PredictionsView';
import { pageMeta } from '@/lib/meta';

export const metadata = pageMeta('Proqnozlar', 'Futlog-da bu həftənin futbol oyunlarının qalibini seçin və keçən həftənin ən yaxşı proqnozçularını görün.');

export default function Page() {
  return <PredictionsView />;
}
