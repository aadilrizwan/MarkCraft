import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Markcraft — Markdown Parser for TypeScript',
  description: 'A lightweight, zero-dependency Markdown-to-HTML parser with plugin support, linting, and multiple output formats.',
  keywords: ['markdown', 'parser', 'typescript', 'html', 'commonmark'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <nav className="navbar">
          <a href="/" className="navbar-logo">
            <span className="navbar-logo-icon">M</span>
            Markcraft
          </a>
          <ul className="navbar-links">
            <li><a href="/docs">Docs</a></li>
            <li><a href="/docs/api-reference">API</a></li>
            <li><a href="/docs/plugins">Plugins</a></li>
            <li><a href="/playground">Playground</a></li>
          </ul>
          <div className="navbar-actions">
            <a href="https://github.com" className="github-link" target="_blank" rel="noopener noreferrer">
              ⬡ GitHub
            </a>
          </div>
        </nav>
        {children}
      </body>
    </html>
  );
}
