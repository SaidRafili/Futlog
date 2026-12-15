import Link from 'next/link';

export const metadata = { title: 'Səhifə tapılmadı · Futlog', robots: { index: false, follow: true } };

// Shown, with HTTP status 404, for unknown URLs and whenever a page calls notFound()
// (a match, post or profile that does not exist, or a draft that is not yours).
export default function NotFound() {
  return (
    <main className="nf" id="notFound">
      <p className="nf-code" aria-hidden="true">404</p>
      <h1>Bu səhifəni tapa bilmədik</h1>
      <p className="nf-text">Axtardığınız matç, paylaşım və ya profil mövcud deyil, silinib və ya keçid yanlışdır.</p>
      <div className="nf-links">
        <Link className="btn" href="/">Ana səhifəyə qayıt</Link>
        <Link href="/matches">Matçlara bax</Link>
        <Link href="/feed">Lentə keç</Link>
        <Link href="/search">Futlog-da axtar</Link>
      </div>
    </main>
  );
}
