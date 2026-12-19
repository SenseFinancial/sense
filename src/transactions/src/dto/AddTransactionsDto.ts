export class AddTransactionsDto {
    clientId: string;
    transactions: TransactionDto[]
}

export class TransactionDto {
    date: string;
    description: string | null | undefined;
    amount: number;
    balance: number | null | undefined;
    currencyCode: string;
}