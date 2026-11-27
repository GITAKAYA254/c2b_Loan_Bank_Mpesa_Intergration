const db = require('./db');

// Customers type account numbers by hand: " ln-1001 " should still work.
function normalizeRef(ref) {
  return String(ref || '').trim().toUpperCase();
}

// Safaricom sends "2000.00" as a string. Turn it into a number.
function parseAmount(value) {
  return Number(String(value));
}

// Used by VALIDATION: should we accept this payment BEFORE money moves?
function checkPayment(billRef, rawAmount) {
  const amount = parseAmount(rawAmount);
  const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(normalizeRef(billRef));

  if (!loan || loan.status !== 'active') {
    return { ok: false, code: 'C2B00012', desc: 'Invalid account number' };
  }
  if (!Number.isInteger(amount) || amount <= 0 || amount > loan.balance) {
    return { ok: false, code: 'C2B00013', desc: 'Invalid amount' };
  }
  return { ok: true };
}

// Used by CONFIRMATION: the money has ALREADY moved. Record it, no matter what.
const applyPayment = db.transaction((body) => {
  const transId = body.TransID;
  const amount = parseAmount(body.TransAmount);
  const loanRef = normalizeRef(body.BillRefNumber);
  const payerName = [body.FirstName, body.MiddleName, body.LastName]
    .filter(Boolean).join(' ');

  // 1. Duplicate? Safaricom may retry. Never process the same receipt twice.
  const existing = db.prepare('SELECT 1 FROM payments WHERE trans_id = ?').get(transId);
  if (existing) return { result: 'duplicate' };

  // 2. Find the loan and decide if we can apply the payment to it.
  const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(loanRef);
  const canApply =
    loan &&
    loan.status === 'active' &&
    Number.isInteger(amount) &&
    amount > 0 &&
    amount <= loan.balance;

  const insertPayment = db.prepare(`
    INSERT INTO payments (trans_id, loan_id, amount, msisdn, payer_name, trans_time, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  // 3. Can't apply it? Keep the money on record as "unmatched" for a human to sort out.
  if (!canApply) {
    insertPayment.run(
      transId, loan ? loan.id : null, Math.round(amount) || 0,
      body.MSISDN, payerName, body.TransTime, 'unmatched'
    );
    return { result: 'unmatched' };
  }

  // 4. Apply it: record the payment and reduce the balance together.
  const newBalance = loan.balance - amount;
  insertPayment.run(
    transId, loan.id, amount, body.MSISDN, payerName, body.TransTime, 'applied'
  );
  db.prepare('UPDATE loans SET balance = ?, status = ? WHERE id = ?')
    .run(newBalance, newBalance === 0 ? 'cleared' : 'active', loan.id);

  return { result: 'applied', newBalance };
});

module.exports = { checkPayment, applyPayment };
