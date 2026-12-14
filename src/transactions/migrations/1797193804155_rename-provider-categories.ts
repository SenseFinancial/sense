import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
    pgm.renameColumn('transaction', 'primaryCategory', 'providerPrimaryCategory');
    pgm.renameColumn('transaction', 'detailedCategory', 'providerDetailedCategory');
}

export async function down(pgm: MigrationBuilder): Promise<void> { }
