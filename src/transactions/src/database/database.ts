import { Pool } from 'pg';
import { Injectable, OnApplicationShutdown } from '@nestjs/common';
import { Logger } from '../infrastructure/logger';
import { PoolFactory } from './poolFactory';
import { Encryption } from '../infrastructure/encryption';
import { FilterDto } from '../dto/FilterDto';
import Account from './Account';
import Transaction from './Transaction';

type Inclusion = { transactionId: number, included: boolean };

@Injectable()
export class Database implements OnApplicationShutdown {
    pool: Pool;

    constructor(private readonly poolFactory: PoolFactory, private readonly logger: Logger, private readonly encryption: Encryption) {
        this.pool = poolFactory.getPool();
    }

    async onApplicationShutdown(signal?: string) {
        await this.poolFactory.shutdownPool();
    }

    getLatestCursorOrNullForProviderEntityId = async (providerEntityId: string) => {
        const res = await this.pool.query(
            'SELECT "nextCursor" FROM public.entity WHERE "providerEntityId" = $1',
            [providerEntityId]);
        if (res.rowCount === 0) return null;
        return res.rows[0].nextCursor;
    };

    setNextCursorForProviderEntityId = async (providerEntityId: string, nextCursor: string) => {
        await this.pool.query(
            'UPDATE entity SET "nextCursor" = $2 WHERE "providerEntityId" = $1',
            [providerEntityId, nextCursor]
        )
    }

    addOrUpdateEntity = async (providerEntityId: string | null, transactionsUpdateStatus: string, nextCursor: string | null, lastRequestId: string | null, accessToken: string | null, clientId: string) => {
        let encryptedAccessToken = null;
        if (accessToken) {
            const { encrypted, iv, tag } = this.encryption.encrypt(accessToken);
            encryptedAccessToken = `${encrypted}:${iv}:${tag}`;
        }

        const res = await this.pool.query(`SELECT EXISTS(
                SELECT 1 
                FROM entity 
                WHERE "providerEntityId" = $1
            );`, [providerEntityId]);
        if (res.rows[0].exists) {
            const ret = await this.pool.query(
                `UPDATE entity SET
                    "transactionsUpdateStatus" = $2,
                    "nextCursor" = $3,
                    "lastRequestId" = $4,
                    "modifiedAt" = CURRENT_TIMESTAMP,
                    "accessToken" = $5,
                    "clientId" = $6
                WHERE "providerEntityId" = $1
                RETURNING id`,
                [providerEntityId, transactionsUpdateStatus, nextCursor, lastRequestId, encryptedAccessToken, clientId]
            );
            return ret.rows[0].id;
        } else {
            const ret = await this.pool.query(
                'INSERT INTO entity("providerEntityId", "transactionsUpdateStatus", "nextCursor", "lastRequestId", "accessToken", "clientId") VALUES($1, $2, $3, $4, $5, $6) RETURNING id',
                [providerEntityId, transactionsUpdateStatus, nextCursor, lastRequestId, encryptedAccessToken, clientId]);
            return ret.rows[0].id;
        }
    };

