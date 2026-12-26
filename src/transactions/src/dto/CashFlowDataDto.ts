export class CashFlowDataDto {
    months: MonthEntryDto[];
}

export type MonthEntryDto = [month: string, entry: CashFlowEntryDto];

export class CashFlowEntryDto {
    income: number;
    expenses: number;
    endingBalance: number | undefined | null;
    startingBalance: number | undefined | null;
}