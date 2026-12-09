import { Schibsted_Grotesk } from "next/font/google";
import Link from "next/link";
import ThemeToggle from "./ThemeToggle";
import SyncModal from "./SyncModal";
import "./globals.css";

const font = Schibsted_Grotesk({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });

export const metadata = {
  title: "MockPilot AI — Practice Interviews with AI",
  description: "AI-powered mock interview preparation with voice, code editor, resume tailoring, and rubric scoring",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={font.className}>
        <header className="topbar no-print">
          <div className="topbar-inner">
            <Link href="/" className="brand">
              <span className="brand-icon">M</span>
              <span>MockPilot AI</span>
            </Link>
            <div className="topbar-actions">
              <SyncModal />
              <ThemeToggle />
              <Link href="/#history" className="nav-pill">
                <span>📊</span>
                <span><span className="hide-xs">My </span>Reports</span>
              </Link>
            </div>
          </div>
        </header>
        <main className="shell">{children}</main>
      </body>
    </html>
  );
}
