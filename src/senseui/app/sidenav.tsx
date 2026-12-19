"use client"
import Link from "next/link";
import { usePathname } from "next/navigation"
import authClient from './auth/auth-client';

interface NavigationItem {
    title: string;
    url: string;
    isDefault?: boolean;
    icon?: any;
    auth?: boolean;
    subitems?: NavigationItem[];
}

export default function SideNav() {
    const items: NavigationItem[] = [
        {
            title: "Transactions",
            url: "/transactions",
            isDefault: true,
            icon: TableIcon,
            auth: true,
            subitems: [
                { title: 'Import from Plaid', url: '/link-account', auth: true },
                { title: 'Import from CSV', url: '/import-transactions', auth: true }
            ]
        },
        { title: "Cash Flow", url: "/cash-flow", icon: ChartIcon, auth: true },
        { title: "Settings", url: "/settings", icon: SettingsIcon, auth: true },
        { title: "Privacy Policy", url: "/privacy-policy", icon: FileLinesIcon },
    ]
    const pathname = usePathname();
    const hasMatch = items.some((item) => pathname.startsWith(item.url) || (item.subitems && item.subitems.some(subitem => pathname.startsWith(subitem.url))));
    const { data: session } = authClient.useSession();

    function isActive(item: NavigationItem) {
        return hasMatch
            ? pathname.startsWith(item.url)
            : Boolean(item.isDefault);
    }

    function isIn(item: NavigationItem) {
        return pathname.startsWith(item.url) || item.subitems?.some(subitem => pathname.startsWith(subitem.url));
    }

    return (
        <aside id="top-bar-sidebar" className="fixed top-30 bottom-0 left-0 z-40 w-64 shrink-0 transition-transform -translate-x-full sm:static sm:h-full sm:translate-x-0" aria-label="Sidebar">
            <div className="h-full px-3 py-4 overflow-y-auto bg-neutral-primary-soft border-e border-default">
                <ul className="mb-4 space-y-2 font-semibold">
                    {items.map((item) => {
                        return (item.auth && session) || !item.auth
                            ? (
                                <div key={item.title}>
                                    <li className={isActive(item) ? "text-blue-600" : "text-black hover:text-blue-900"}>
                                        {item.icon && <item.icon />}
                                        <Link href={item.url} className="ml-2">
                                            <span>{item.title}</span>
                                        </Link>
                                    </li>
                                    {isIn(item) && item.subitems && item.subitems.map(subitem => (
                                        <li key={subitem.title} className={`text-xs ml-10 pt-2 ${isActive(subitem) ? "text-blue-600" : "text-black hover:text-blue-900"}`}>
                                            <Link href={subitem.url}>
                                                <span>{subitem.title}</span>
                                            </Link>
                                        </li>
                                    ))}
                                </div>
                            )
                            : null
                    })}
                    {session && (
                        <li className="hover:cursor-pointer text-black hover:text-blue-900">
                            <svg className="inline w-6 h-6 mr-2" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
                                <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 12H8m12 0-4 4m4-4-4-4M9 4H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h2" />
                            </svg>
                            <button onClick={() => authClient.signOut()}>Sign Out</button>
                        </li>
                    )}
                </ul>
            </div >
        </aside >
    );
}

function FileLinesIcon() {
    return (
        <svg className="inline w-6 h-6" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
            <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 3v4a1 1 0 0 1-1 1H5m4 8h6m-6-4h6m4-8v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7.914a1 1 0 0 1 .293-.707l3.914-3.914A1 1 0 0 1 9.914 3H18a1 1 0 0 1 1 1Z" />
        </svg>
    );
}

function TableIcon() {
    return (
        <svg className="inline w-6 h-6" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
            <path stroke="currentColor" strokeWidth="2" d="M3 11h18M3 15h18M8 10.792V19m4-8.208V19m4-8.208V19M4 19h16a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1Z" />
        </svg>
    );
}

function SettingsIcon() {
    return (
        <svg className="inline w-6 h-6" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
            <path stroke="currentColor" strokeLinecap="square" strokeLinejoin="round" strokeWidth="2" d="M10 19H5a1 1 0 0 1-1-1v-1a3 3 0 0 1 3-3h2m10 1a3 3 0 0 1-3 3m3-3a3 3 0 0 0-3-3m3 3h1m-4 3a3 3 0 0 1-3-3m3 3v1m-3-4a3 3 0 0 1 3-3m-3 3h-1m4-3v-1m-2.121 1.879-.707-.707m5.656 5.656-.707-.707m-4.242 0-.707.707m5.656-5.656-.707.707M12 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
        </svg>
    );
}

function ChartIcon() {
    return (
        <svg className="inline w-6 h-6 text-gray-800 dark:text-white" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
            <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4.5V19a1 1 0 0 0 1 1h15M7 14l4-4 4 4 5-5m0 0h-3.207M20 9v3.207" />
        </svg>
    );
}