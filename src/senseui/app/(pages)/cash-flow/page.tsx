"use client"
import type ApexCharts from "apexcharts";
import { useEffect } from "react";
import CheckSignIn from "@/app/component/check-sign-in";
import authClient from '@/app/auth/auth-client';
import PageHeader from "@/app/component/page-header";

export default function CashFlow() {
    const { data: session } = authClient.useSession();

    useEffect(() => {
        if (!session) return;
        let isCancelled = false;
        let chart: ApexCharts | undefined;

        async function initChart() {
            const el = document.querySelector("#column-chart");
            if (!el) return;

            const ApexChartsLib = (await import("apexcharts")).default;
            if (isCancelled) return;

            el.innerHTML = "";
            chart = new ApexChartsLib(el, {
                chart: { type: "bar", height: 300 },
                series: [{ name: "Sales", data: [12, 19, 8] }]
            });
            chart.render();
        }

        initChart();

        return () => {
            isCancelled = true;
            chart?.destroy();
        };
    }, [session]);

    return (
        <CheckSignIn>
            <PageHeader title="Cash Flow" subtitle="View charts of your business cash flow" />

            <div className="max-w-md mt-4">
                <div id="column-chart"></div>
            </div>
        </CheckSignIn>
    );
}
