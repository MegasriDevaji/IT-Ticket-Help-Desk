const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

const errorHandler = (error, req, res, next) => {
  let status = error.status || 500;
  let message = error.message || 'Internal server error';

  if (error.name === 'CastError') {
    status = 400;
    message = 'Invalid ticket ID';
  }
  if (error.name === 'ValidationError') {
    status = 400;
  }
  if (error.code === 11000) {
    status = 409;
    message = 'Duplicate resource';
  }

  res.status(status).json({
    message,
    ...(process.env.NODE_ENV === 'development' && error.stack ? { stack: error.stack } : {})
  });
};

module.exports = { notFound, errorHandler };
