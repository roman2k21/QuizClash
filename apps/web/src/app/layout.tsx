import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'QuizClash',
  description: 'A fast-paced timed trivia game.',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
