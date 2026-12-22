"use client"
import type ApexCharts from "apexcharts";
import { useEffect, useState } from "react";
import CheckSignIn from "@/app/component/check-sign-in";
import authClient from '@/app/auth/auth-client';
import PageHeader from "@/app/component/page-header";
import axios from "axios";
import Toast from "@/app/component/toast";

export default function CashFlow() {
    const { data: session } = authClient.useSession();
    const [monthsData, setMonthsData] = useState<any | undefined>(undefined);
    const [incomeData, setIncomeData] = useState<any | undefined>(undefined);
    const [expensesData, setExpensesData] = useState<any | undefined>(undefined);
    const [endingBalanceData, setEndingBalanceData] = useState<any | undefined>(undefined);
    const [netData, setNetData] = useState<any | undefined>(undefined);
    const [startingBalanceData, setStartingBalanceData] = useState<any | undefined>(undefined);
    const [isToastOpen, setIsToastOpen] = useState(false);
    const [toastMessage, setToastMessage] = useState('');

    const currencyFormatter = new Intl.NumberFormat('en-CA', {
        style: 'currency',
        currency: 'CAD',
        maximumFractionDigits: 2,
    });

    useEffect(() => {
        async function getCashFlowData() {
            try {
                const clientId = session?.user.id;
                if (!clientId)
                    return;

                const response = await axios.get(`/api/transactions/getCashFlow?clientId=${clientId}`);
                const sortedData = response.data.months.toSorted(([keyA]: [string, any], [keyB]: [string, any]) => keyA.localeCompare(keyB));
                const sortedTransactionsData = sortedData.map(([_, obj]: [string, any]) => obj);

                setMonthsData(sortedData.map(([key, obj]: [string, any]) => key));
                setIncomeData(sortedTransactionsData.map((data: any) => data.income));
                setExpensesData(sortedTransactionsData.map((data: any) => data.expenses));
                setEndingBalanceData(sortedTransactionsData.map((data: any) => data.endingBalance));
                setStartingBalanceData(sortedTransactionsData.map((data: any) => data.startingBalance));
                setNetData(sortedTransactionsData.map((data: any) => data.income + data.expenses));
            } catch (err) {
                setToastMessage('Error getting transactions.');
            }
        }
        getCashFlowData();
    }, [session]);

    useEffect(() => {
        if (!incomeData && !expensesData && !monthsData) return;

        let isCancelled = false;
        let chart: ApexCharts | undefined;

        async function initChart() {
            const el = document.querySelector("#column-chart");
            if (!el) return;

            const ApexChartsLib = (await import("apexcharts")).default;
            if (isCancelled) return;

            el.innerHTML = "";

            chart = new ApexChartsLib(el, {
                chart: { type: "bar", height: 300, stacked: true },
                stroke: {
                    width: [0, 0, 3, 3],
                    curve: 'smooth',
                },
                plotOptions: {
                    bar: {
                        dataLabels: {
                            position: 'top',
                        },
                    },
                },
                series: [
                    { name: "Income", type: 'column', data: incomeData },
                    { name: "Expenses", type: 'column', data: expensesData },
                    { name: "Net", type: 'line', data: netData },
                    { name: "Ending Balance", type: 'line', data: endingBalanceData },
                ],
                xaxis: {
                    categories: monthsData,
                },
                yaxis: [
                    {
                        title: { text: 'Dollars' },
                        decimalsInFloat: 0
                    },
                ],
                dataLabels: {
                    enabled: true,
                    enabledOnSeries: [0, 1],
                    style: {
                        colors: ['#666666'],
                    },
                    formatter: (val: number) => {
                        return currencyFormatter.format(val);
                    },
                },
                tooltip: {
                    shared: true,
                    intersect: false,
                    custom: ({ series, dataPointIndex, w }: { series: number[][], dataPointIndex: number, w: any }) => {
                        const month = w.globals.labels[dataPointIndex];
                        const colours = w.globals.colors;
                        const income = currencyFormatter.format(series[0][dataPointIndex]);
                        const expenses = currencyFormatter.format(series[1][dataPointIndex]);
                        const net = currencyFormatter.format(series[2][dataPointIndex]);
                        const endingBalance = currencyFormatter.format(series[3][dataPointIndex]);
                        const startingBalance = currencyFormatter.format(startingBalanceData[dataPointIndex]);

                        return `
                            <div style="padding: 8px">
                                <div style="font-weight: 600;">${month}</div>
                                <table>
                                    <tbody>
                                        <tr><td><span style="color: ${colours[0]};">●</span> Starting Balance:</td><td style="text-align:right"><strong>${startingBalance}</strong></td></tr>
                                        <tr><td><span style="color: ${colours[0]};">●</span> Income:</td><td style="text-align:right"><strong>${income}</strong></td></tr>
                                        <tr><td><span style="color: ${colours[1]};">●</span> Expenses:</td><td style="text-align:right"><strong>${expenses}</strong></td></div>
                                        <tr><td><span style="color: ${colours[2]};">●</span> Net:</td><td style="text-align:right"><strong>${net}</strong></td></tr>
                                        <tr><td><span style="color: ${colours[3]};">●</span> Ending Balance:</td><td style="text-align:right"><strong>${endingBalance}</strong></td></tr>
                                    </tbody>
                                </table>
                            </div>    
                        `;
                    },
                }
            });
            chart.render();
        }

        initChart();

        return () => {
            isCancelled = true;
            chart?.destroy();
        };
    }, [incomeData, expensesData]);

    return (
        <CheckSignIn>
            <PageHeader title="Cash Flow" subtitle="View charts of your business cash flow" />

            <div className="p-4">
                <div id="column-chart"></div>
            </div>
            <Toast isOpen={isToastOpen} onRequestClose={() => setIsToastOpen(false)} message={toastMessage} />
        </CheckSignIn>
    );
}
