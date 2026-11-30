import { Metadata } from "next";
import "./globals.css";
import Image from "next/image";
import SenseLogo from '@/public/sense.png'
import SideNav from "./sidenav";

export const metadata: Metadata = {
  title: "Sense Financial Analytics Platform",
  description: "Sense is a platform for analyzing finances for small businesses.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="flex flex-col min-h-sv">
        <nav className="fixed top-0 z-50 w-full border-b border-default p-4 bg-(--primary-blue) mb-4 shadow-2xl h-30">
          <Image src={SenseLogo} alt="Sense logo" width="200" height="80" className="h-auto" loading="eager" />
        </nav>
        <div className="flex fixed top-30 left-0 w-full h-full">
          <SideNav />
          <div className="m-4 w-full h-full overflow-x-auto">
            {children}
          </div>
        </div>
      </body>
    </html>
  );
}
