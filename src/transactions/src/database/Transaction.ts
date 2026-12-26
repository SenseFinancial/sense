export default class Transaction {
    accountId?: number | undefined; // shouldn't be allowed to be undefined but challenging to deal with in the .map
    providerAccountId: string;
    providerTransactionId?: string;
    amount?: number;
    currencyCode?: string | null;
    date?: string;
    address?: string | null;
    city?: string | null;
    region?: string | null;
    postalCode?: string | null;
    countryCode?: string | null;
    merchantName?: string | null | undefined;
    originalDescription?: string | null | undefined;
    paymentChannel?: string;
    type?: string | null;
    merchantEntityId?: string | null | undefined;
    providerPrimaryCategory?: string | undefined;
    providerDetailedCategory?: string | undefined;
    category?: string | undefined;
    balance?: number | null | undefined;
    clientId?: string;
    includedInCashFlow?: boolean;
}