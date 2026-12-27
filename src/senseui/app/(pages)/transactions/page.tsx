"use client"
import { useEffect, useState } from "react";
import CheckSignIn from "@/app/component/check-sign-in";
import axios from 'axios';
import authClient from '@/app/auth/auth-client';
import Toast from "@/app/component/toast";
import { Category, getCategoryByCode, getCategoryList } from "@/app/categories";
import Button from "@/app/component/button";
import DateRangePickerInput from "@/app/component/daterangepicker";
import Dropdown from "@/app/component/dropdown";
import DropdownButton from "@/app/component/dropdownbutton";
import PageHeader from "@/app/component/page-header";

type SortDirection = "asc" | "desc";

export default function Transactions() {
    const { data: session } = authClient.useSession();
    const [transactions, setTransactions] = useState<any>([]);
    const [isToastOpen, setIsToastOpen] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [sortKey, setSortKey] = useState("date");
    const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
    const pageSize = 20;
    const [currentPage, setCurrentPage] = useState(1);
    const [pageCount, setPageCount] = useState(0);
    const [totalTransactions, setTotalTransactions] = useState(0);
    const [resetTriggerCount, setResetTriggerCount] = useState(0);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    const allSelected =
        transactions.length > 0 &&
        transactions.every((t: any) => selectedIds.includes(t.id));

    const defaultFilter = {
        description: '',
        merchantName: '',
        accountName: '',
        startDate: '',
        endDate: '',
        minimumAmount: '',
        maximumAmount: '',
        categoryList: [] as string[],
        uncategorized: false
    };
    const [filter, setFilter] = useState({ ...defaultFilter });
    const [tempFilter, setTempFilter] = useState({ ...defaultFilter });

    useEffect(() => {
        async function getTransactions() {
            try {
                const clientId = session?.user.id;
                if (!clientId)
                    return;

                const response = await axios.get(`/api/transactions/get?clientId=${clientId}&sortKey=${sortKey}&sortDirection=${sortDirection}&pageSize=${pageSize}&currentPage=${currentPage}&filter=${JSON.stringify(filter)}`);
                setTransactions(response.data.transactions);
                setPageCount(Math.ceil(response.data.count / pageSize));
                setTotalTransactions(response.data.count);
            } catch (err) {
                setToastMessage('Error getting transactions.');
                setIsToastOpen(true);
            }
        }
        getTransactions();
    }, [session, sortKey, sortDirection, pageSize, currentPage, filter]);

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

        setSelectedIds([]);
    }

    function getSortIndicator(key: string) {
        if (sortKey !== key) return "↕";
        return sortDirection === "asc" ? "↑" : "↓";
    }

    function changeCurrentPage(newCurrentPage: number) {
        if (newCurrentPage < 1)
            setCurrentPage(1);
        else if (newCurrentPage >= pageCount)
            setCurrentPage(pageCount)
        else setCurrentPage(newCurrentPage);

        setSelectedIds([]);
    }

    function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'Enter') {
            event.preventDefault();
            filterTransactions();
        }

        setSelectedIds([]);
    }

    function filterTransactions() {
        setFilter(tempFilter);
        setSelectedIds([]);
    }

    function resetFilter() {
        setFilter(defaultFilter);
        setTempFilter(defaultFilter);
        setResetTriggerCount(resetTriggerCount + 1);
        setSelectedIds([]);
    }

    const getPaginationRange = (currentPage: number, pageCount: number): (number | "...")[] => {
        if (pageCount <= 7) {
            return Array.from({ length: pageCount }, (_, i) => i + 1);
        }

        const pages: (number | "...")[] = [1];
        const start = Math.max(2, currentPage - 1);
        const end = Math.min(pageCount - 1, currentPage + 1);

        if (start > 2) {
            pages.push("...");
        }

        for (let i = start; i <= end; i++) {
            pages.push(i);
        }

        if (end < pageCount - 1) {
            pages.push("...");
        }

        pages.push(pageCount);

        return pages;
    };

    function toggleSelectAll(checked: boolean) {
        if (checked) {
            const pageIds = transactions.map((t: any) => t.id);
            setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
        } else {
            const pageIds = new Set(transactions.map((t: any) => t.id));
            setSelectedIds((prev) => prev.filter((id) => !pageIds.has(id)));
        }
    }

    function toggleSelectRow(id: string, checked: boolean) {
        setSelectedIds((prev) =>
            checked ? [...prev, id] : prev.filter((item) => item !== id)
        );
    }

    async function toggleInclusion() {
        try {
            const clientId = session?.user.id;
            const transactionInclusion = selectedIds.map(
                id => ({
                    transactionId: id,
                    included: !transactions.find((transaction: any) => transaction.id === id)?.includedInCashFlow
                }));
            await axios.post(`/api/transactions/updateInclusion`, { clientId, transactionInclusion });

            setTransactions(transactions.map((transaction: any) =>
                selectedIds.indexOf(transaction.id) >= 0
                    ? { ...transaction, includedInCashFlow: !transaction.includedInCashFlow }
                    : transaction
            ));

            setToastMessage(`${transactionInclusion.length} transactions toggled inclusion.`);
        } catch (err) {
            setToastMessage('Error including or excluding transactions.');
        }
        setIsToastOpen(true);
    }

    const startItem = totalTransactions === 0 ? 0 : (currentPage - 1) * pageSize + 1;
    const endItem = totalTransactions === 0 ? 0 : startItem + transactions.length - 1;

    return (
        <CheckSignIn>
            <PageHeader title="Transactions" subtitle="Manage and view transactions used for analytics." />
            <div className="flex flex-col gap-4 border-b border-gray-200 p-5 sm:items-end sm:justify-between w-full max-w-6xl">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center flex-wrap">
                    <div className="relative">
                        <div className="text-xs text-gray-500">Date</div>
                        <DateRangePickerInput onChange={({ start, end }) => setTempFilter({ ...tempFilter, startDate: start, endDate: end })} resetSignal={resetTriggerCount} />
                    </div>
                    <div className="relative">
                        <div className="text-xs text-gray-500">Merchant</div>
                        <input
                            type="text"
                            placeholder="Search merchant"
                            value={tempFilter.merchantName}
                            onChange={(e) => setTempFilter({ ...tempFilter, merchantName: e.target.value })}
                            onKeyDown={handleKeyDown}
                            className="w-full rounded-md border border-gray-300 bg-gray-50 px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 sm:w-64"
                        />
                    </div>
                    <div className="relative">
                        <div className="text-xs text-gray-500">Amount</div>
                        <div className="flex items-center">
                            <div className="relative">
                                <input
                                    type="text"
                                    className="block w-34 rounded-md border border-gray-300 bg-gray-50 px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    placeholder="Enter minimum"
                                    value={tempFilter.minimumAmount}
                                    onChange={(e) => setTempFilter({ ...tempFilter, minimumAmount: e.target.value })}
                                    onKeyDown={handleKeyDown}
                                />
                            </div>
                            <span className="mx-2 text-body">to</span>
                            <div className="relative">
                                <input
                                    type="text"
                                    className="block w-34 rounded-md border border-gray-300 bg-gray-50 px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    placeholder="Enter maximum"
                                    value={tempFilter.maximumAmount}
                                    onChange={(e) => setTempFilter({ ...tempFilter, maximumAmount: e.target.value })}
                                    onKeyDown={handleKeyDown}
                                />
                            </div>
                        </div>
                    </div>
                    <div className="relative">
                        <div className="text-xs text-gray-500">Description</div>
                        <input
                            type="text"
                            placeholder="Search description"
                            value={tempFilter.description}
                            onChange={(e) => setTempFilter({ ...tempFilter, description: e.target.value })}
                            onKeyDown={handleKeyDown}
                            className="w-full rounded-md border border-gray-300 bg-gray-50 px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 sm:w-64"
                        />
                    </div>
                    <div className="relative">
                        <div className="text-xs text-gray-500">Account</div>
                        <input
                            type="text"
                            placeholder="Search account"
                            value={tempFilter.accountName}
                            onChange={(e) => setTempFilter({ ...tempFilter, accountName: e.target.value })}
                            onKeyDown={handleKeyDown}
                            className="w-full rounded-md border border-gray-300 bg-gray-50 px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 sm:w-48"
                        />
                    </div>
                    <div>
                        <div className="text-xs text-gray-500">Category</div>
                        <Dropdown
                            items={getCategoryList()}
                            getItemKey={(category: Category) => category.code}
                            getItemName={(category: Category) => category.name}
                            selected={tempFilter.categoryList}
                            onItemChange={(category, isSelected) => {
                                setTempFilter({
                                    ...tempFilter, categoryList:
                                        isSelected
                                            ? [...tempFilter.categoryList, category.code]
                                            : tempFilter.categoryList.filter((item) => item !== category.code)
                                })
                            }
                            }
                        />
                    </div>
                    <div>
                        <div className="flex items-center rounded-md border mt-4 h-10 border-gray-300 bg-gray-50 px-3.5 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500">
                            <input
                                id="bordered-checkbox-1"
                                type="checkbox"
                                checked={tempFilter.uncategorized}
                                onChange={(e) => setTempFilter({ ...tempFilter, uncategorized: e.target.checked })}
                                name="bordered-checkbox"
                                className="w-4 h-4 border border-default-medium rounded-xs bg-neutral-secondary-medium focus:ring-2 focus:ring-brand-soft" />
                            <label htmlFor="bordered-checkbox-1" className="select-none w-full py-4 ms-2 text-sm font-medium text-heading">
                                Uncategorized
                            </label>
                        </div>
                    </div>
                </div>
                <div>
                    <Button className="mr-2" onClick={filterTransactions}>Search</Button>
                    <Button onClick={resetFilter}>Reset</Button>
                </div>
            </div>
            <div className="flex flex-col gap-4 border-b border-gray-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                <DropdownButton
                    text="Import Transactions"
                    items={
                        [
                            { text: 'From Plaid', href: '/link-account', key: 'plaid' },
                            { text: 'From CSV', href: '/import-transactions', key: 'csv' }
                        ]
                    }
                />
                <div>
                    <Button onClick={toggleInclusion} aria-describedby="tip-info">Toggle Inclusion</Button>
                    <span id="tip-info" role="tooltip" className="pointer-events-none invisible absolute bottom-full left-1/2 mb-2 z-20 -translate-x-1/2 whitespace-nowrap rounded bg-gray-900 px-2.5 py-1 text-xs text-white opacity-0 transition group-hover:visible group-hover:opacity-100">
                        Toggle the selected transactions inclusion in cashflow calculations. Use to remove transactions you think aren't indicative of your usual cash flow.
                    </span>
                </div>
            </div>
            <div className="w-full rounded-lg border border-gray-200 shadow-sm">
                <table className="table-fixed w-full divide-y divide-gray-200 bg-white text-left text-sm">
                    <thead className="sticky top-0 z-10 shadow-sm bg-gray-50 font-semibold text-gray-900">
                        <tr>
                            <th scope="col" className="w-12">
                                <input
                                    type="checkbox"
                                    aria-label="Select all transactions on this page"
                                    checked={allSelected}
                                    onChange={(e) => toggleSelectAll(e.target.checked)}
                                    className="m-4 h-4 w-4 cursor-pointer rounded-xs border border-gray-300 bg-white text-blue-600 focus:ring-2 focus:ring-blue-500"
                                />
                            </th>
                            <th scope="col" className="w-32 px-6 py-4 cursor-pointer" onClick={() => handleSort("date")}>
                                <div className="flex items-center justify-between">
                                    <span>Date</span>
                                    <span className="text-gray-400">{getSortIndicator("date")}</span>
                                </div>
                            </th>
                            <th scope="col" className="w-44 px-6 py-4 cursor-pointer" onClick={() => handleSort("merchantName")}>
                                <div className="flex items-center justify-between">
                                    <span>Merchant</span>
                                    <span className="text-gray-400">{getSortIndicator("merchantName")}</span>
                                </div>
                            </th>
                            <th scope="col" className="w-32 px-6 py-4 cursor-pointer" onClick={() => handleSort("amount")}>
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
                            <th scope="col" className="w-40 px-6 py-4 cursor-pointer" onClick={() => handleSort("accountName")}>
                                <div className="flex items-center justify-between">
                                    <span>Account</span>
                                    <span className="text-gray-400">{getSortIndicator("accountName")}</span>
                                </div>
                            </th>
                            <th scope="col" className="w-30 px-6 py-4 cursor-pointer" onClick={() => handleSort("includedInCashFlow")}>
                                <div className="flex items-center justify-between">
                                    <span>Included</span>
                                    <span className="text-gray-400">{getSortIndicator("includedInCashFlow")}</span>
                                </div>
                            </th>
                            <th scope="col" className="w-44 px-6 py-4 cursor-pointer" onClick={() => handleSort("category")}>
                                <div className="flex items-center justify-between">
                                    <span>Category</span>
                                    <span className="text-gray-400">{getSortIndicator("category")}</span>
                                </div>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 text-gray-700">
                        {transactions.map((transaction: any) => {
                            const isSelected = selectedIds.includes(transaction.id);
                            return (
                                <tr className={`align-top hover:bg-gray-50 ${isSelected ? "bg-blue-50/50" : ""}`} key={transaction.id}>
                                    <td>
                                        <input
                                            type="checkbox"
                                            aria-label={`Select transaction ${transaction.originalDescription}`}
                                            checked={isSelected}
                                            onChange={(e) => toggleSelectRow(transaction.id, e.target.checked)}
                                            className="m-4 h-4 w-4 cursor-pointer rounded-xs border border-gray-300 bg-white text-blue-600 focus:ring-2 focus:ring-blue-500"
                                        />
                                    </td>
                                    <td className="whitespace-nowrap px-6 py-4">{transaction.date}</td>
                                    <td className="whitespace-nowrap px-6 py-4">{transaction.merchantName}</td>
                                    <td className="whitespace-nowrap px-6 py-4 text-right">{getMoneyFormatter(transaction.currencyCode).format(transaction.amount)}</td>
                                    <td className="px-6 py-4 wrap-break-word">{transaction.originalDescription}</td>
                                    <td className="whitespace-nowrap px-6 py-4">{transaction.accountName}</td>
                                    <td className="whitespace-nowrap px-6 py-4">{transaction.includedInCashFlow ? 'Yes' : 'No'}</td>
                                    <td className="whitespace-nowrap px-6 py-4">{getCategoryNameByCode(transaction.category)}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                <div className="flex flex-col items-center justify-between gap-4 border-t border-gray-200 bg-white px-6 py-3 sm:flex-row">
                    <p className="text-sm text-gray-600">
                        Showing <span className="font-medium text-gray-900">{startItem}</span>{" "}
                        to <span className="font-medium text-gray-900">{endItem}</span>{" "}
                        of <span className="font-medium text-gray-900">{totalTransactions}</span> results
                    </p>

                    <nav aria-label="Table pagination" className="inline-flex -space-x-px rounded-md shadow-xs">
                        <button
                            type="button"
                            className="cursor-pointer rounded-l-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                            onClick={() => changeCurrentPage(currentPage - 1)}
                            disabled={currentPage === 1}
                        >
                            Previous
                        </button>

                        {getPaginationRange(currentPage, pageCount).map((page, index) => {
                            if (page === "...") {
                                return (
                                    <span
                                        key={`ellipsis-${index}`}
                                        className="border border-gray-300 bg-white px-3.5 py-1.5 text-sm font-medium text-gray-500 select-none"
                                    >
                                        ...
                                    </span>
                                );
                            }

                            return currentPage === page ? (
                                <button
                                    key={page}
                                    type="button"
                                    aria-current="page"
                                    className="z-10 border border-indigo-600 bg-indigo-50 px-3.5 py-1.5 text-sm font-semibold text-indigo-600"
                                >
                                    {page}
                                </button>
                            ) : (
                                <button
                                    key={page}
                                    type="button"
                                    className="cursor-pointer border border-gray-300 bg-white px-3.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                    onClick={() => changeCurrentPage(page)}
                                >
                                    {page}
                                </button>
                            );
                        })}

                        <button
                            type="button"
                            className="cursor-pointer rounded-r-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                            onClick={() => changeCurrentPage(currentPage + 1)}
                            disabled={currentPage === pageCount}
                        >
                            Next
                        </button>
                    </nav>
                </div>
            </div>
            <Toast isOpen={isToastOpen} onRequestClose={() => setIsToastOpen(false)} message={toastMessage} />
        </CheckSignIn>
    )
}