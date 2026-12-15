import { Pool } from 'pg';
import { Injectable, OnApplicationShutdown } from '@nestjs/common';
import { Transaction as PlaidTransaction, AccountBase as PlaidAccount, RemovedTransaction } from 'plaid';
import { Logger } from '../infrastructure/logger';
import { PoolFactory } from './poolFactory';
import { Encryption } from '../infrastructure/encryption';
import FilterDto from '../dto/FilterDto';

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

    addOrUpdateEntity = async (providerEntityId: string, transactionsUpdateStatus: string, nextCursor: string | null, lastRequestId: string | null, accessToken: string, clientId: string) => {
        const { encrypted, iv, tag } = this.encryption.encrypt(accessToken);
        const encryptedAccessToken = `${encrypted}:${iv}:${tag}`;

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

    addOrUpdateAccounts = async (entityId: number, accounts: PlaidAccount[]) => {
        await Promise.all(accounts.map(async (account) => {
            const res = await this.pool.query(`SELECT EXISTS(
                 SELECT 1 
                 FROM account 
                 WHERE "providerAccountId" = $1
             );`, [account.account_id]);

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
                    [account.account_id, entityId, account.name, account.type, account.subtype, account.balances?.current, account.balances?.iso_currency_code]
                );
            } else {
                await this.pool.query(
                    `INSERT INTO account("providerAccountId", "entityId", "name", "type", "subtype", "balance", "balanceCurrencyCode")
                    VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                    [account.account_id, entityId, account.name, account.type, account.subtype, account.balances?.current, account.balances?.iso_currency_code]
                );
            }
        }));
    };

    bulkAddTransactions = async (transactions: PlaidTransaction[]) => {
        if (transactions.length === 0) return;

        let accountMapSql = 'SELECT id, "providerAccountId" FROM Account WHERE ';
        let count = 1;
        const providerAccountIds: string[] = [];
        let prefix = '';
        transactions.forEach(transaction => {
            accountMapSql += `${prefix} "providerAccountId" = \$${count} `
            count++;
            providerAccountIds.push(transaction.account_id);
            prefix = ' OR ';
        });

        const accountMapResult = await this.pool.query(accountMapSql, providerAccountIds);
        const accountMap: Record<string, number> = {};
        accountMapResult.rows.forEach(row => {
            accountMap[row.providerAccountId] = row.id;
        });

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
            "providerDetailedCategory"
        ) VALUES `;

        await Promise.all(transactions.map(async transaction => {
            await this.pool.query(
                insertSql + "($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)",
                [
                    accountMap[transaction.account_id],
                    transaction.account_id,
                    transaction.transaction_id,
                    transaction.amount,
                    transaction.iso_currency_code,
                    transaction.date,
                    transaction.location?.address,
                    transaction.location?.city,
                    transaction.location?.region,
                    transaction.location?.postal_code,
                    transaction.location?.country,
                    transaction.merchant_name,
                    transaction.original_description,
                    transaction.payment_channel,
                    transaction.transaction_code,
                    transaction.merchant_entity_id,
                    transaction.personal_finance_category?.primary,
                    transaction.personal_finance_category?.detailed
                ]
            );
        }));
    };

    bulkUpdateTransactions = async (transactions: PlaidTransaction[]) => {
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
                    "providerDetailedCategory" = $16
                WHERE "providerTransactionId" = $1`,
                [
                    transaction.transaction_id,
                    transaction.amount,
                    transaction.iso_currency_code,
                    transaction.date,
                    transaction.location?.address,
                    transaction.location?.city,
                    transaction.location?.region,
                    transaction.location?.postal_code,
                    transaction.location?.country,
                    transaction.merchant_name,
                    transaction.original_description,
                    transaction.payment_channel,
                    transaction.transaction_code,
                    transaction.merchant_entity_id,
                    transaction.personal_finance_category?.primary,
                    transaction.personal_finance_category?.detailed
                ]);
        }));
    };

    bulkRemoveTransactions = async (transactions: RemovedTransaction[]) => {
        await Promise.all(transactions.map(transaction => {
            this.pool.query(
                'DELETE FROM transaction WHERE "providerTransactionId" = $1 AND "providerAccountId" = $2',
                [transaction.transaction_id, transaction.account_id]);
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

    getTransactionsForClientId = async (clientId: string, sortKey: string, sortDirection: string, pageSize: number, currentPage: number, filter: FilterDto) => {
        const allowedColumns = ['date', 'merchantName', 'amount', 'originalDescription', 'accountName', 'category'];
        const allowedDirections = ['ASC', 'DESC', 'asc', 'desc'];

        const column = allowedColumns.includes(sortKey) ? sortKey : 'date';
        const direction = allowedDirections.includes(sortDirection)
            ? sortDirection.toUpperCase()
            : 'DESC';
        const offset = pageSize * (currentPage - 1);

        const conditions: string[] = [];
        const values: any[] = [clientId];

        if (filter.description) {
            values.push(`%${filter.description}%`);
            conditions.push(`"originalDescription" ILIKE $${values.length}`);
        }
        if (filter.merchantName) {
            values.push(`%${filter.merchantName}%`);
            conditions.push(`"merchantName" ILIKE $${values.length}`);
        }
        if (filter.accountName) {
            values.push(`%${filter.accountName}%`);
            conditions.push(`"accountName" ILIKE $${values.length}`);
        }
        if (filter.startDate && filter.endDate) {
            values.push(`%${filter.startDate}%`);
            values.push(`%${filter.endDate}%`);
            conditions.push(`"date" BETWEEN $${values.length - 1} AND $${values.length}`);
        }
        if (filter.minimumAmount) {
            values.push(filter.minimumAmount);
            conditions.push(`"amount" >= $${values.length}`);
        }
        if (filter.maximumAmount) {
            values.push(filter.maximumAmount);
            conditions.push(`"amount" <= $${values.length}`);
        }
        if (filter.categoryList && filter.categoryList.length > 0) {
            const categoryConditions: string[] = []
            filter.categoryList.forEach(categoryCode => {
                values.push(categoryCode);
                categoryConditions.push(`"category" = $${values.length}`);
            });
            conditions.push(categoryConditions.join(' OR '));
        }
        if (filter.uncategorized) {
            conditions.push("category IS NULL")
        }

        const whereClause = conditions.length > 0 ? (' AND ' + conditions.join(' AND ')) : '';

        const transactionsQuery = `SELECT public.transaction.id, public.transaction."createdAt", public.transaction."modifiedAt", 
	            "accountId", public.transaction."providerAccountId", "providerTransactionId", amount, 
	            "currencyCode", date, address, city, region, "postalCode", "countryCode", "merchantName", 
	            "originalDescription", "paymentChannel", public.transaction.type, "merchantEntityId", 
	            category,
	            name as "accountName", public.account.type as "accountType", public.account.subtype as "accountSubtype"
            FROM public.transaction
            INNER JOIN public.account on public.transaction."accountId" = public.account.id
            INNER JOIN public.entity on public.account."entityId" = public.entity.id
            WHERE public.entity."clientId" = $1 ${whereClause}
            ORDER BY "${column}" ${direction}
            OFFSET ${offset} LIMIT ${pageSize}`;

        const countQuery = `
            SELECT COUNT(*) 
            FROM public.transaction 
            INNER JOIN public.account on public.transaction."accountId" = public.account.id
            INNER JOIN public.entity on public.account."entityId" = public.entity.id
            WHERE public.entity."clientId" = $1 ${whereClause}`;

        const result = await this.pool.query(transactionsQuery, values);
        const count = await this.pool.query(countQuery, values);
        return { transactions: result.rows, count: parseInt(count.rows[0].count) };
    }

    addCategoryToTransaction = async (transactionId: string, category: string) => {
        await this.pool.query(
            `UPDATE public.transaction SET category = $2 WHERE "providerTransactionId" = $1`,
            [transactionId, category]
        );
    }
}