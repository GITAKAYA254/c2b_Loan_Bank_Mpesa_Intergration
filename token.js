const { getToken } = require('./daraja');

getToken()
  .then((token) => console.log('Got token, first 10 chars:', token.slice(0, 10) + '...'))
  .catch((err) => console.error(err.message));
