const { ZodError } = require('zod');

function sanitizeValue(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }

  if (value && typeof value === 'object' && !(value instanceof Date)) {
    return Object.entries(value).reduce((accumulator, [key, nestedValue]) => {
      if (key.startsWith('$') || key.includes('.')) {
        return accumulator;
      }

      accumulator[key] = sanitizeValue(nestedValue);
      return accumulator;
    }, {});
  }

  if (typeof value === 'string') {
    return value.replaceAll('\u0000', '').trim();
  }

  return value;
}

// Express 5 exposes query as a getter. Store the parsed value on this request
// so handlers see the same sanitized fields that the schema validated.
function setQuery(req, value) {
  Object.defineProperty(req, 'query', { value, configurable: true, enumerable: true, writable: true });
}

function sanitizeRequest(req, res, next) {
  req.body = sanitizeValue(req.body || {});
  req.params = sanitizeValue(req.params || {});
  setQuery(req, sanitizeValue(req.query || {}));
  next();
}

function validateRequest({ body, params, query }) {
  return (req, res, next) => {
    try {
      if (body) {
        req.body = body.parse(req.body || {});
      }

      if (params) {
        req.params = params.parse(req.params || {});
      }

      if (query) {
        setQuery(req, query.parse(req.query || {}));
      }

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        error.statusCode = 400;
      }

      next(error);
    }
  };
}

module.exports = {
  sanitizeRequest,
  validateRequest,
};
