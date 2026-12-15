import type { Metadata } from "next";
import { Inter, Noto_Sans_Ethiopic } from "next/font/google";
import { LanguageProvider } from "@/components/language-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { Toast } from "@/components/ui/toast";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
const notoSansEthiopic = Noto_Sans_Ethiopic({
  subsets: ["ethiopic"],
  display: "swap",
  variable: "--font-ethiopic",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.inu.edu.et"),
  title: {
    default: "INU ID | Injibara University",
    template: "%s | INU ID",
  },
  description:
    "Discover a simpler way to connect with your university identity at Injibara University.",
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
  openGraph: {
    title: "INU ID | Injibara University",
    description:
      "A welcoming place to learn, grow and shape the future. Discover the INU ID experience.",
    siteName: "Injibara University",
    type: "website",
    locale: "en_ET",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <body className={`${inter.variable} ${notoSansEthiopic.variable}`}>
        <ThemeProvider>
          <LanguageProvider>
            {children}
            <Toast />
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
