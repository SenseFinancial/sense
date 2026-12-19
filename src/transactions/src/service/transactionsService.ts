import { Injectable } from '@nestjs/common';
import { Database } from '../database/database';
import { Logger } from '../infrastructure/logger';
import { TransactionDto } from '../dto/AddTransactionsDto';
import FilterDto from '../dto/FilterDto';
import TransactionsUpdateStatus from '../transactionsUpdateStatus';
import Account from '../database/Account';
import Transaction from '../database/Transaction';

@Injectable()
export class TransactionsService {
    constructor(
        private readonly database: Database,
        private readonly logger: Logger,
    ) {
    }

    addEntity = async (clientId: string, accessToken: string, providerEntityId: string) => {
        await this.database.addOrUpdateEntity(providerEntityId, 'NO_UPDATE_REQUESTED', null, null, accessToken, clientId);
    };

    getTransactionsForClientId = async (clientId: string, sortKey: string, sortDirection: string, pageSize: number, currentPage: number, filter: FilterDto) => {
        return await this.database.getTransactionsForClientId(clientId, sortKey, sortDirection, pageSize, currentPage, filter);
    };

    addTransactions = async (clientId: string, transactions: TransactionDto[]) => {
        if (transactions.length === 0)
            return;

        transactions.sort((transactionA, transactionB) => new Date(transactionB.date).getTime() - new Date(transactionA.date).getTime());
        const entityId = await this.database.addOrUpdateEntity(null, TransactionsUpdateStatus[TransactionsUpdateStatus.NoUpdateRequested], null, null, null, clientId);
        const providerAccountId = "Imported";
        const account: Account[] = [{
            entityId: entityId,
            name: "Imported",
            type: "Imported",
            balance: transactions[0].balance,
            providerAccountId: providerAccountId
        }];
        await this.database.addOrUpdateAccounts(entityId, account);

        const accountIds = await this.database.getAccountIds(entityId);
        const insertTransactions = transactions.map((transaction): Transaction => ({
            accountId: accountIds.get(providerAccountId),
            providerAccountId: providerAccountId,
            amount: transaction.amount,
            date: transaction.date,
            originalDescription: transaction.description,
            balance: transaction.balance,
            currencyCode: transaction.currencyCode || 'CAD'
        }));
        await this.database.bulkAddTransactions(insertTransactions);
    };
}