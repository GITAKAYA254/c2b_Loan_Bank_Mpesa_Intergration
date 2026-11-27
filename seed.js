const db = require('./db');

const insert = db.prepare(`
  INSERT OR IGNORE INTO loans (id, borrower_name, phone, principal, balance)
  VALUES (?, ?, ?, ?, ?)
`);

insert.run('LN-1001', 'Jane Wanjiku', '254708374149', 10000, 10000);
insert.run('LN-1002', 'Peter Otieno', '254711000222', 25000, 25000);
insert.run('LN-1003', 'Amina Hassan', '254722000333', 5000, 5000);

console.log('Seeded loans:', db.prepare('SELECT COUNT(*) AS n FROM loans').get().n);
