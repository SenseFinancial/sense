import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';
import { returnNullIfAuthorized } from '@/app/auth/utils';
import { generateTransactionsJwt } from '@/app/auth/jwt';

export async function GET(req: NextRequest) {
    const auth = await returnNullIfAuthorized();
    if (auth) return auth;

    try {
        const clientId = req.nextUrl.searchParams.get('clientId');
        const sortKey = req.nextUrl.searchParams.get('sortKey');
        const sortDirection = req.nextUrl.searchParams.get('sortDirection');
        const pageSize = req.nextUrl.searchParams.get('pageSize');
        const currentPage = req.nextUrl.searchParams.get('currentPage');
        const filter = req.nextUrl.searchParams.get('filter');
        const jwt = await generateTransactionsJwt();
        const { data } = await axios.get(
            `${process.env.TRANSACTIONS_ADDRESS}/getTransactions?clientId=${clientId}&sortKey=${sortKey}&sortDirection=${sortDirection}&pageSize=${pageSize}&currentPage=${currentPage}&filter=${filter}`,
            {
                headers: {
                    Authorization: `Bearer ${jwt}`
                }
            }
        );

        return NextResponse.json(data, { status: 200 });
    } catch (error) {
        if (axios.isAxiosError(error)) {
            if (error.response)
                console.log(`Error: ${error.response.data.statusCode} ${error.response.data.error} ${error.response.data.message}.`);
            else
                console.log(`Error: ${error.code} ${error.message}.`);
        } else {
            console.log(error);
        }

        return NextResponse.json({ error: 'Error generating link token.' }, { status: 500 });
    }
}