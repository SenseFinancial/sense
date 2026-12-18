"use client"
import { useState, useEffect } from 'react';
import { QRCodeSVG } from "qrcode.react";
import Button from "@/app/component/button";
import CheckSignIn from "@/app/component/check-sign-in"
import authClient from '@/app/auth/auth-client';
import axios from 'axios';
import Toast from '@/app/component/toast';
import PageHeader from '@/app/component/page-header';

export default function UsersPage() {
    const [totpUri, setTotpUri] = useState<string | null>(null);
    const [code, setCode] = useState("");
    const { data: session } = authClient.useSession();
    const [isMfaEnabled, setIsMfaEnabled] = useState(true);
    const [isToastOpen, setIsToastOpen] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [name, setName] = useState('');

    useEffect(() => {
        if (session?.user) {
            setName(session.user.name);
            setIsMfaEnabled(session.user.twoFactorEnabled || false);
        }
    }, [session]);

    async function handleSave() {
        const { error } = await authClient.updateUser({ name });
        setIsToastOpen(true);

        if (error) {
            setToastMessage(`${error.code} ${error.message}`);
        } else {
            setToastMessage('Settings saved.');
        }
    }

    async function handleEnableMfaClick() {
        const { data, error } = await authClient.twoFactor.enable({ method: "totp" });
        if (error) {
            setIsToastOpen(true);
            setToastMessage(`${error.code} ${error.message}`);
        } else if (data && data.method === "totp") {
            setTotpUri(data.totpURI);
        }
    }

    async function handleDisableMfaClick() {
        await axios.post('/api/auth/disable-mfa', {
            user_id: session?.user.id
        });
        await authClient.revokeSessions();
        authClient.signOut();
    }

    async function handleVerifyClick() {
        const { error } = await authClient.twoFactor.verifyTotp({
            code: code,
            trustDevice: true
        });
        if (error) {
            setIsToastOpen(true);
            setToastMessage(`${error.code} ${error.message}`);
        } else {
            setIsMfaEnabled(true);
        }
    };

    async function handleMfaCodeKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'Enter') {
            event.preventDefault();
            await handleVerifyClick();
        }
    }

    return (
        <CheckSignIn>
            <PageHeader title="User Settings" subtitle="Change settings for you and your business." />
            <ul className="p-4">
                <li className="mb-2">
                    <div className="font-bold">Name:</div>
                    <div>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="shadow appearance-none border rounded py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                        />
                    </div>
                </li>
                <li className="mb-2">
                    {
                        isMfaEnabled
                            ? (
                                <div>
                                    <Button onClick={handleDisableMfaClick}>Disable MFA</Button>
                                </div>
                            ) : !totpUri ? (
                                <Button onClick={handleEnableMfaClick}>Enable MFA</Button>
                            ) : (
                                <div className="max-w-sm rounded overflow-hidden shadow-lg p-4 flex flex-col gap-4 m-auto">
                                    <div>Scan with your Authenticator app</div>
                                    <QRCodeSVG value={totpUri} size={200} className="ml-3" />

                                    <div>
                                        <input
                                            type="text"
                                            placeholder="Enter 6-digit code"
                                            value={code}
                                            onChange={(e) => setCode(e.target.value)}
                                            onKeyDown={handleMfaCodeKeyDown}
                                            className="shadow appearance-none border rounded py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                                        />
                                    </div>
                                    <Button onClick={handleVerifyClick} className="w-fit">Verify</Button>
                                </div>
                            )}
                </li>
                <li className="mt-4">
                    <Button onClick={handleSave}>Save</Button>
                </li>
            </ul>
            <Toast isOpen={isToastOpen} onRequestClose={() => setIsToastOpen(false)} message={toastMessage} />
        </CheckSignIn>
    );
}