import { AnalysisService } from './analysisService';
import { Database } from '../database/database';
import Transaction from '../database/Transaction';

describe('AppController', () => {
    let mockDatabase: jest.Mocked<Database>;
    let analysisService: AnalysisService;

    beforeEach(async () => {
        mockDatabase = {
            getTransactionsForClientId: async (clientId: string) => {
                return {
                    count: 1,
                    transactions: [
                        { date: '2026-01-01', amount: 2, balance: 2, includedInCashFlow: true },
                        { date: '2026-01-02', amount: -3, balance: -1, includedInCashFlow: true },
                        { date: '2026-01-03', amount: -3, balance: -4, includedInCashFlow: true },
                        { date: '2026-02-02', amount: 4, balance: 0, includedInCashFlow: true },
                        { date: '2026-02-03', amount: 9, balance: 9, includedInCashFlow: true },
                        { date: '2026-02-04', amount: 9, balance: 18, includedInCashFlow: true },
                        { date: '2026-07-03', amount: -2, balance: 16, includedInCashFlow: true },
                        { date: '2026-07-04', amount: 4, balance: 12, includedInCashFlow: true },
                        { date: '2026-07-04', amount: -8, balance: 8, includedInCashFlow: true },
                        { date: '2026-07-06', amount: 4, balance: 16, includedInCashFlow: true },
                        { date: '2027-01-06', amount: 4, balance: 20, includedInCashFlow: true },
                    ] as Transaction[]
                }
            }
        } as unknown as jest.Mocked<Database>;

        analysisService = new AnalysisService(mockDatabase);
    });

    it('calculates monthly income, expenses and balances', async () => {
        const clientId = "theclient";
        const cashflow = await analysisService.getCashFlow(clientId);

        expect(cashflow.months).toEqual(
            [
                ['2026-01', { "expenses": -6, "income": 2, endingBalance: -4, startingBalance: 0 }],
                ['2026-02', { "expenses": 0, "income": 22, endingBalance: 18, startingBalance: -4 }],
                ['2026-07', { "expenses": -10, "income": 8, endingBalance: 16, startingBalance: 18 }],
                ['2027-01', { "expenses": 0, "income": 4, endingBalance: 20, startingBalance: 16 }],
            ]);
    });

    it('projects cash flow forward by a year given existing data', async () => {
        const clientId = "theclient";
        const cashflow = await analysisService.projectCashFlow(clientId);

        expect(cashflow.months).toEqual([
            ["2027-01", { "endingBalance": 16, "expenses": -6, "income": 2, "startingBalance": 20 }],
            ["2027-02", { "endingBalance": 38, "expenses": 0, "income": 22, "startingBalance": 16 }],
            ["2027-07", { "endingBalance": 36, "expenses": -10, "income": 8, "startingBalance": 38 }],
            ["2028-01", { "endingBalance": 40, "expenses": 0, "income": 4, "startingBalance": 36 }]
        ]);
    });
});