import "./globals.css";
import ClientProviders from "@/providers/ClientProviders";
import OfflineBanner from "@/components/OfflineBanner";

export const metadata = {
  title: "GMS - General Management support",
  description: "Professional Employee Management System by MAR Group",
  keywords: "employee management, user management, HR system, GMS",
  authors: [{ name: "MAR Group" }],
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased font-sans" suppressHydrationWarning>
        <ClientProviders>
          <OfflineBanner />
          {children}
        </ClientProviders>
      </body>
    </html>
  );
}
