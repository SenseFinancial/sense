export interface FilterDto {
    description?: string,
    merchantName?: string,
    accountName?: string,
    startDate?: string,
    endDate?: string,
    minimumAmount?: string,
    maximumAmount?: string,
    categoryList?: string[],
    uncategorized?: boolean,
    includedInCashFlow?: boolean
}