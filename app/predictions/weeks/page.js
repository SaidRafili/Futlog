import PredictionWeeksView from '@/components/views/PredictionWeeksView';
import { pageMeta } from '@/lib/meta';

export const metadata = pageMeta('Həftənin qalibləri', 'Futlog proqnozlarında ilk iştirak olunan həftədən bəri hər həftənin ən yaxşı 10 proqnozçusu.');

export default function Page() {
  return <PredictionWeeksView />;
}
