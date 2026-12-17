import { parseArgs } from 'node:util';
import { exit } from 'node:process';
import fs from 'node:fs';
import { open } from 'node:fs/promises';

/*
This doesn't handle:
    - headers from the PDF table
    - things in between pages of the PDF table
    - the PDF itself, have to copy text from the PDF into a text file
    - any entry that has both a withdrawal and a deposit in the same entry

You have to manually fix all of these things before putting it through this.
*/

const { values: { input } } = parseArgs({
    options: {
        input: { type: 'string', short: 'e' },
    },
});

if (!input || !fs.existsSync(input)) {
    console.warn(`File ${input} does not exist! (check your current directory)`);
    exit();
}

const parseAmount = (str) => parseFloat(str.replace(/,/g, ''));

let filehandle;
let csvContent = 'date,description,withdrawal,deposit,balance\r\n';
let count = 0;
let previousBalance = null;
let lastLine = null;

const appendEntry = (entry) => {
    const thisBalance = parseAmount(entry.secondNumber);
    if (previousBalance !== null && thisBalance > previousBalance) {
        csvContent += `${entry.date},"${entry.description}",,"${entry.firstNumber}","${entry.secondNumber}"\r\n`;
    } else {
        csvContent += `${entry.date},"${entry.description}","${entry.firstNumber}",,"${entry.secondNumber}"\r\n`;
    }

    previousBalance = thisBalance;
    count++;
};

// Matches: 30Nov2025 Balance forward 38,531.39
const balanceForwardRegex = /^\s*(\d{2}[A-Za-z]{3}\d{4})\s+(Balance forward)\s+(\d[\d.,]*)$/i;
// Matches: 01Dec2025 Preauthorized Payment 1,418.09 40,364.30
const regex = /^\s*(\d{2}[A-Za-z]{3}\d{4})\s+(.*?)\s+(\d[\d.,]*)\s+(\d[\d.,]*)$/;

try {
    filehandle = await open(input, 'r');
    for await (const line of filehandle.readLines()) {
        // Check for opening "Balance forward" line before any transactions are queued
        if (previousBalance === null && !lastLine) {
            const bfMatch = line.match(balanceForwardRegex);
            if (bfMatch) {
                const [, date, description, balance] = bfMatch;
                csvContent += `${date},"${description}",,,"${balance}"\r\n`;
                previousBalance = parseAmount(balance);
                count++;
                continue;
            }
        }

        const match = line.match(regex);
        if (match) {
            if (lastLine) {
                appendEntry(lastLine);
            }
            const [, date, description, firstNumber, secondNumber] = match;
            lastLine = {
                date,
                description,
                firstNumber,
                secondNumber,
            };
        } else if (lastLine && line.trim()) {
            lastLine.description += ` ${line.trim()}`;
        }
    }

    if (lastLine) {
        appendEntry(lastLine);
    }
} finally {
    await filehandle?.close();
}

console.log(`Wrote ${count} entries to output.csv.`);
fs.writeFileSync('output.csv', csvContent, 'utf8');
