"use client"
import type ApexCharts from "apexcharts";
import { useEffect, useState } from "react";
import CheckSignIn from "@/app/component/check-sign-in";
import authClient from '@/app/auth/auth-client';
import PageHeader from "@/app/component/page-header";
import axios from "axios";
import Toast from "@/app/component/toast";
import Button from "@/app/component/button";

interface ChartData {
    income: number[],
    expenses: number[],
    net: number[],
    endingBalances: number[],
    startingBalances: number[],
    projectedIncome: number[],
    projectedExpenses: number[],
    projectedNet: number[],
    projectedStartingBalances: number[],
    projectedEndingBalances: number[],
}

export default function CashFlow() {
    const { data: session } = authClient.useSession();
    const [historicalData, setHistoricalData] = useState<any>(undefined);
    const [projectedData, setProjectedData] = useState<any>(undefined);
    const [isToastOpen, setIsToastOpen] = useState(false);
    const [toastMessage, setToastMessage] = useState('');

    const currencyFormatter = new Intl.NumberFormat('en-CA', {
        style: 'currency',
        currency: 'CAD',
        maximumFractionDigits: 2,
    });

    function createCompleteData(): ChartData {
        const projectedNulls = Array(projectedData?.length ?? 0).fill(null);
        const historicalNulls = Array(historicalData?.length ?? 0).fill(null);

        return {
            income: [...historicalData.map(([key, data]: [string, any]) => data.income), ...projectedNulls],
            expenses: [...historicalData.map(([key, data]: [string, any]) => data.expenses), ...projectedNulls],
            net: [...historicalData.map(([key, data]: [string, any]) => data.income + data.expenses), ...projectedNulls],
            startingBalances: [...historicalData.map(([key, data]: [string, any]) => data.startingBalance), ...projectedNulls],
            endingBalances: [...historicalData.map(([key, data]: [string, any]) => data.endingBalance), ...projectedNulls],
            projectedIncome: [...historicalNulls, ...(projectedData ?? []).map(([key, data]: [string, any]) => data.income)],
            projectedExpenses: [...historicalNulls, ...(projectedData ?? []).map(([key, data]: [string, any]) => data.expenses)],
            projectedNet: [...historicalNulls, ...(projectedData ?? []).map(([key, data]: [string, any]) => data.income + data.expenses)],
            projectedStartingBalances: [...historicalNulls, ...(projectedData ?? []).map(([key, data]: [string, any]) => data.startingBalance)],
            projectedEndingBalances: [...historicalNulls, ...(projectedData ?? []).map(([key, data]: [string, any]) => data.endingBalance)]
        } as ChartData
    }

    function createMonthsData() {
        return [...historicalData ?? [], ...projectedData ?? []].map(([key, obj]: [string, any]) => key);
    }

    useEffect(() => {
        async function getCashFlowData() {
            try {
                const clientId = session?.user.id;
                if (!clientId)
                    return;

                const response = await axios.get(`/api/transactions/getCashFlow?clientId=${clientId}`);
                const sortedData = response.data.months.toSorted(([keyA]: [string, any], [keyB]: [string, any]) => keyA.localeCompare(keyB));
                setHistoricalData(sortedData);
            } catch (err) {
                setToastMessage('Error getting transactions.');
            }
        }
        getCashFlowData();
    }, [session]);

    useEffect(() => {
        if (!historicalData) return;

        let isCancelled = false;
        let chart: ApexCharts | undefined;

        async function initChart() {
            const el = document.querySelector("#column-chart");
            if (!el) return;

            const ApexChartsLib = (await import("apexcharts")).default;
            if (isCancelled) return;

            el.innerHTML = "";

            const completeData = createCompleteData();
            const monthsData = createMonthsData();

            chart = new ApexChartsLib(el, {
                chart: { type: "bar", height: 300, stacked: true },
                stroke: {
                    width: [0, 0, 3, 3, 0, 0, 3, 3],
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
                    { name: "Income", type: 'column', data: completeData?.income },
                    { name: "Expenses", type: 'column', data: completeData?.expenses },
                    { name: "Net", type: 'line', data: completeData?.net },
                    { name: "Ending Balance", type: 'line', data: completeData?.endingBalances },
                    { name: "Projected Income", type: 'column', data: completeData?.projectedIncome },
                    { name: "Projected Expenses", type: 'column', data: completeData?.projectedExpenses },
                    { name: "Projected Net", type: 'line', data: completeData?.projectedNet },
                    { name: "Projected End Balance", type: 'line', data: completeData?.projectedEndingBalances }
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
                    enabledOnSeries: [0, 1, 4, 5],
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
                        const income = currencyFormatter.format(series[0][dataPointIndex] ?? series[4][dataPointIndex]);
                        const expenses = currencyFormatter.format(series[1][dataPointIndex] ?? series[5][dataPointIndex]);
                        const net = currencyFormatter.format(series[2][dataPointIndex] ?? series[6][dataPointIndex]);
                        const endingBalance = currencyFormatter.format(series[3][dataPointIndex] ?? series[7][dataPointIndex]);
                        const startingBalance = currencyFormatter.format((completeData?.startingBalances[dataPointIndex] ?? completeData?.projectedStartingBalances[dataPointIndex]) ?? 0);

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
    }, [projectedData, historicalData]);

    async function projectCashFlow() {
        const clientId = session?.user.id;
        const response = await axios.get(`/api/transactions/projectCashFlow?clientId=${clientId}`);
        const sortedData = response.data.months.toSorted(([keyA]: [string, any], [keyB]: [string, any]) => keyA.localeCompare(keyB));
        setProjectedData(sortedData);
    }

    return (
        <CheckSignIn>
            <PageHeader title="Cash Flow" subtitle="View charts of your business cash flow" />

            <div className="p-4">
                <div id="column-chart"></div>
            </div>
            <div>
                <Button onClick={projectCashFlow}>Project...</Button>
            </div>
            <Toast isOpen={isToastOpen} onRequestClose={() => setIsToastOpen(false)} message={toastMessage} />
        </CheckSignIn>
    );
}
