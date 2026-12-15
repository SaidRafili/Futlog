import Link from 'next/link';
import ThemeToggle from './ThemeToggle';

const social = [
  ['X / Twitter', 'https://x.com/futloogcom'],
  ['Instagram', 'https://instagram.com/futloog'],
  ['Linkedin', 'https://www.linkedin.com/company/futloog'],
  ['TikTok', 'https://www.tiktok.com/@futloog']
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="ft-in">
        <div className="ft-brand">
          <Link className="logo" href="/">Futlog</Link>
          <p>İzlədiyiniz futbol matçlarını qeyd edin, qiymətləndirin və müzakirə edin.</p>
          <div className="ft-theme"><small>Görünüş</small><ThemeToggle /></div>
        </div>
        <nav className="ft-col" aria-label="Alt naviqasiya">
          <h2>Kəşf et</h2>
          <Link href="/#matches">Matçlar</Link><Link href="/feed">Lent</Link><Link href="/predictions">Proqnozlar</Link><Link href="/feed">Paylaşım yaz</Link><Link href="/settings">Profil və ayarlar</Link>
        </nav>
        <nav className="ft-col" aria-label="Alt məlumat keçidləri">
          <h2>Futlog</h2>
          <Link href="/info">Haqqında</Link><Link href="/info#faq">Tez-tez verilən suallar</Link><Link href="/info#contact">Əlaqə</Link><Link href="/info#copyright">Müəllif hüququ</Link><Link href="/info#privacy">Məxfilik</Link>
        </nav>
        <div className="ft-col">
          <h2>Bizi izləyin</h2>
          {social.map(([name, href]) => (
            <a key={name} href={href} target="_blank" rel="noopener noreferrer">{name} ↗</a>
          ))}
        </div>
      </div>
      <div className="ft-bot"><span>© 2026 Futlog. Saytın dizaynı və kodu üzrə bütün hüquqlar qorunur. Üzvlərin paylaşımları © müəlliflərinə məxsusdur.</span><Link href="/info#copyright">Müəllif hüquqları</Link></div>
    </footer>
  );
}
