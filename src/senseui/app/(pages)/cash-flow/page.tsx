"use client"
import ApexCharts from "apexcharts";
import { useEffect, useRef, useState } from "react";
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
    const [isProjecting, setIsProjecting] = useState(false);
    const chartRef = useRef<ApexCharts | null>(null);

    const currencyFormatter = new Intl.NumberFormat('en-CA', {
        style: 'currency',
        currency: 'CAD',
        maximumFractionDigits: 2,
    });

    function createCompleteData(): ChartData {
        const projectedZeros = Array(projectedData?.length ?? 0).fill(0);
        const historicalZeros = Array(historicalData?.length ?? 0).fill(0);

        const lastHistoricalEntry = historicalData?.[historicalData.length - 1]?.[1];
        const hasProjections = (projectedData?.length ?? 0) > 0 && Boolean(lastHistoricalEntry);

        const lineBridgePrefix = hasProjections
            ? Array(Math.max(0, historicalData.length - 1)).fill(null)
            : Array(historicalData?.length ?? 0).fill(null);

        const lastHistoricalNet = hasProjections
            ? [lastHistoricalEntry.income + lastHistoricalEntry.expenses]
            : [];

        const lastHistoricalEndingBalance = hasProjections
            ? [lastHistoricalEntry.endingBalance]
            : [];

        return {
            income: [...historicalData.map(([, data]: [string, any]) => data.income), ...projectedZeros],
            expenses: [...historicalData.map(([, data]: [string, any]) => data.expenses), ...projectedZeros],
            net: [...historicalData.map(([, data]: [string, any]) => data.income + data.expenses), ...Array(projectedData?.length ?? 0).fill(null)],
            startingBalances: [...historicalData.map(([, data]: [string, any]) => data.startingBalance), ...Array(projectedData?.length ?? 0).fill(null)],
            endingBalances: [...historicalData.map(([, data]: [string, any]) => data.endingBalance), ...Array(projectedData?.length ?? 0).fill(null)],

            projectedIncome: [...historicalZeros, ...(projectedData ?? []).map(([, data]: [string, any]) => data.income)],
            projectedExpenses: [...historicalZeros, ...(projectedData ?? []).map(([, data]: [string, any]) => data.expenses)],

            projectedNet: [
                ...lineBridgePrefix,
                ...lastHistoricalNet,
                ...(projectedData ?? []).map(([, data]: [string, any]) => data.income + data.expenses),
            ],
            projectedStartingBalances: [...Array(historicalData?.length ?? 0).fill(null), ...(projectedData ?? []).map(([, data]: [string, any]) => data.startingBalance)],
            projectedEndingBalances: [
                ...lineBridgePrefix,
                ...lastHistoricalEndingBalance,
                ...(projectedData ?? []).map(([, data]: [string, any]) => data.endingBalance),
            ],
        };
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
            const el = document.querySelector("#cash-flow-chart");
            if (!el) return;

            const ApexChartsLib = (await import("apexcharts")).default;
            if (isCancelled) return;

            el.innerHTML = "";

            const completeData = createCompleteData();
            const monthsData = createMonthsData();
            const firstProjectedMonth = projectedData?.[0]?.[0];

            chart = new ApexChartsLib(el, {
                chart: {
                    type: "bar",
                    height: 300,
                    stacked: true,
                    events: {
                        mounted: (chartContext: any) => {
                            chartRef.current = chartContext;

                            if (!isProjecting) {
                                chartContext.hideSeries("Projected Income");
                                chartContext.hideSeries("Projected Expenses");
                                chartContext.hideSeries("Projected Net");
                                chartContext.hideSeries("Projected End Balance");
                            }
                        },
                    },
                },
                stroke: {
                    width: [0, 0, 0, 0, 3, 3, 3, 3],
                    curve: 'smooth',
                    // Solid lines for actuals (0), dashed lines for Projected Net & Projected End Balance (6)
                    dashArray: [0, 0, 0, 0, 0, 0, 6, 6],
                },
                plotOptions: {
                    bar: {
                        dataLabels: {
                            position: 'top',
                        },
                    },
                },
                annotations: firstProjectedMonth
                    ? {
                        position: 'back',
                        xaxis: [
                            {
                                x: firstProjectedMonth,
                                borderColor: '#94a3b8',
                                strokeDashArray: 4,
                                label: {
                                    text: 'Projected',
                                    borderColor: '#cbd5e1',
                                    style: {
                                        color: '#475569',
                                        background: '#f1f5f9',
                                        fontSize: '11px',
                                        fontWeight: 600,
                                    },
                                },
                            },
                        ],
                    }
                    : undefined,
                series: [
                    { name: "Income", type: 'column', data: completeData?.income },
                    { name: "Expenses", type: 'column', data: completeData?.expenses },
                    { name: "Projected Income", type: 'column', data: completeData?.projectedIncome },
                    { name: "Projected Expenses", type: 'column', data: completeData?.projectedExpenses },
                    { name: "Net", type: 'line', data: completeData?.net },
                    { name: "Ending Balance", type: 'line', data: completeData?.endingBalances },
                    { name: "Projected Net", type: 'line', data: completeData?.projectedNet },
                    { name: "Projected End Balance", type: 'line', data: completeData?.projectedEndingBalances }
                ],
                xaxis: {
                    categories: monthsData,
                },
                yaxis: {
                    title: { text: 'Dollars' },
                    decimalsInFloat: 0
                },
                colors: [
                    '#2563eb', '#10b981', '#f59e0b', '#ec4899', // Actuals: vivid Blue, Emerald, Amber, Pink
                    '#93c5fd', '#6ee7b7', '#f59e0b', '#ec4899', // Projections: soft pastel Blue/Emerald bars, vivid Amber/Pink dashed lines
                ],
                fill: {
                    opacity: 1,
                },
                dataLabels: {
                    enabled: true,
                    enabledOnSeries: [0, 1, 2, 3],
                    style: {
                        colors: ['#666666'],
                    },
                    formatter: (val: number) => {
                        if (!val) return '';
                        return currencyFormatter.format(val);
                    },
                },
                tooltip: {
                    shared: true,
                    intersect: false,
                    custom: ({ series, dataPointIndex, w }: { series: number[][], dataPointIndex: number, w: any }) => {
                        const month = w.globals.labels[dataPointIndex];
                        const colours = w.globals.colors;
                        const income = currencyFormatter.format(series[0][dataPointIndex] || series[2][dataPointIndex] || 0);
                        const expenses = currencyFormatter.format(series[1][dataPointIndex] || series[3][dataPointIndex] || 0);
                        const net = currencyFormatter.format(series[4][dataPointIndex] ?? series[6][dataPointIndex]);
                        const endingBalance = currencyFormatter.format(series[5][dataPointIndex] ?? series[7][dataPointIndex]);
                        const startingBalance = currencyFormatter.format((completeData?.startingBalances[dataPointIndex] ?? completeData?.projectedStartingBalances[dataPointIndex]) ?? 0);
                        const isProjMonth = dataPointIndex >= (historicalData?.length ?? 0);
                        const offset = isProjMonth ? 2 : 0;

                        return `
                            <div style="padding: 8px">
                                <div style="font-weight: 600;">
                                    ${month} ${isProjMonth ? '<span style="font-size: 11px; color: #64748b; font-weight: 500;">(Projected)</span>' : ''}
                                </div>
                                <table>
                                    <tbody>
                                        <tr><td><span style="color: ${colours[0 + offset]};">●</span> Starting Balance:</td><td style="text-align:right"><strong>${startingBalance}</strong></td></tr>
                                        <tr><td><span style="color: ${colours[0 + offset]};">●</span> Income:</td><td style="text-align:right"><strong>${income}</strong></td></tr>
                                        <tr><td><span style="color: ${colours[1 + offset]};">●</span> Expenses:</td><td style="text-align:right"><strong>${expenses}</strong></td></tr>
                                        <tr><td><span style="color: ${colours[4 + offset]};">●</span> Net:</td><td style="text-align:right"><strong>${net}</strong></td></tr>
                                        <tr><td><span style="color: ${colours[5 + offset]};">●</span> Ending Balance:</td><td style="text-align:right"><strong>${endingBalance}</strong></td></tr>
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
            chartRef.current = null;
        };
    }, [projectedData, historicalData, isProjecting]);

    async function projectCashFlow() {
        const clientId = session?.user.id;
        const response = await axios.get(`/api/transactions/projectCashFlow?clientId=${clientId}`);
        const sortedData = response.data.months.toSorted(([keyA]: [string, any], [keyB]: [string, any]) => keyA.localeCompare(keyB));
        setProjectedData(sortedData);
        setIsProjecting(true);
    }

    function removeProjection() {
        setProjectedData(undefined);
        setIsProjecting(false);
    }

    return (
        <CheckSignIn>
            <PageHeader title="Cash Flow" subtitle="View charts of your business cash flow" />

            <div className={`p-4 ${isProjecting
                ? ''
                : '[&_.apexcharts-legend-series:nth-child(3)]:hidden! [&_.apexcharts-legend-series:nth-child(4)]:hidden! [&_.apexcharts-legend-series:nth-child(7)]:hidden! [&_.apexcharts-legend-series:nth-child(8)]:hidden!'
                }`}>
                <div id="cash-flow-chart"></div>
            </div>
            <div>
                {isProjecting
                    ? (<Button onClick={removeProjection}>Remove Projection</Button>)
                    : (<Button onClick={projectCashFlow}>Project...</Button>)
                }
            </div>
            <Toast isOpen={isToastOpen} onRequestClose={() => setIsToastOpen(false)} message={toastMessage} />
        </CheckSignIn>
    );
}
