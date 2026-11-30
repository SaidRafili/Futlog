'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useData } from './DataProvider';

// Phone-only tab bar (Instagram style): Matches, Feed, Write (+), Predictions, Profile (your picture).
// It is hidden by CSS above 760px, where the top navbar does this job.
const ico = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, viewBox: '0 0 24 24' };

const Matches = () => (   // football
  <svg {...ico}><circle cx="12" cy="12" r="9.5" /><path d="M12 7.5l4 2.9-1.5 4.7h-5L8 10.4z" /><path d="M12 7.5V2.6M16 10.4l4.4-1.4M14.5 15.1l2.8 3.9M9.5 15.1L6.7 19M8 10.4L3.6 9" /></svg>
);
const Feed = () => (      // speech bubble
  <svg {...ico}><path d="M21 12a8.5 8.5 0 0 1-12.4 7.5L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z" /></svg>
);
const Plus = () => (
  <svg {...ico} strokeWidth="2.6"><path d="M12 5v14M5 12h14" /></svg>
);
const Predict = () => (   // crystal ball / target
  <svg {...ico}><circle cx="12" cy="12" r="9.5" /><circle cx="12" cy="12" r="5.5" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /></svg>
);
const Person = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8" r="4.5" /><path d="M3 21c0-5 4-7 9-7s9 2 9 7z" /></svg>
);

export default function BottomNav() {
  const { me, meReady, openAuth } = useData();
  const path = usePathname() || '';
  const on = h => path === h || path.startsWith(h + '/');
  const mine = !!me && on(`/profile/${me.handle}`);
  const tab = (h, label, Icon) => (
    <Link key={h} href={h} className={on(h) ? 'on' : undefined} aria-label={label} aria-current={on(h) ? 'page' : undefined}><Icon /></Link>
  );
  return (
    <nav className="bnav" aria-label="Main">
      {tab('/matches', 'Matches', Matches)}
      {tab('/feed', 'Feed', Feed)}
      <Link href="/write" className={`plus${on('/write') ? ' on' : ''}`} aria-label="Write"><span><Plus /></span></Link>
      {tab('/predictions', 'Predictions', Predict)}
      {me
        ? <Link href={`/profile/${me.handle}`} className={`me${mine ? ' on' : ''}`} aria-label="Your profile" aria-current={mine ? 'page' : undefined}>
            {me.avatar ? <img src={me.avatar} alt="" width="28" height="28" decoding="async" /> : <span className="me-ph"><Person /></span>}
          </Link>
        : <button type="button" className="me" aria-label="Sign in" disabled={!meReady} onClick={() => openAuth('signin')}><span className="me-ph"><Person /></span></button>}
    </nav>
  );
}
