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
        <footer className="site-footer no-print">
          <div className="site-footer-inner">
            <span>
              &copy; 2026 MockPilot AI. Developed by <strong>Vikash Kumawat</strong>
            </span>
            <div className="footer-links">
              <a href="mailto:vvikash0012@gmail.com" className="footer-link">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <span>vvikash0012@gmail.com</span>
              </a>
              <a
                href="https://github.com/Vikash10x/Mock-Interview"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-link"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
                  <path d="M9 18c-4.51 2-5-2-7-2" />
                </svg>
                <span>GitHub</span>
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
