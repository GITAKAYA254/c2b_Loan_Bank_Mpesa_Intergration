const [billRef, amount] = process.argv.slice(2);
require('./daraja').simulate(billRef, amount).catch((err) => console.error(err.message));
