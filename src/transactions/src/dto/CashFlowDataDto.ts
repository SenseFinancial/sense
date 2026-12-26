export interface CashFlowDataDto {
    months: MonthEntryDto[];
}

export type MonthEntryDto = [month: string, entry: CashFlowEntryDto];

export interface CashFlowEntryDto {
    income: number;
    expenses: number;
    endingBalance: number | undefined | null;
    startingBalance: number | undefined | null;
}