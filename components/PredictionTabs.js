'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Navigation inside the Predictions area: the games you can pick, every finished week's top 10, and the all-time statistics leaderboard.
const TABS = [['/predictions', 'Oyunlar'], ['/predictions/weeks', 'Həftənin qalibləri'], ['/predictions/stats', 'Statistika']];

export default function PredictionTabs() {
  const path = (usePathname() || '').replace(/\/$/, '');
  return (
    <nav className="pr-tabs" aria-label="Proqnoz bölmələri">
      {TABS.map(([href, label]) => (
        <Link key={href} href={href} className={path === href ? 'on' : ''} aria-current={path === href ? 'page' : undefined}>{label}</Link>
      ))}
    </nav>
  );
}
