import type { Metadata } from "next";
import { Be_Vietnam_Pro, Merriweather } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const merriweather = Merriweather({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "700"],
  variable: "--font-heading",
});

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
});

const themeBootScript = "(function(){try{var stored=localStorage.getItem('news-theme');var prefersDark=window.matchMedia('(prefers-color-scheme: dark)').matches;var theme=stored==='light'||stored==='dark'?stored:(prefersDark?'dark':'light');document.documentElement.setAttribute('data-theme',theme);}catch(_error){document.documentElement.setAttribute('data-theme','light');}})();";

export const metadata: Metadata = {
  metadataBase: new URL("http://localhost:3010"),
  title: {
    default: "Nhịp Đập Tin Tức",
    template: "%s | Nhịp Đập Tin Tức",
  },
  description:
    "Trang tin tức số hóa với trải nghiệm đọc nhanh, rõ và tối ưu cho độc giả Việt Nam.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head suppressHydrationWarning>
        <script
          id="theme-boot"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: themeBootScript }}
        />
      </head>
      <body className={`${merriweather.variable} ${beVietnamPro.variable}`}>
        {children}
      </body>
    </html>
  );
}
