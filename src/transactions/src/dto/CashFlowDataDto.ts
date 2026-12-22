export class CashFlowDataDto {
    months: (number | CashFlowEntryDto)[][];
}

export class CashFlowEntryDto {
    income: number;
    expenses: number;
    endingBalance: number | undefined | null;
    startingBalance: number | undefined | null;
}