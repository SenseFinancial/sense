import { Injectable } from '@nestjs/common';
import { Database } from '../database/database';
import Transaction from '../database/Transaction';
import { CashFlowDataDto, CashFlowEntryDto, MonthEntryDto } from '../dto/CashFlowDataDto';
import dayjs from 'dayjs';
import { FilterDto } from '../dto/FilterDto';

@Injectable()
export class AnalysisService {
  constructor(
    private readonly database: Database
  ) {
  }

  private toNum(val: number | string | null | undefined): number | null {
    if (val === null || val === undefined || val === '') return null;
    const n = Number(val);
    return Number.isNaN(n) ? null : n;
  }

  private sortTransactionsChronologically<T extends Transaction>(
    transactions: readonly T[]
  ): T[] {
    const validTxs: T[] = [];
    const incompleteTxs: T[] = [];

    for (const tx of transactions) {
      if (typeof tx.date === 'string' && this.toNum(tx.amount) !== null) {
        validTxs.push(tx);
      } else {
        incompleteTxs.push(tx);
      }
    }

    const groupedByDate = validTxs.reduce<Record<string, T[]>>((acc, tx) => {
      const dateKey = tx.date!;
      (acc[dateKey] ??= []).push(tx);
      return acc;
    }, {});

    const sortedDates = Object.keys(groupedByDate).sort();
    const sortedResult: T[] = [];
    let runningBalance: number | null = null;

    const isEqual = (a: number, b: number): boolean => Math.abs(a - b) < 0.005;

    for (const date of sortedDates) {
      const dayTxs = [...(groupedByDate[date] ?? [])];
      if (dayTxs.length === 0) continue;

      if (runningBalance === null) {
        const firstIndex = dayTxs.findIndex((candidate, candidateIdx) => {
          const bal = this.toNum(candidate.balance);
          const amt = this.toNum(candidate.amount);
          if (bal === null || amt === null) return false;

          const impliedStart = bal - amt;
          return !dayTxs.some((other, otherIdx) => {
            const otherBal = this.toNum(other.balance);
            return (
              candidateIdx !== otherIdx &&
              otherBal !== null &&
              isEqual(otherBal, impliedStart)
            );
          });
        });

        const [firstTx] = dayTxs.splice(firstIndex === -1 ? 0 : firstIndex, 1);
        if (firstTx) {
          sortedResult.push(firstTx);
          runningBalance = this.toNum(firstTx.balance);
        }
      }

      while (dayTxs.length > 0) {
        let nextIndex = -1;

        if (runningBalance !== null) {
          const currentBalance = runningBalance;
          nextIndex = dayTxs.findIndex((tx) => {
            const bal = this.toNum(tx.balance);
            const amt = this.toNum(tx.amount);
            return bal !== null && amt !== null && isEqual(currentBalance + amt, bal);
          });
        }

        if (nextIndex === -1) {
          nextIndex = 0;
        }

        const [nextTx] = dayTxs.splice(nextIndex, 1);
        if (nextTx) {
          sortedResult.push(nextTx);
          const nextBal = this.toNum(nextTx.balance);
          const nextAmt = this.toNum(nextTx.amount);
          if (nextBal !== null) {
            runningBalance = nextBal;
          } else if (runningBalance !== null && nextAmt !== null) {
            runningBalance += nextAmt;
          }
        }
      }
    }

    return [...sortedResult, ...incompleteTxs];
  }

  private getYearAndMonth(transaction: Transaction) {
    const pieces = transaction.date?.split('-');
    if (!pieces)
      return "0-0";

    return pieces[0] + '-' + pieces[1];
  }

  private roundToDecimal(num: number, decimals = 2) {
    const factor = 10 ** decimals;
    return Math.round((num + Number.EPSILON) * factor) / factor;
  }

  private createCashFlowEntry(transactions: Transaction[] | undefined): CashFlowEntryDto {
    if (!transactions)
      return { income: 0, expenses: 0, endingBalance: 0, startingBalance: 0 };

    const sortedAsc = this.sortTransactionsChronologically(transactions);
    const onlyIncludedTransactions = sortedAsc.filter(transaction => transaction.includedInCashFlow);

    const cashFlowEntry = onlyIncludedTransactions?.reduce((acc, transaction) => {
      if (transaction.amount && transaction.amount < 0)
        return { income: acc.income, expenses: acc.expenses + Number(transaction.amount) };
      if (transaction.amount && transaction.amount > 0)
        return { income: acc.income + Number(transaction.amount), expenses: acc.expenses };
      return acc;
    }, { income: 0, expenses: 0 });

    const cashFlowMonths = { income: this.roundToDecimal(cashFlowEntry?.income || 0), expenses: this.roundToDecimal(cashFlowEntry?.expenses || 0) };
    const firstItem = sortedAsc[0];
    const lastItem = sortedAsc.at(-1);

    return {
      ...cashFlowMonths,
      endingBalance: this.roundToDecimal(Number(lastItem?.balance ?? 0)),
      startingBalance: this.roundToDecimal(
        Number((firstItem?.balance ?? 0) - (firstItem?.amount ?? 0))
      )
    };
  }

  async getCashFlow(clientId: string): Promise<CashFlowDataDto> {
    const transactions = await this.database.getTransactionsForClientId(clientId);
    const byMonthAndYear = Object.groupBy(transactions.transactions, (transaction: Transaction) => this.getYearAndMonth(transaction));
    const months = Object.entries(byMonthAndYear).map(([monthAndYear, transactions]) => [monthAndYear, this.createCashFlowEntry(transactions)] as MonthEntryDto);
    const monthsWithIncomeOrExpenses = months.filter(([byMonthAndYear, cashFlowEntry]) => cashFlowEntry.income || cashFlowEntry.expenses);

    return { months: monthsWithIncomeOrExpenses };
  }

  async projectCashFlow(clientId: string): Promise<CashFlowDataDto> {
    const cashflow = await this.getCashFlow(clientId);
    const sortedMonths = cashflow.months.toSorted(([keyA], [keyB]) => keyA.localeCompare(keyB))
    if (!sortedMonths || !sortedMonths.length)
      throw new Error(`No last month able to be calculated for data for client ${clientId}.`);

    const lastMonth = sortedMonths.at(-1);
    if (!lastMonth)
      throw new Error(`No last month able to be calculated for data for client ${clientId}.`);

    const [lastMonthName, lastMonthData] = lastMonth;
    let rollingBalance = lastMonthData.endingBalance || 0;

    return {
      months: sortedMonths.map(([month, data]) => {
        let rollingMonth = dayjs(month).add(1, 'year').format('YYYY-MM');
        const thisMonthData = [
          rollingMonth,
          {
            income: data.income,
            expenses: data.expenses,
            startingBalance: rollingBalance,
            endingBalance: rollingBalance + data.income + data.expenses // expenses are negative amounts, so have to add the negative
          } as CashFlowEntryDto
        ] satisfies MonthEntryDto;

        rollingBalance += (data.income + data.expenses);

        return thisMonthData;
      })
    };
  }
}