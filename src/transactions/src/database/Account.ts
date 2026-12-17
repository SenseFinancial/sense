export default class Account {
    providerAccountId: string;
    entityId: number;
    name: string;
    type: string;
    subtype?: string | null;
    balance: number | null | undefined;
    balanceCurrencyCode?: string | null
}