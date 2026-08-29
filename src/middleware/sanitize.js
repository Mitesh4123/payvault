const mongoSanitize = require('express-mongo-sanitize');

// Strips $ and . from user input to prevent NoSQL injection attacks
// e.g. { "email": { "$gt": "" } } would bypass auth without this
const sanitize = mongoSanitize({
  replaceWith: '_',
  onSanitize: ({ req, key }) => {
    console.warn(`[SECURITY] Sanitized field: ${key} from ${req.ip}`);
  },
});

module.exports = { sanitize };