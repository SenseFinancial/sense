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
                        { date: '2026-01-01', amount: 2, balance: 2 },
                        { date: '2026-01-02', amount: -3, balance: -1 },
                        { date: '2026-01-03', amount: -3, balance: -4 },
                        { date: '2026-02-02', amount: 4, balance: 0 },
                        { date: '2026-02-03', amount: 9, balance: 9 },
                        { date: '2026-02-04', amount: 9, balance: 18 },
                        { date: '2026-07-03', amount: -2, balance: 16 },
                        { date: '2026-07-04', amount: 4, balance: 12 },
                        { date: '2026-07-04', amount: -8, balance: 8 },
                        { date: '2026-07-06', amount: 4, balance: 16 },
                        { date: '2027-01-06', amount: 4, balance: 20 },
                    ] as Transaction[]
                }
            }
        } as unknown as jest.Mocked<Database>;

        analysisService = new AnalysisService(mockDatabase);
    });

    it('Calculates monthly income, expenses and balances', async () => {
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
});
