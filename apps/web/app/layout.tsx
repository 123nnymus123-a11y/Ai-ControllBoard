import type { Metadata } from "next";
import "./globals.css";
import { ThemeApplier } from "@/components/theme-applier";

export const metadata: Metadata = {
  title: "Dev WarRoom",
  description: "Planning-first development command center"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Applies saved theme before first paint to prevent flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('dev-warroom-ui-theme');if(t==='dark'||t==='light'||t==='professional'||t==='bloomberg')document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <ThemeApplier />
        {children}
      </body>
    </html>
  );
}
