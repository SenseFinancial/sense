import { createServer, type Server } from 'http';
import request from 'supertest';
import { NextResponse, NextRequest } from 'next/server';
import { testAuth } from "./auth.test-instance";
import type { TestHelpers } from "better-auth/plugins";
import { headers } from 'next/headers';

// Mock BetterAuth object so it doesn't go to the database
jest.mock("../../app/auth/auth", () => {
    const { testAuth } = jest.requireActual("./auth.test-instance");
    return { auth: testAuth };
});

// Ensure this test thinks it is running in a server (for 'server-only' constraint)
jest.mock("server-only", () => {
    return {
        // mock server-only module
    };
});

// Mock Next.js headers because of reasons
jest.mock('next/headers', () => ({
    headers: jest.fn(),
}));

// Mock our database singleton so it doesn't try to use Pool
jest.mock('../../app/auth/authDatabase', () => (
    {
        getInstance() {
            return {
                getPool: () => { },
                removeTwoFactorForUserId: () => { }
            }
        }
    }
));

// Mock so we don't try to generate JWTs with no data
jest.mock('@/app/auth/jwt', () => (
    { generateTransactionsJwt: () => Promise.resolve('jwt') }
));

// Mock so we don't try to call outside
jest.mock('axios');

describe('Test error conditions of /api/transactions/import', () => {
    let test: TestHelpers;
    let server: Server;
    let testHeaders: Headers;

    beforeAll(async () => {
        const { POST } = jest.requireActual(`../../app/api/transactions/import/route`);
        server = createTestServer(POST);

        const ctx = await testAuth.$context;
        test = ctx.test;

        // Authentication of this endpoint is tested in authentiocation spec
        const user = test.createUser({ email: "jest@example.com", name: "Jest User" });
        await test.saveUser(user);
        testHeaders = await test.getAuthHeaders({ userId: user.id });
        jest.mocked(headers).mockResolvedValue(testHeaders);
    });

    it('fails if missing required columns', async () => {
        const response = await request(server)
            .post('/api/transactions/import')
            .attach('file', Buffer.from('id,name\n1,Alice\n2,Bob', 'utf-8'), 'test.csv')
            .expect(400);
        expect(response.body.error).toEqual('Missing required columns: date, description, withdrawal, deposit, balance');
    });

    it('fails if missing required columns', async () => {
        const response = await request(server)
            .post('/api/transactions/import')
            .field('file', 'some-value')
            .expect(400);
        expect(response.body.error).toEqual('No valid file received');
    });

    it('fails if file exceeds maximum allowed size', async () => {
        const tinyFile = new File(['id,name\n1,Alice'], 'large.csv', { type: 'text/csv' });

        // Override the read-only `size` getter to report 31 MB (e.g., 31 * 1024 * 1024)
        Object.defineProperty(tinyFile, 'size', {
            value: 31 * 1024 * 1024,
        });

        const mockFormData = new FormData();
        mockFormData.set('file', tinyFile);

        const formDataSpy = jest
            .spyOn(NextRequest.prototype, 'formData')
            .mockResolvedValueOnce(mockFormData);

        const response = await request(server)
            .post('/api/transactions/import')
            .attach('file', Buffer.from('a'), 'large.csv')
            .expect(413);

        expect(response.body.error).toEqual('File exceeds the 30MB limit');

        formDataSpy.mockRestore();
    });

    it('fails on MissingQuotes', async () => {
        // Unclosed quote before EOF
        const malformedCsv = [
            'date,description,withdrawal,deposit,balance',
            '2026-01-01,"Coffee Shop,5.00,,100.00',
        ].join('\n');

        const response = await request(server)
            .post('/api/transactions/import')
            .attach('file', Buffer.from(malformedCsv, 'utf-8'), 'missing-quotes.csv')
            .expect(400);

        expect(response.body.error).toContain('Quoted field unterminated');
    });

    it('fails on InvalidQuotes', async () => {
        // Stray quote inside a quoted field without being doubled ("")
        const malformedCsv = [
            'date,description,withdrawal,deposit,balance',
            '2026-01-01,"Joe"s Diner",12.50,,87.50',
        ].join('\n');

        const response = await request(server)
            .post('/api/transactions/import')
            .attach('file', Buffer.from(malformedCsv, 'utf-8'), 'invalid-quotes.csv')
            .expect(400);

        expect(response.body.error).toContain('Trailing quote on quoted field is malformed');
    });

    it('fails on TooManyFields', async () => {
        // 5 headers, but 6 values in the row
        const malformedCsv = [
            'date,description,withdrawal,deposit,balance',
            '2026-01-01,Grocery Store,45.00,,42.50,EXTRA_FIELD',
        ].join('\n');

        const response = await request(server)
            .post('/api/transactions/import')
            .attach('file', Buffer.from(malformedCsv, 'utf-8'), 'too-many-fields.csv')
            .expect(400);

        expect(response.body.error).toContain('Too many fields');
    });

    it('fails on TooFewFields', async () => {
        // 5 headers, but only 3 values in the row
        const malformedCsv = [
            'date,description,withdrawal,deposit,balance',
            '2026-01-01,Payroll Deposit,500.00',
        ].join('\n');

        const response = await request(server)
            .post('/api/transactions/import')
            .attach('file', Buffer.from(malformedCsv, 'utf-8'), 'too-few-fields.csv')
            .expect(400);

        expect(response.body.error).toContain('Too few fields');
    });

    it('fails on no transactions in file', async () => {
        const malformedCsv = [
            'date,description,withdrawal,deposit,balance',
        ].join('\n');

        const response = await request(server)
            .post('/api/transactions/import')
            .attach('file', Buffer.from(malformedCsv, 'utf-8'), 'no-transactions.csv')
            .expect(400);

        expect(response.body.error).toContain('No transactions in file');
    });

    it('successfully calls server to import transactions', async () => {
        // 5 headers, but 6 values in the row
        const goodCsv = [
            'date,description,withdrawal,deposit,balance',
            '2026-01-01,Grocery Store,45.00,,42.50',
        ].join('\n');

        const response = await request(server)
            .post('/api/transactions/import')
            .attach('file', Buffer.from(goodCsv, 'utf-8'), 'yay.csv')
            .expect(200);

        expect(response.body.error).toEqual(undefined);
    });
});

// Helper to wrap App Router handlers for Supertest
function createTestServer(handler: (req: NextRequest) => Promise<NextResponse>) {
    return createServer(async (req, res) => {
        const url = `http://${req.headers.host || 'localhost'}${req.url}`;

        // Read body if present
        const buffers = [];
        for await (const chunk of req) {
            buffers.push(chunk);
        }
        const body = buffers.length > 0 ? Buffer.concat(buffers) : undefined;

        // Convert Node request to Web Request
        const webReq = new NextRequest(url, {
            method: req.method,
            headers: req.headers as HeadersInit,
            body: req.method !== 'GET' && req.method !== 'HEAD' ? body : undefined,
        });

        // Execute Next.js route handler
        const webRes = await handler(webReq);

        // Send Web Response back through Node ServerResponse
        res.statusCode = webRes.status;
        webRes.headers.forEach((value, key) => res.setHeader(key, value));
        const resText = await webRes.text();
        res.end(resText);
    });
}