import './globals.css';
import DataProvider from '@/components/DataProvider';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BottomNav from '@/components/BottomNav';
import AuthModal from '@/components/AuthModal';
import { Analytics } from '@vercel/analytics/next';
import { siteUrl } from '@/lib/siteurl';

const DESC = 'İzlədiyiniz futbol matçlarını qeyd edin, qiymətləndirin və yenidən xatırlayın.';
export const metadata = {
  metadataBase: siteUrl(),          // makes every relative og:image / canonical link absolute
  title: 'Futlog',
  description: DESC,
  // every page names its own address as the official one ("./" = this page's path, without ?query), so www / http / ?tab= copies are not
  // treated as duplicates. Post and match pages set their own canonical (lib/meta.js), which replaces this one.
  alternates: { canonical: './' },
  // site-wide defaults; each page's generateMetadata (lib/meta.js) overrides them with its own title, text and picture
  openGraph: { siteName: 'Futlog', type: 'website', title: 'Futlog', description: DESC, images: [{ url: '/og', width: 1200, height: 630, alt: 'Futlog' }] },
  twitter: { card: 'summary_large_image', title: 'Futlog', description: DESC, images: ['/og'] },
  // Icons come from the file conventions in /app: icon.png, apple-icon.png and favicon.ico (Next adds the <link> tags itself),
  // plus app/manifest.js for "add to home screen".
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ece9f8' };


export default function RootLayout({ children }) {
  return (
  <html lang="az" data-theme="light" suppressHydrationWarning>
    <head>
      {/* sets the saved colour theme (light unless the visitor chose dark) before the first paint, so the page never flashes the wrong one */}
      <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('futlog-theme');if(t!=='light'&&t!=='dark')t='light';document.documentElement.setAttribute('data-theme',t);if(t==='dark'){var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content','#0b0b19')}}catch(e){}` }} />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="preconnect"
        href="https://fonts.gstatic.com"
        crossOrigin=""
      />
      <link
        href="https://fonts.googleapis.com/css2?family=Marcellus&family=Poppins:wght@600;700&family=Prompt:ital,wght@0,400;0,600;1,400&family=Source+Serif+4:ital,wght@0,400;0,600;1,400&display=swap"
        rel="stylesheet"
      />
    </head>
    <body>
      <DataProvider>
        <Header />
        {children}
        <Footer />
        <BottomNav />
        <AuthModal />
      </DataProvider>
      <Analytics />
    </body>
  </html>
);
}
