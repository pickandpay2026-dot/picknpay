import { Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import Footer from "../components/Footer";
import { AuthProvider } from "@/lib/AuthContext";
import { ThemeProvider } from "@/lib/ThemeContext";
import GlobalBackground from "@/components/GlobalBackground";
import { ThemeToggle } from "@/lib/ThemeContext";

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
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth" className={`${jakarta.variable} h-full antialiased`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var k="picknpay_theme";var t=localStorage.getItem(k);if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="dark"}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <AuthProvider>
            <GlobalBackground />
            <ThemeToggle className="fixed bottom-4 right-4 z-[80] shadow-lg md:bottom-5 md:right-5" />
            {children}
            <Suspense fallback={null}>
              <Footer />
            </Suspense>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}