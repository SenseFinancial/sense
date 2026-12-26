import { Injectable } from '@nestjs/common';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat.js';
import { Database } from '../database/database';
import { TransactionDto } from '../dto/AddTransactionsDto';
import { FilterDto } from '../dto/FilterDto';
import TransactionsUpdateStatus from '../transactionsUpdateStatus';
import Account from '../database/Account';
import Transaction from '../database/Transaction';

type Inclusion = { transactionId: number, included: boolean };

@Injectable()
export class TransactionsService {
    constructor(
        private readonly database: Database
    ) {
        dayjs.extend(customParseFormat);
    }

    addEntity = async (clientId: string, accessToken: string, providerEntityId: string) => {
        await this.database.addOrUpdateEntity(providerEntityId, 'NO_UPDATE_REQUESTED', null, null, accessToken, clientId);
    };

    getTransactionsForClientId = async (clientId: string, sortKey: string, sortDirection: string, pageSize: number, currentPage: number, filter: FilterDto) => {
        return await this.database.getTransactionsForClientId(clientId, sortKey, sortDirection, pageSize, currentPage, filter);
    };

    private normalizeStrictDate = (input: string) => {
        const ACCEPTED_FORMATS = [
            'YYYY-MM-DD',
            'DD/MM/YYYY',
            'MM-DD-YYYY',
            'MMM D, YYYY',
            'D MMM YYYY'
        ];
        const parsed = dayjs(input.trim(), ACCEPTED_FORMATS, true);

        if (!parsed.isValid()) {
            throw new Error(`Unrecognized date format: ${input}`);
        }

        return parsed.format('YYYY-MM-DD');
    }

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
            date: this.normalizeStrictDate(transaction.date),
            originalDescription: transaction.description,
            balance: transaction.balance,
            currencyCode: transaction.currencyCode || 'CAD',
            clientId: clientId
        }));
        await this.database.bulkAddTransactions(insertTransactions);
    };

    updateInclusion = async (clientId: string, inclusions: Inclusion[]) => {
        await this.database.updateInclusion(clientId, inclusions);
    }
}