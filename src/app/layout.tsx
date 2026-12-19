import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'InkPress Puzzle Studio',
  description: 'Local bilingual Large Print crossword, maze, and dot-to-dot PDF studio for home printing.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-en antialiased">{children}</body>
    </html>
  );
}
