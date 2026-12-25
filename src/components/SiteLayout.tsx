import type { ReactNode } from "react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

export function SiteLayout({ children, showChrome = true }: { children: ReactNode; showChrome?: boolean }) {
  return (
    <div className="site-shell relative flex min-h-screen flex-col">
      {showChrome && <Navbar />}
      <main className="site-main flex flex-1 flex-col">{children}</main>
      {showChrome && <Footer />}
    </div>
  );
}
