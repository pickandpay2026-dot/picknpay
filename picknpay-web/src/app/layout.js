import { Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import Footer from "../components/Footer";
import { AuthProvider } from "@/lib/AuthContext";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-brand",
  subsets: ["latin"],
  display: "swap",
});

export const metadata = {
  title: {
    default: "PicknPay | Your Local Marketplace",
    template: "%s | PicknPay",
  },
  description:
    "Discover local shops, trusted service providers, and convenient delivery or pickup in your neighborhood.",
  applicationName: "PicknPay",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <AuthProvider>
          {children}
          <Suspense fallback={null}>
            <Footer />
          </Suspense>
        </AuthProvider>
      </body>
    </html>
  );
}