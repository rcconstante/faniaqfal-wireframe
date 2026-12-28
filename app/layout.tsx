import './style.css';
import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Fani Aqfal · App wireframes',
  description: 'Customer and technician flows, screens and dialogs',
  icons: { icon: '/fa.png' },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
