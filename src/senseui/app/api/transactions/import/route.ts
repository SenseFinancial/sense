import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import Papa, { ParseResult } from 'papaparse';
import { generateTransactionsJwt } from "@/app/auth/jwt";
import { returnNullIfAuthorized } from "@/app/auth/utils";

const MAX_SIZE_BYTES = 30 * 1024 * 1024; // 30MB

interface ParsedTransaction {
    date: string;
    description: string;
    withdrawal: number;
    deposit: number;
    balance: number;
}

export async function POST(request: NextRequest) {
    const auth = await returnNullIfAuthorized();
    if (auth) return auth;

    try {
        const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
        if (contentType !== 'multipart/form-data' && contentType !== 'application/x-www-form-urlencoded')
            return NextResponse.json({ error: 'Technical problem importing file' }, { status: 415 });

        const formData = await request.formData();
        const file = formData.get("file");

        if (!file || !(file instanceof File))
            return NextResponse.json({ error: "No valid file received" }, { status: 400 });

        if (file.size > MAX_SIZE_BYTES)
            return NextResponse.json({ error: "File exceeds the 30MB limit" }, { status: 413 });

        const csvContent = await file.text();

        const { data, errors, meta }: ParseResult<ParsedTransaction> = Papa.parse<ParsedTransaction>(csvContent, {
            header: true,
            dynamicTyping: true,
            skipEmptyLines: true,
        });

        const fatalErrors = errors.filter((err) => [
            'MissingQuotes',
            'InvalidQuotes',
            'TooManyFields',
            'TooFewFields',
        ].includes(err.code));
        if (fatalErrors && fatalErrors.length) {
            return NextResponse.json({ error: fatalErrors.map(error => error.message).join(', ') }, { status: 400 });
        }

        if (data.length === 0) {
            return NextResponse.json({ error: 'No transactions in file' }, { status: 400 });
        }

        const actualHeaders = meta.fields ?? [];
        const missingHeaders = ['date', 'description', 'withdrawal', 'deposit', 'balance'].filter(
            (header) => !actualHeaders.includes(header)
        );
        if (missingHeaders.length > 0) {
            return NextResponse.json({ error: `Missing required columns: ${missingHeaders.join(', ')}` }, { status: 400 });
        }

        function getAmount(withdrawal: number, deposit: number): number {
            if (withdrawal) {
                if (withdrawal < 0) return withdrawal;
                else return withdrawal * -1;
            }

            if (deposit) {
                return deposit;
            }

            return 0;
        }

        const transactions = data.map(row => ({
            date: row.date,
            description: row.description,
            balance: row.balance,
            amount: getAmount(row.withdrawal, row.deposit)

        }));

        const clientId = request.nextUrl.searchParams.get('clientId');
        const jwt = await generateTransactionsJwt();
        await axios.post(
            `${process.env.TRANSACTIONS_ADDRESS}/addTransactions`, { clientId, transactions },
            {
                headers: {
                    Authorization: `Bearer ${jwt}`
                }
            }
        );

        return NextResponse.json({ count: data.length });
    } catch (error) {
        if (axios.isAxiosError(error)) {
            if (error.response)
                console.log(`Error: ${error.response.data.statusCode} ${error.response.data.error} ${error.response.data.message}.`);
            else
                console.log(`Error: ${error.code} ${error.message}.`);
        } else {
            console.log(error);
        }

        return NextResponse.json({ error: 'Error importing transactions from file.' }, { status: 500 });
    }
}
