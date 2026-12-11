import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Şarjağ API — Next.js örneği",
  description: "Şarjağ şarj istasyonu API'sinin Next.js ile kullanımı",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>
        <header className="top">
          <div>
            <strong>
              <Link href="/">⚡ Şarjağ API örneği</Link>
            </strong>
            <nav>
              <Link href="/">Şarj ağları</Link>
              <Link href="/vehicles">Araçlar</Link>
              <Link href="/route-plan">Rota planı</Link>
            </nav>
            <a className="docs" href="https://console.sarjag.com/docs">
              API dokümantasyonu ↗
            </a>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
