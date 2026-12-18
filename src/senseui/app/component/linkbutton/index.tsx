import Link from "next/link";
import React from "react";

export default function LinkButton({ href, children, className, ...props }: React.ComponentPropsWithoutRef<typeof Link>) {
    const combinedClassName = `rounded-md bg-blue-600 px-4 py-2 font-semibold text-white shadow-md hover:bg-blue-700 focus:outline-none transition duration-150 ease-in-out active:scale-95 ${className}`;

    return (
        <Link
            href={href}
            className={combinedClassName}
            {...props}
        >
            {children}
        </Link>
    );
}