"use client"
import { useState } from 'react';
import PlaidLink from "@/app/component/plaid-link";
import Toast from "@/app/component/toast";
import CheckSignIn from '@/app/component/check-sign-in';
import Button from '@/app/component/button';

export default function LinkAccount() {
    const [isToastOpen, setToastOpen] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [clientId, setClientId] = useState('your-unique-user-id');
    const [tempClientId, setTempClientId] = useState(clientId);

    function handlePlaidLinkSuccess(message: string) {
        setToastMessage(message);
        setToastOpen(true);
    }

    function handlePlaidLinkNonSuccess(message: string) {
        setToastMessage(message);
        setToastOpen(true);
    }

    function handleRefreshClientID() {
        setToastOpen(false);
        setToastMessage('');
        setClientId(tempClientId);
    }

    return (
        <CheckSignIn>
            <div className="container mx-auto p-4 w-2xl">
                <div className="flex flex-col md:flex-row gap-4 mb-4">
                    <div className="p-4 rounded shadow bg-blue-100 flex-2">
                        <div className="text-3xl font-bold mb-2">
                            What Is This?
                        </div>
                        <div className="mb-2 flex" >
                            <div>
                                <svg className="w-6 h-6 mr-2 text-gray-800 dark:text-white" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
                                    <path fillRule="evenodd" d="M12 14a3 3 0 0 1 3-3h4a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-4a3 3 0 0 1-3-3Zm3-1a1 1 0 1 0 0 2h4v-2h-4Z" clipRule="evenodd" />
                                    <path fillRule="evenodd" d="M12.293 3.293a1 1 0 0 1 1.414 0L16.414 6h-2.828l-1.293-1.293a1 1 0 0 1 0-1.414ZM12.414 6 9.707 3.293a1 1 0 0 0-1.414 0L5.586 6h6.828ZM4.586 7l-.056.055A2 2 0 0 0 3 9v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2h-4a5 5 0 0 1 0-10h4a2 2 0 0 0-1.53-1.945L17.414 7H4.586Z" clipRule="evenodd" />
                                </svg>
                            </div>
                            For Sense Financial to analyze your business finances, we need to look at your every day banking transactions.
                        </div>
                        <div className="mb-2 flex">
                            <div>
                                <svg className="w-6 h-6 mr-2 text-gray-800 dark:text-white" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 24 24">
                                    <path fillRule="evenodd" d="M12 4a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm-2.952.462c-.483.19-.868.432-1.19.71-.363.315-.638.677-.831.93l-.106.14c-.21.268-.36.418-.574.527C6.125 6.883 5.74 7 5 7a1 1 0 0 0 0 2c.364 0 .696-.022 1-.067v.41l-1.864 4.2a1.774 1.774 0 0 0 .821 2.255c.255.133.538.202.825.202h2.436a1.786 1.786 0 0 0 1.768-1.558 1.774 1.774 0 0 0-.122-.899L8 9.343V8.028c.2-.188.36-.38.495-.553.062-.079.118-.15.168-.217.185-.24.311-.406.503-.571a1.89 1.89 0 0 1 .24-.177A3.01 3.01 0 0 0 11 7.829V20H5.5a1 1 0 1 0 0 2h13a1 1 0 1 0 0-2H13V7.83a3.01 3.01 0 0 0 1.63-1.387c.206.091.373.19.514.29.31.219.532.465.811.78l.025.027.02.023v1.78l-1.864 4.2a1.774 1.774 0 0 0 .821 2.255c.255.133.538.202.825.202h2.436a1.785 1.785 0 0 0 1.768-1.558 1.773 1.773 0 0 0-.122-.899L18 9.343v-.452c.302.072.633.109 1 .109a1 1 0 1 0 0-2c-.48 0-.731-.098-.899-.2-.2-.12-.363-.293-.651-.617l-.024-.026c-.267-.3-.622-.7-1.127-1.057a5.152 5.152 0 0 0-1.355-.678 3.001 3.001 0 0 0-5.896.04Z" clipRule="evenodd" />
                                </svg>
                            </div>
                            Clicking "Connect Bank" below will open a pop-up from our trusted data provider Plaid. In the pop-up, you will select the bank or credit union
                            where you do most of your banking, then enter your credentials for them.
                        </div>
                        <div className="flex">
                            <div>
                                <svg className="w-6 h-6 mr-2 text-gray-800 dark:text-white" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24">
                                    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4.5V19a1 1 0 0 0 1 1h15M7 14l4-4 4 4 5-5m0 0h-3.207M20 9v3.207" />
                                </svg>
                            </div>

                            When you're done the process, Plaid will share your bank transactions with us, and then we'll do some magic math and be able to show you some great graphs and charts about your money!
                        </div>
                    </div>
                    <div className="flex-1 flex flex-col">
                        <div className="p-4 rounded shadow bg-green-100 mb-4">
                            Sense Financial never sees or holds your banking credentials.
                        </div>

                        <div className="p-4 rounded shadow bg-green-100 mb-4">
                            Plaid is a highly secure financial technology platform that passes encrypted financial data between your financial institution and Sense.
                        </div>

                        <div className="p-4 rounded shadow bg-green-100 flex-1">
                            If you have concerns, reach out to us!
                        </div>
                    </div>
                </div>
                <div className="mb-2">
                    Enter a client ID to change users:
                    <input
                        type="text"
                        placeholder="Enter client ID"
                        value={tempClientId}
                        onChange={(e) => setTempClientId(e.target.value)}
                        className="shadow appearance-none border rounded py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline ml-2 mr-2"
                    />
                    <Button onClick={handleRefreshClientID}>Set Client ID</Button>
                </div>
                <div className="text-xs mb-2">
                    By clicking "Connect Bank" or "Update Account" you give consent for Sense to collect, process and store your consumer data.
                </div>
                <PlaidLink clientId={clientId} onSuccess={handlePlaidLinkSuccess} onNonSuccess={handlePlaidLinkNonSuccess} />
                <Toast isOpen={isToastOpen} onRequestClose={() => setToastOpen(false)} message={toastMessage} />
            </div>
        </CheckSignIn>
    );
}
