export interface UpdateInclusionDto {
    clientId: string;
    transactionInclusion: TransactionInclusionDto[];
}

export interface TransactionInclusionDto {
    transactionId: number;
    included: boolean;
}