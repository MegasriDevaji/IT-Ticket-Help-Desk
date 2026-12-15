const jwt = require('jsonwebtoken');

const generateToken = (user) =>
  jwt.sign(
    { sub: user.id, name: user.name, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );

module.exports = generateToken;
