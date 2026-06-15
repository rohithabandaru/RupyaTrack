// src/utils/exportUtils.ts

import { Share, Alert } from 'react-native';
import { Transaction } from '../services/storage';
import { formatRupee } from '../components/StatCard';
import { getRealTransactions, getDashboardStats, computeCategoryBreakdown } from './analyticsUtils';

/**
 * Escapes CSV values to handle double quotes, commas, and line breaks safely (RFC 4180)
 */
const escapeCSVValue = (val: string): string => {
  const clean = val.replace(/"/g, '""');
  if (clean.includes(',') || clean.includes('\n') || clean.includes('"')) {
    return `"${clean}"`;
  }
  return clean;
};

/**
 * Compiles a list of transactions into a RFC 4180 compliant CSV string
 */
export const convertTransactionsToCSV = (transactions: Transaction[]): string => {
  const headers = ['ID', 'Date', 'Type', 'Category', 'Amount (INR)', 'Note'];
  const rows = transactions.map(t => [
    t.id,
    new Date(t.date).toISOString().split('T')[0],
    t.type.toUpperCase(),
    t.category,
    t.amount,
    t.note || '',
  ]);

  const csvRows = [
    headers.join(','),
    ...rows.map(r => r.map(val => escapeCSVValue(String(val))).join(',')),
  ];

  return csvRows.join('\n');
};

/**
 * Generates a beautifully styled, premium HTML monthly statement sheet
 */
export const generateHTMLStatement = (
  transactions: Transaction[],
  userDisplayName: string,
  userEmail: string
): string => {
  const realTxs = getRealTransactions(transactions);
  const { balance, income, expense } = getDashboardStats(realTxs);
  const breakdown = computeCategoryBreakdown(realTxs);
  const now = new Date();
  const statementDate = now.toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });

  // Rows of transactions list
  const txRows = realTxs.map(t => {
    const isIncome = t.type === 'income';
    const amountColor = isIncome ? '#2ECC71' : '#E74C3C';
    const sign = isIncome ? '+' : '-';
    const dateStr = new Date(t.date).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });

    return `
      <tr>
        <td>${dateStr}</td>
        <td><span class="badge" style="background-color: ${isIncome ? '#E8F8F0' : '#FDEDEC'}; color: ${amountColor}">${t.category.toUpperCase()}</span></td>
        <td>${escapeCSVValue(t.note || '-')}</td>
        <td class="amount" style="color: ${amountColor}">${sign} ${formatRupee(t.amount)}</td>
      </tr>
    `;
  }).join('');

  // Category Breakdown Rows
  const breakdownRows = breakdown.map(item => {
    if (item.amount === 0) return '';
    return `
      <tr class="breakdown-row">
        <td>
          <span class="color-dot" style="background-color: ${item.color}"></span>
          <strong>${item.category}</strong>
        </td>
        <td class="amount">${formatRupee(item.amount)}</td>
        <td class="amount">${item.percentage}%</td>
      </tr>
    `;
  }).join('');

  // Return full styled HTML statement template
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>RupyaTrack Financial Statement</title>
      <style>
        body {
          font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
          color: #2C3E50;
          background-color: #F9F9F9;
          margin: 0;
          padding: 20px;
        }
        .container {
          max-width: 800px;
          margin: 0 auto;
          background-color: #FFFFFF;
          border-radius: 16px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.05);
          padding: 40px;
          border: 1px solid #E2E8F0;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          border-bottom: 2px solid #F1F5F9;
          padding-bottom: 30px;
          margin-bottom: 30px;
        }
        .brand h1 {
          margin: 0;
          font-size: 26px;
          font-weight: 800;
          color: #6C63FF;
          letter-spacing: 1px;
        }
        .brand p {
          margin: 5px 0 0 0;
          color: #7F8C8D;
          font-size: 13px;
          font-weight: 700;
        }
        .meta {
          text-align: right;
        }
        .meta h2 {
          margin: 0;
          font-size: 14px;
          color: #2C3E50;
          font-weight: 700;
        }
        .meta p {
          margin: 4px 0 0 0;
          font-size: 13px;
          color: #7F8C8D;
        }
        .summary-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
          margin-bottom: 35px;
        }
        .summary-card {
          background-color: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 12px;
          padding: 20px;
          text-align: center;
        }
        .summary-card h3 {
          margin: 0 0 8px 0;
          font-size: 11px;
          letter-spacing: 1px;
          color: #7F8C8D;
        }
        .summary-card p {
          margin: 0;
          font-size: 20px;
          font-weight: 800;
          color: #2C3E50;
        }
        .section-title {
          font-size: 14px;
          font-weight: 800;
          letter-spacing: 1px;
          color: #2C3E50;
          margin-top: 35px;
          margin-bottom: 15px;
          text-transform: uppercase;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 25px;
        }
        th, td {
          padding: 12px 15px;
          text-align: left;
          font-size: 13px;
        }
        th {
          background-color: #F8FAFC;
          color: #7F8C8D;
          font-weight: 700;
          border-bottom: 1px solid #E2E8F0;
          text-transform: uppercase;
          font-size: 11px;
          letter-spacing: 0.5px;
        }
        td {
          border-bottom: 1px solid #F1F5F9;
        }
        .amount {
          text-align: right;
          font-weight: 700;
          font-variant: tabular-nums;
        }
        .badge {
          padding: 4px 8px;
          border-radius: 6px;
          font-size: 10px;
          font-weight: 800;
        }
        .color-dot {
          display: inline-block;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          margin-right: 8px;
        }
        .footer {
          margin-top: 50px;
          border-top: 1px solid #F1F5F9;
          padding-top: 20px;
          text-align: center;
          font-size: 12px;
          color: #BDC3C7;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="brand">
            <h1>RUPYATRACK</h1>
            <p>FINANCIAL STATEMENT LOG</p>
          </div>
          <div class="meta">
            <h2>${userDisplayName}</h2>
            <p>${userEmail}</p>
            <p style="margin-top: 6px; font-weight: bold; font-size: 11px;">ISSUED: ${statementDate}</p>
          </div>
        </div>

        <div class="summary-grid">
          <div class="summary-card" style="border-left: 4px solid #6C63FF;">
            <h3>NET BALANCE</h3>
            <p style="color: #6C63FF;">${formatRupee(balance)}</p>
          </div>
          <div class="summary-card" style="border-left: 4px solid #2ECC71;">
            <h3>TOTAL CREDITS</h3>
            <p style="color: #2ECC71;">${formatRupee(income)}</p>
          </div>
          <div class="summary-card" style="border-left: 4px solid #E74C3C;">
            <h3>TOTAL DEBITS</h3>
            <p style="color: #E74C3C;">${formatRupee(expense)}</p>
          </div>
        </div>

        <div class="section-title">Debit Distribution</div>
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th style="text-align: right;">Amount Spent</th>
              <th style="text-align: right;">% Share</th>
            </tr>
          </thead>
          <tbody>
            ${breakdownRows || '<tr><td colspan="3" style="text-align: center; color: #7F8C8D;">No expense distribution recorded.</td></tr>'}
          </tbody>
        </table>

        <div class="section-title">Ledger Transaction Logs</div>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Details</th>
              <th style="text-align: right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${txRows || '<tr><td colspan="4" style="text-align: center; color: #7F8C8D;">No ledger entries found.</td></tr>'}
          </tbody>
        </table>

        <div class="footer">
          <p>This statement is auto-generated by RupyaTrack. Secure entry verified.</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

export const exportService = {
  /**
   * Generates a CSV of all current transactions and triggers the native sharing UI
   */
  async shareCSV(transactions: Transaction[]): Promise<void> {
    if (transactions.length === 0) {
      Alert.alert('No Data', 'You have no transactions to export.');
      return;
    }

    try {
      const csvData = convertTransactionsToCSV(transactions);
      await Share.share({
        title: 'RupyaTrack CSV Statement',
        message: csvData,
      });
    } catch (error) {
      console.warn('Error sharing CSV:', error);
      Alert.alert('Export Failed', 'An error occurred while compiling your CSV report.');
    }
  },

  /**
   * Generates an HTML report, along with a text-based ASCII summary, and triggers native sharing
   */
  async shareHTMLStatement(
    transactions: Transaction[],
    userDisplayName: string,
    userEmail: string
  ): Promise<void> {
    if (transactions.length === 0) {
      Alert.alert('No Data', 'You have no transactions to export.');
      return;
    }

    try {
      // 1. Calculate high-level values for the textual preview
      const realTxs = getRealTransactions(transactions);
      const { balance, income, expense } = getDashboardStats(realTxs);
      
      const textSummary = 
        `--- RUPYATRACK FINANCIAL RECAP ---\n` +
        `User: ${userDisplayName} (${userEmail})\n` +
        `Issued: ${new Date().toLocaleDateString('en-IN')}\n\n` +
        `Total Income: ${formatRupee(income)}\n` +
        `Total Expenses: ${formatRupee(expense)}\n` +
        `Net Savings: ${formatRupee(balance)}\n` +
        `Savings Rate: ${income > 0 ? Math.round(((income - expense) / income) * 100) : 0}%\n\n` +
        `--- Raw Statement HTML Attached Below ---`;

      const htmlData = generateHTMLStatement(transactions, userDisplayName, userEmail);

      // Sharing combines the summary preview and the HTML source payload
      await Share.share({
        title: 'RupyaTrack Financial Recalculation Statement',
        message: `${textSummary}\n\n${htmlData}`,
      });
    } catch (error) {
      console.warn('Error sharing Statement:', error);
      Alert.alert('Statement Failed', 'An error occurred while generating your monthly summary statement.');
    }
  },
};
