import type { Metadata } from 'next';
import './admin.css';

export const metadata: Metadata = {
  title: 'Admin Console | Meat Mechanics',
  robots: { index: false, follow: false }
};

export default function AdminLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="mm-admin-shell">{children}</div>;
}
