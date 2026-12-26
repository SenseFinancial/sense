export interface AddTransactionsDto {
    clientId: string;
    transactions: TransactionDto[]
}

export interface TransactionDto {
    date: string;
    description: string | null | undefined;
    amount: number;
    balance: number | null | undefined;
    currencyCode: string | undefined;
}