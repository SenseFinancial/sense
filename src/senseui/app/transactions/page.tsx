"use client"
import { useEffect, useState } from "react";
import CheckSignIn from "../component/check-sign-in";
import axios from 'axios';
import authClient from '@/app/auth/auth-client';
import Toast from "../component/toast";

export default function Transactions() {
    const { data: session } = authClient.useSession();
    const [transactions, setTransactions] = useState([]);
    const [isToastOpen, setIsToastOpen] = useState(false);
    const [toastMessage, setToastMessage] = useState('');

    useEffect(() => {
        async function getTransactions() {
            try {
                const clientId = session?.user.id;
                if (!clientId)
                    return;

                const response = await axios.get(`/api/transactions/get?clientId=${clientId}`);
                setTransactions(response.data);
            } catch (err) {
                setToastMessage('Error getting transactions.');
            }
        }
        getTransactions();
    }, [session]);

    const formatters: Record<string, Intl.NumberFormat> = {};
    function getMoneyFormatter(currencyCode: string) {
        let formatter = formatters[currencyCode];
        if (formatter) return formatter;

        formatter = new Intl.NumberFormat('en-CA', {
            style: 'currency',
            currency: currencyCode,
        });
        formatters[currencyCode] = formatter;
        return formatter;
    }

    return (
        <CheckSignIn>
            <div className="overflow-x-auto rounded-lg border border-gray-200 shadow-sm">
                <table className="min-w-full divide-y divide-gray-200 bg-white text-left text-sm">
                    <thead className="bg-gray-50 font-semibold text-gray-900">
                        <tr>
                            <th scope="col" className="px-6 py-4">Date</th>
                            <th scope="col" className="px-6 py-4">Merchant</th>
                            <th scope="col" className="px-6 py-4">Amount</th>
                            <th scope="col" className="px-6 py-4">Description</th>
                            <th scope="col" className="px-6 py-4">Account</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 text-gray-700">
                        {transactions.map((transaction: any) => (
                            <tr className="hover:bg-gray-50" key={transaction.id}>
                                <td className="whitespace-nowrap px-6 py-4">{transaction.date}</td>
                                <td className="whitespace-nowrap px-6 py-4">{transaction.merchantName}</td>
                                <td className="whitespace-nowrap px-6 py-4 text-right">{getMoneyFormatter(transaction.currencyCode).format(transaction.amount)}</td>
                                <td className="whitespace-nowrap px-6 py-4">{transaction.originalDescription}</td>
                                <td className="whitespace-nowrap px-6 py-4">{transaction.accountName}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <Toast isOpen={isToastOpen} onRequestClose={() => setIsToastOpen(false)} message={toastMessage} />
        </CheckSignIn>
    )
}