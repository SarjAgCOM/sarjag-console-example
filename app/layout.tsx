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
            <span className="muted">Next.js · App Router</span>
            <a href="https://console.sarjag.com/dashboard/docs" style={{ marginLeft: "auto" }}>
              API dokümantasyonu ↗
            </a>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
