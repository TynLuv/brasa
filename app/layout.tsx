import "./globals.css";
import { Providers } from "@/shared/components/shared/providers";

export const metadata = { icons: { icon: "/brasa/ember.svg" } };
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
