export class CashFlowDataDto {
    months: (string | CashFlowEntryDto)[][];
}

export class CashFlowEntryDto {
    income: number;
    expenses: number;
    endingBalance: number | undefined | null;
    startingBalance: number | undefined | null;
}