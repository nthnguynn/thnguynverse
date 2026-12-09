import type { Metadata } from "next";
import { Pacifico, Nunito } from "next/font/google";
import "./globals.css";

// Font chữ ký cho logo — Pacifico (script dày, đậm)
const brandFont = Pacifico({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-brand",
  display: "swap",
});

// Font giao diện — Nunito (bo tròn, mềm mại, đủ dấu tiếng Việt)
const uiFont = Nunito({
  subsets: ["latin", "vietnamese"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "thnguynverse",
  description: "Nơi ghi lại mọi thứ của ThNguyn",
};

// Đặt chế độ màu trước khi vẽ để tránh nháy (mặc định: sáng)
const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="vi"
      className={`${brandFont.variable} ${uiFont.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
