import "./globals.css";

export const metadata = {
  title: "LAST",
  description: "Trainingslog für Kraftsport",
  manifest: undefined,
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

/* Setzt das Theme vor dem ersten Paint — verhindert das weiße Aufblitzen. */
const THEME_INIT = `
(function(){
  try {
    var t = localStorage.getItem('last:theme') || 'system';
    var dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
    var m = document.querySelector('meta[name=theme-color]');
    if (m) m.setAttribute('content', dark ? '#000000' : '#fafafa');
  } catch (e) {}
})();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="de" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#000000" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