    addOrUpdateAccounts = async (entityId: number, accounts: Account[]) => {
        await Promise.all(accounts.map(async (account) => {
            const res = await this.pool.query(`SELECT EXISTS(
                 SELECT 1 
                 FROM account 
                 WHERE "providerAccountId" = $1 AND "entityId" = $2
             );`, [account.providerAccountId, entityId]);

            if (res.rows[0].exists) {
                await this.pool.query(
                    `UPDATE account SET
                        "entityId" = $2,
                        "modifiedAt" = CURRENT_TIMESTAMP,
                        "name" = $3,
                        "type" = $4,
                        "subtype" = $5,
                        "balance" = $6,
                        "balanceCurrencyCode" = $7
                    WHERE "providerAccountId" = $1`,
                    [account.providerAccountId, entityId, account.name, account.type, account.subtype, account.balance, account.balanceCurrencyCode]
                );
            } else {
                await this.pool.query(
                    `INSERT INTO account("providerAccountId", "entityId", "name", "type", "subtype", "balance", "balanceCurrencyCode")
                    VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                    [account.providerAccountId, entityId, account.name, account.type, account.subtype, account.balance, account.balanceCurrencyCode]
                );
            }
        }));
    };

    getAccountIds = async (entityId: string) => {
        const result = await this.pool.query(`SELECT "providerAccountId", id FROM Account WHERE "entityId" = $1`, [entityId]);
        return new Map<string, number>(result.rows.map((row) => [row.providerAccountId, row.id]));
    };

    bulkAddTransactions = async (transactions: Transaction[]) => {
        if (transactions.length === 0) return;

        let insertSql = `INSERT INTO transaction (
            "accountId",
            "providerAccountId",
            "providerTransactionId",
            "amount",
            "currencyCode",
            "date",
            "address",
            "city",
            "region",
            "postalCode",
            "countryCode",
            "merchantName",
            "originalDescription",
            "paymentChannel",
            "type",
            "merchantEntityId",
            "providerPrimaryCategory",
            "providerDetailedCategory",
            "category",
            "balance",
            "clientId"
        ) VALUES `;

        await Promise.all(transactions.map(async transaction => {
            await this.pool.query(
                insertSql + "($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)",
                [
                    transaction.accountId,
                    transaction.providerAccountId,
                    transaction.providerTransactionId,
                    transaction.amount,
                    transaction.currencyCode,
                    transaction.date,
                    transaction.address,
                    transaction.city,
                    transaction.region,
                    transaction.postalCode,
                    transaction.countryCode,
                    transaction.merchantName,
                    transaction.originalDescription,
                    transaction.paymentChannel,
                    transaction.type,
                    transaction.merchantEntityId,
                    transaction.providerPrimaryCategory,
                    transaction.providerDetailedCategory,
                    transaction.category,
                    transaction.balance,
                    transaction.clientId
                ]
            );
        }));
    };

    bulkUpdateTransactions = async (transactions: Transaction[]) => {
        await Promise.all(transactions.map(async transaction => {
            this.pool.query(`UPDATE transaction SET
                    "amount" = $2,
                    "currencyCode" = $3,
                    "date" = $4,
                    "address" = $5,
                    "city" = $6,
                    "region" = $7,
                    "postalCode" = $8,
                    "countryCode" = $9,
                    "merchantName" = $10,
                    "originalDescription" = $11,
                    "paymentChannel" = $12,
                    "type" = $13,
                    "merchantEntityId" = $14,
                    "providerPrimaryCategory" = $15,
                    "providerDetailedCategory" = $16,
                    "category" = $17,
                    "balance" = $18,
                    "clientId" = $19
                WHERE "providerTransactionId" = $1`,
                [
                    transaction.providerTransactionId,
                    transaction.amount,
                    transaction.currencyCode,
                    transaction.date,
                    transaction.address,
                    transaction.city,
                    transaction.region,
                    transaction.postalCode,
                    transaction.countryCode,
                    transaction.merchantName,
                    transaction.originalDescription,
                    transaction.paymentChannel,
                    transaction.type,
                    transaction.merchantEntityId,
                    transaction.providerPrimaryCategory,
                    transaction.providerDetailedCategory,
                    transaction.category,
                    transaction.balance,
                    transaction.clientId
                ]);
        }));
    };

    bulkRemoveTransactions = async (transactions: Transaction[]) => {
        await Promise.all(transactions.map(transaction => {
            this.pool.query(
                'DELETE FROM transaction WHERE "providerTransactionId" = $1 AND "providerAccountId" = $2',
                [transaction.providerTransactionId, transaction.providerAccountId]);
        }));
    };

    getAccessTokenForClientId = async (clientId: string) => {
        const result = await this.pool.query('SELECT "accessToken" FROM "entity" WHERE "clientId" = $1', [clientId]);
        if (result.rowCount === 0)
            return null;

        const accessTokenPieces = result.rows[0].accessToken.split(':');
        return this.encryption.decrypt(accessTokenPieces[0], accessTokenPieces[1], accessTokenPieces[2]);
    }

    getProviderEntityIdForClientId = async (clientId: string) => {
        const result = await this.pool.query('SELECT "providerEntityId" FROM "entity" WHERE "clientId" = $1', [clientId]);
        if (result.rowCount === 0)
            return null;

        return result.rows[0].providerEntityId;
    }

    getTransactionsForClientId = async (clientId: string, sortKey?: string, sortDirection?: string, pageSize?: number, currentPage?: number, filter?: FilterDto) => {
        const allowedColumns = ['date', 'merchantName', 'amount', 'originalDescription', 'accountName', 'category'];
        const allowedDirections = ['ASC', 'DESC', 'asc', 'desc'];

        const column = allowedColumns.includes(sortKey ?? '') ? sortKey : 'date';
        const direction = allowedDirections.includes(sortDirection ?? '')
            ? sortDirection?.toUpperCase()
            : 'DESC';

        let offset = null;
        if (pageSize && currentPage)
            offset = pageSize * (currentPage - 1);

        const conditions: string[] = [];
        const values: any[] = [clientId];

        if (filter?.description) {
            values.push(`%${filter.description}%`);
            conditions.push(`"originalDescription" ILIKE $${values.length}`);
        }
        if (filter?.merchantName) {
            values.push(`%${filter.merchantName}%`);
            conditions.push(`"merchantName" ILIKE $${values.length}`);
        }
        if (filter?.accountName) {
            values.push(`%${filter.accountName}%`);
            conditions.push(`"accountName" ILIKE $${values.length}`);
        }
        if (filter?.startDate && filter.endDate) {
            values.push(`%${filter.startDate}%`);
            values.push(`%${filter.endDate}%`);
            conditions.push(`"date" BETWEEN $${values.length - 1} AND $${values.length}`);
        }
        if (filter?.minimumAmount) {
            values.push(filter.minimumAmount);
            conditions.push(`"amount" >= $${values.length}`);
        }
        if (filter?.maximumAmount) {
            values.push(filter.maximumAmount);
            conditions.push(`"amount" <= $${values.length}`);
        }
        if (filter?.categoryList && filter.categoryList.length > 0) {
            const categoryConditions: string[] = []
            filter.categoryList.forEach(categoryCode => {
                values.push(categoryCode);
                categoryConditions.push(`"category" = $${values.length}`);
            });
            conditions.push(categoryConditions.join(' OR '));
        }
        if (filter?.uncategorized) {
            conditions.push("category IS NULL")
        }

        const whereClause = conditions.length > 0 ? (' AND ' + conditions.join(' AND ')) : '';

        let transactionsQuery = `SELECT public.transaction.id, public.transaction."createdAt", public.transaction."modifiedAt", 
	            "accountId", public.transaction."providerAccountId", "providerTransactionId", amount, 
	            "currencyCode", date, address, city, region, "postalCode", "countryCode", "merchantName", 
	            "originalDescription", "paymentChannel", public.transaction.type, "merchantEntityId", 
	            category, public.transaction.balance, "includedInCashFlow",
	            name as "accountName", public.account.type as "accountType", public.account.subtype as "accountSubtype"
            FROM public.transaction
            INNER JOIN public.account on public.transaction."accountId" = public.account.id
            WHERE public.transaction."clientId" = $1 ${whereClause}
            ORDER BY "${column}" ${direction}`;

        if (offset !== null)
            transactionsQuery += ` OFFSET ${offset} LIMIT ${pageSize}`;

        const countQuery = `
            SELECT COUNT(*) 
            FROM public.transaction 
            WHERE public.transaction."clientId" = $1 ${whereClause}`;

        const result = await this.pool.query(transactionsQuery, values);
        const count = await this.pool.query(countQuery, values);
        return { transactions: result.rows, count: parseInt(count.rows[0].count) };
    }

    updateInclusion = async (clientId: string, inclusions: Inclusion[]) => {
        if (inclusions.length === 0) return;

        const transactionIds = inclusions.map((item) => item.transactionId);
        const includedStates = inclusions.map((item) => item.included);

        const query = `
            UPDATE public.transaction
            SET "includedInCashFlow" = data.included
            FROM (
                SELECT 
                    UNNEST($1::int[]) AS transaction_id,
                    UNNEST($2::boolean[]) AS included
            ) AS data
            WHERE id = data.transaction_id AND transaction."clientId" = $3
        `;

        await this.pool.query(query, [transactionIds, includedStates, clientId]);
    }
}