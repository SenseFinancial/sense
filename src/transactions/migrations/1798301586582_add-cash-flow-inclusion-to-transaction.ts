import { PgType, type ColumnDefinitions, type MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
    pgm.addColumns(
        'transaction',
        {
            'includedInCashFlow': { type: PgType.BOOLEAN, default: true },
            'clientId': { type: PgType.TEXT }
        }
    );

    pgm.sql(`
        UPDATE transaction
        SET "clientId" = entity."clientId"
        FROM account
        JOIN entity ON account."entityId" = entity.id
        WHERE "accountId" = account.id 
            AND transaction."clientId" IS DISTINCT FROM entity."clientId" 
            AND transaction."clientId" IS NULL;
    `);
}

export async function down(pgm: MigrationBuilder): Promise<void> { }
