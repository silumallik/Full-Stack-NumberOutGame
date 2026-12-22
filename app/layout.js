import "./globals.css";
import AuthProvider from "@/components/AuthProvider";
import SiteHeader from "@/components/SiteHeader";
import { hasClerkConfig } from "@/lib/clerk-config";

export const metadata = {
  title: "NUMBEROUT — Pick three. Watch one.",
  description: "A real-time number prediction game for friends. Virtual points only.",
};

export default function RootLayout({ children }) {
  const clerkConfigured = hasClerkConfig();
  return <html lang="en"><body><AuthProvider enabled={clerkConfigured}><SiteHeader />{children}</AuthProvider></body></html>;
}
