export class AddTransactionsDto {
    clientId: string;
    transactions: TransactionDto[]
}

export class TransactionDto {
    date: string;
    description: string;
    amount: string;
    balance: string;
}