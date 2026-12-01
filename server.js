require('dotenv').config();
const express = require('express');
const db = require('./db');
const { checkPayment, applyPayment } = require('./bank');

const app = express();
app.use(express.json());

app.use((req, res, next) => {
  console.log(new Date().toISOString(), req.method, req.originalUrl);
  next();
});

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.get('/loans/:id', (req, res) => {
  const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(req.params.id);
  if (!loan) return res.status(404).json({ error: 'Loan not found' });

  const payments = db
    .prepare('SELECT * FROM payments WHERE loan_id = ? ORDER BY created_at')
    .all(loan.id);

  res.json({ loan, payments });
});

app.post('/c2b/validation', (req, res) => {
  console.log('VALIDATION:', req.body.BillRefNumber, req.body.TransAmount);
  const check = checkPayment(req.body.BillRefNumber, req.body.TransAmount);

  if (check.ok) return res.json({ ResultCode: '0', ResultDesc: 'Accepted' });
  res.json({ ResultCode: check.code, ResultDesc: check.desc });
});

app.post('/c2b/confirmation', (req, res) => {
  try {
    const outcome = applyPayment(req.body);
    console.log('CONFIRMATION:', req.body.TransID, outcome);
  } catch (err) {
    console.error('CONFIRMATION FAILED:', err, req.body);
  }
  // Always tell Safaricom we got it. The money already moved.
  res.json({ ResultCode: 0, ResultDesc: 'Success' });
});

app.get('/payments/unmatched', (req, res) => {
  res.json(db.prepare("SELECT * FROM payments WHERE status = 'unmatched'").all());
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Bank running on port ${PORT}`));
