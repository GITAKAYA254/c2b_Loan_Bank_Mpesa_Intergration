# Loan Bank

A small learning project that simulates how a bank applies M-Pesa paybill
repayments to loans, built against the Safaricom Daraja sandbox.

## How it works

The customer pays to a paybill using their loan number as the account number.
Safaricom then calls two endpoints on this server:

- `POST /c2b/validation`: rejects unknown or cleared loans and invalid amounts
  before the money moves.
- `POST /c2b/confirmation`: records the payment and reduces the loan balance
  in a single database transaction.

## Features

- Loan ledger in SQLite with a balance that can never go below zero
- Duplicate protection: each M-Pesa receipt is applied only once
- Unmatched payments are kept for manual reconciliation
- `GET /loans/:id` for balance and payment history

## Stack

Node.js, Express, SQLite (better-sqlite3), Safaricom Daraja API (sandbox)

## Run locally

    npm install
    npm run seed
    npm run dev

## Status

Work in progress: ledger and payment rules are done. Next: connecting to the
live Daraja sandbox, callback security, and reconciliation.
