import { Inter, Oxanium, IBM_Plex_Mono } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import Footer from "../components/Footer";
import { AuthProvider } from "@/lib/AuthContext";
import { ThemeProvider } from "@/lib/ThemeContext";
import ThemeToggleHost from "@/components/layout/ThemeToggleHost";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});
const oxanium = Oxanium({
  variable: "--font-oxanium",
  subsets: ["latin"],
  display: "swap",
});
const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  weight: ["400", "500", "600"],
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
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${oxanium.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var k="picknpay_theme";var t=localStorage.getItem(k);if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="dark"}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <div className="relative z-10 flex min-h-screen w-screen max-w-screen min-w-0 flex-1 flex-col">
          <ThemeProvider>
            <AuthProvider>
              <ThemeToggleHost />
              {children}
              <Suspense fallback={null}>
                <Footer />
              </Suspense>
            </AuthProvider>
          </ThemeProvider>
        </div>
      </body>
    </html>
  );
}
