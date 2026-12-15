export function getCategoryByCode(code: string): Category | undefined {
    return CATEGORIES_MAP.get(code);
}

export function getCategoryList(): Category[] {
    return categoryList; // built at startup so we aren't building it all the time
}

export type Category = {
    code: string;
    description: string;
    name: string;
    type: "Income" | "Expenses" | "Transfer";
};

const CATEGORIES_MAP = new Map<string, Category>([
    ["PRODUCT_OR_SERVICE_SALE", {
        code: "PRODUCT_OR_SERVICE_SALE",
        description: "Income from selling your product or service",
        name: "Product or Service Sale",
        type: "Income"
    }],
    ["LOAN", {
        code: "LOAN",
        description: "Income from receiving a loan",
        name: "Loan",
        type: "Income"
    }],
    ["OWNER_CONTRIBUTION", {
        code: "OWNER_CONTRIBUTION",
        description: "Income from the owner adding money to the business",
        name: "Owner Contribution",
        type: "Income"
    }],
    ["OTHER_INCOME", {
        code: "OTHER_INCOME",
        description: "Any other kind of income",
        name: "Other Income",
        type: "Income"
    }],
    ["RAW_MATERIAL", {
        code: "RAW_MATERIAL",
        description: "Purchasing raw material for your product",
        name: "Raw Material",
        type: "Expenses"
    }],
    ["DIRECT_LABOUR", {
        code: "DIRECT_LABOUR",
        description: "Purchasing labour to make your product",
        name: "Direct Labour",
        type: "Expenses"
    }],
    ["MANUFACTURING_SUPPLY", {
        code: "MANUFACTURING_SUPPLY",
        description: "Purchasing supplies needed in the manufacturing of your product",
        name: "Manufacturing Supply",
        type: "Expenses"
    }],
    ["SHIPPING_COST", {
        code: "SHIPPING_COST",
        description: "Purchasing shipping for your product",
        name: "Shipping Cost",
        type: "Expenses"
    }],
    ["SALARY_OR_WAGE", {
        code: "SALARY_OR_WAGE",
        description: "Providing salary to your employees",
        name: "Salary or Wage",
        type: "Expenses"
    }],
    ["SOFTWARE_OR_SUBSCRIPTION", {
        code: "SOFTWARE_OR_SUBSCRIPTION",
        description: "Purchasing software or a software subscription",
        name: "Software or Subscription",
        type: "Expenses"
    }],
    ["TRANSPORTATION", {
        code: "TRANSPORTATION",
        description: "Purchasing transportation - car, gas, bike, scooter, etc",
        name: "Transportation",
        type: "Expenses"
    }],
    ["TELEPHONE", {
        code: "TELEPHONE",
        description: "Paying telephone bill",
        name: "Telephone",
        type: "Expenses"
    }],
    ["INTERNET", {
        code: "INTERNET",
        description: "Paying internet or cable bill",
        name: "Internet",
        type: "Expenses"
    }],
    ["SECURITY", {
        code: "SECURITY",
        description: "Paying security",
        name: "Security",
        type: "Expenses"
    }],
    ["WATER", {
        code: "WATER",
        description: "Paying water bill",
        name: "Water",
        type: "Expenses"
    }],
    ["LICENSE_OR_PERMIT", {
        code: "LICENSE_OR_PERMIT",
        description: "Purchasing a license or permit",
        name: "License or Permit",
        type: "Expenses"
    }],
    ["MAINTENANCE_OR_REPAIR", {
        code: "MAINTENANCE_OR_REPAIR",
        description: "Paying for maintence or repair",
        name: "Maintenance or Repair",
        type: "Expenses"
    }],
    ["RENT_OR_LEASE_PAYMENT", {
        code: "RENT_OR_LEASE_PAYMENT",
        description: "Paying for rent or lease",
        name: "Rent or Lease Payment",
        type: "Expenses"
    }],
    ["GAS_AND_ELECTRICITY", {
        code: "GAS_AND_ELECTRICITY",
        description: "Paying gas or electricity bill",
        name: "Gas and Electricity",
        type: "Expenses"
    }],
    ["OTHER_UTILITY", {
        code: "OTHER_UTILITY",
        description: "Paying other miscellaneous utilities",
        name: "Other Utility",
        type: "Expenses"
    }],
    ["MARKETING_OR_ADVERTISING", {
        code: "MARKETING_OR_ADVERTISING",
        description: "Paying for marketing or advertising",
        name: "Marketing or Advertising",
        type: "Expenses"
    }],
    ["PROFESSIONAL_SERVICE", {
        code: "PROFESSIONAL_SERVICE",
        description: "Paying for a professional service, like a lawyer ",
        name: "Professional Service",
        type: "Expenses"
    }],
    ["EQUIPMENT_PURCHASE", {
        code: "EQUIPMENT_PURCHASE",
        description: "Purchasing new equipment",
        name: "Equipment Purchase",
        type: "Expenses"
    }],
    ["BUILDING_IMPROVEMENT", {
        code: "BUILDING_IMPROVEMENT",
        description: "Paying for an improvement to your building",
        name: "Building Improvement",
        type: "Expenses"
    }],
    ["INCOME_TAX", {
        code: "INCOME_TAX",
        description: "Paying income tax",
        name: "Income Tax",
        type: "Expenses"
    }],
    ["SALES_TAX", {
        code: "SALES_TAX",
        description: "Paying sales tax",
        name: "Sales Tax",
        type: "Expenses"
    }],
    ["PAYROLL_TAX", {
        code: "PAYROLL_TAX",
        description: "Paying payroll tax",
        name: "Payroll Tax",
        type: "Expenses"
    }],
    ["PROPERTY_TAX", {
        code: "PROPERTY_TAX",
        description: "Paying property tax",
        name: "Property Tax",
        type: "Expenses"
    }],
    ["INTEREST_PAYMENT", {
        code: "INTEREST_PAYMENT",
        description: "Interest payment",
        name: "Interest Payment",
        type: "Expenses"
    }],
    ["MEDICAL", {
        code: "MEDICAL",
        description: "Paying for a medical expense",
        name: "Medical",
        type: "Expenses"
    }],
    ["PRINCIPAL_REPAYMENT", {
        code: "PRINCIPAL_REPAYMENT",
        description: "Paying down the principal of a loan",
        name: "Principal Repayment",
        type: "Expenses"
    }],
    ["TRAVEL", {
        code: "TRAVEL",
        description: "Purchasing travel - hotels, flights, etc.",
        name: "Travel",
        type: "Expenses"
    }],
    ["INSURANCE", {
        code: "INSURANCE",
        description: "Purchasing insurance",
        name: "Insurance",
        type: "Expenses"
    }],
    ["OFFICE_SUPPLIES", {
        code: "OFFICE_SUPPLIES",
        description: "Purchasing office supplies",
        name: "Office Supplies",
        type: "Expenses"
    }],
    ["MEAL_OR_ENTERTAINMENT", {
        code: "MEAL_OR_ENTERTAINMENT",
        description: "Purchasing meals or entertainment",
        name: "Meal or Entertainment",
        type: "Expenses"
    }],
    ["BANK_FEES", {
        code: "BANK_FEES",
        description: "Paying bank fees",
        name: "Bank Fees",
        type: "Expenses"
    }],
    ["OWNER_DRAWINGS", {
        code: "OWNER_DRAWINGS",
        description: "Owner is withdrawing money from the business.",
        name: "Owner Drawings",
        type: "Expenses"
    }],
    ["CONTINUING_EDUCATION", {
        code: "CONTINUING_EDUCATION",
        description: "Purchasing education",
        name: "Continuing Education",
        type: "Expenses"
    }],
    ["CHARITABLE_CONTRIBUTION", {
        code: "CHARITABLE_CONTRIBUTION",
        description: "Giving a charitable contribution",
        name: "Charitable Contribution",
        type: "Expenses"
    }],
    ["OTHER", {
        code: "OTHER",
        description: "Other",
        name: "Other",
        type: "Expenses"
    }],
    ["TRANSFER", {
        code: "TRANSFER",
        description: "Transfer",
        name: "Transfer",
        type: "Transfer"
    }]
]);

const categoryList: Category[] = createCategoryList();

function createCategoryList() {
    return Array.from(CATEGORIES_MAP.values()).sort((a, b) => a.name.localeCompare(b.name));
}