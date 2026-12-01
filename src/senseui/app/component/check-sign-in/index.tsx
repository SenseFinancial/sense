"use client"
import { useState } from 'react';
import authClient from '@/app/auth/auth-client';
import Button from '../button';

export default function CheckSignIn({ children }: { children: React.ReactNode }) {
    const [sentMagicLink, setSentMagicLink] = useState(false);
    const [email, setEmail] = useState('');
    const { data: session, isPending } = authClient.useSession();

    if (isPending) return (
        <div className="mx-auto p-4 w-fit">
            Loading...
        </div>
    );

    async function handleClick(event: React.MouseEvent<HTMLButtonElement, MouseEvent>) {
        await authClient.signIn.magicLink({ email });
        setSentMagicLink(true);
    }

    if (!session) {
        return (
            <div className="mx-auto p-4 w-sm">
                <input
                    type="text"
                    placeholder="E-mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="shadow appearance-none border rounded py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline mr-2 mb-2 w-sm"
                />
                <Button onClick={handleClick} disabled={sentMagicLink}>Sign In</Button>
                {sentMagicLink && (<div>Check console for a link to click to sign in.</div>)}
            </div>
        );
    }

    return children;
}