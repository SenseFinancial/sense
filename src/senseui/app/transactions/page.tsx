"use client"
import { useEffect, useState } from "react";
import CheckSignIn from "../component/check-sign-in";
import axios from 'axios';
import authClient from '@/app/auth/auth-client';
import Toast from "../component/toast";
import { getCategoryByCode } from "../categories";

type SortDirection = "asc" | "desc";

export default function Transactions() {
    const { data: session } = authClient.useSession();
    const [transactions, setTransactions] = useState([]);
    const [isToastOpen, setIsToastOpen] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [sortKey, setSortKey] = useState("date");
    const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

    useEffect(() => {
        async function getTransactions() {
            try {
                const clientId = session?.user.id;
                if (!clientId)
                    return;

                const response = await axios.get(`/api/transactions/get?clientId=${clientId}&sortKey=${sortKey}&sortDirection=${sortDirection}`);
                setTransactions(response.data);
            } catch (err) {
                setToastMessage('Error getting transactions.');
            }
        }
        getTransactions();
    }, [session, sortKey, sortDirection]);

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

    function getCategoryNameByCode(code: string) {
        const category = getCategoryByCode(code);
        return category ? category.name : '';
    }

    function handleSort(key: string) {
        if (sortKey === key) {
            setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
        } else {
            setSortKey(key);
            setSortDirection("asc");
        }
    }

    function getSortIndicator(key: string) {
        if (sortKey !== key) return "↕";
        return sortDirection === "asc" ? "↑" : "↓";
    }

    return (
        <CheckSignIn>
            <div className="w-fit min-w-full rounded-lg border border-gray-200 shadow-sm">
                <table className="min-w-full divide-y divide-gray-200 bg-white text-left text-sm">
                    <thead className="sticky top-0 z-10 shadow-sm bg-gray-50 font-semibold text-gray-900">
                        <tr>
                            <th scope="col" className="px-6 py-4 cursor-pointer" onClick={() => handleSort("date")}>
                                <div className="flex items-center justify-between">
                                    <span>Date</span>
                                    <span className="text-gray-400">{getSortIndicator("date")}</span>
                                </div>
                            </th>
                            <th scope="col" className="px-6 py-4 cursor-pointer" onClick={() => handleSort("merchantName")}>
                                <div className="flex items-center justify-between">
                                    <span>Merchant</span>
                                    <span className="text-gray-400">{getSortIndicator("merchantName")}</span>
                                </div>
                            </th>
                            <th scope="col" className="px-6 py-4 cursor-pointer" onClick={() => handleSort("amount")}>
                                <div className="flex items-center justify-between">
                                    <span>Amount</span>
                                    <span className="text-gray-400">{getSortIndicator("amount")}</span>
                                </div>
                            </th>
                            <th scope="col" className="px-6 py-4 cursor-pointer" onClick={() => handleSort("originalDescription")}>
                                <div className="flex items-center justify-between">
                                    <span>Description</span>
                                    <span className="text-gray-400">{getSortIndicator("originalDescription")}</span>
                                </div>
                            </th>
                            <th scope="col" className="px-6 py-4 cursor-pointer" onClick={() => handleSort("accountName")}>
                                <div className="flex items-center justify-between">
                                    <span>Account</span>
                                    <span className="text-gray-400">{getSortIndicator("accountName")}</span>
                                </div>
                            </th>
                            <th scope="col" className="px-6 py-4 cursor-pointer" onClick={() => handleSort("category")}>
                                <div className="flex items-center justify-between">
                                    <span>Category</span>
                                    <span className="text-gray-400">{getSortIndicator("category")}</span>
                                </div>
                            </th>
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
                                <td className="whitespace-nowrap px-6 py-4">{getCategoryNameByCode(transaction.category)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <Toast isOpen={isToastOpen} onRequestClose={() => setIsToastOpen(false)} message={toastMessage} />
        </CheckSignIn>
    )
}