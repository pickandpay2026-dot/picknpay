import { Suspense } from "react";
import "./globals.css";
import Footer from "../components/Footer";
import { AuthProvider } from "@/lib/AuthContext";
import { ThemeProvider } from "@/lib/ThemeContext";
import ThemeToggleHost from "@/components/layout/ThemeToggleHost";
import ServiceWorkerRegistration from "@/components/ServiceWorkerRegistration";

export const metadata = {
  title: {
    default: "PicknPay | Your Local Marketplace",
    template: "%s | PicknPay",
  },
  description:
    "Discover local shops, trusted service providers, and convenient delivery in your neighborhood.",
  applicationName: "PicknPay",
  icons: {
    icon: [
      { url: "/pwa-icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/pwa-icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/pwa-icon.svg", type: "image/svg+xml" },
    ],
    apple: "/pwa-icon-192.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "PicknPay",
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className="h-full antialiased"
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
              <ServiceWorkerRegistration />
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
