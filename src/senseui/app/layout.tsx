import "./globals.css";
import { Metadata } from "next";
import Image from "next/image";
import SenseLogo from '@/public/sense.png'
import SideNav from "./sidenav";
import FlowbiteInit from "./component/flowbite-init";

export const metadata: Metadata = {
  title: "Sense Financial Analytics Platform",
  description: "Sense is a platform for analyzing finances for small businesses.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="flex flex-col min-h-sv">
        <FlowbiteInit />
        <nav className="fixed top-0 z-50 w-full border-b border-default p-4 bg-(--primary-blue) mb-4 shadow-2xl h-30">
          <Image src={SenseLogo} alt="Sense logo" width="200" height="80" className="h-auto" loading="eager" />
        </nav>
        <div className="fixed inset-x-0 top-30 bottom-0 flex">
          <SideNav />
          <div className="flex flex-1 flex-col min-w-0 min-h-0 p-4 overflow-auto">
            {children}
          </div>
        </div>
      </body>
    </html>
  );
}
