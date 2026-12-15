const jwt = require('jsonwebtoken');
const { findUserById } = require('../config/users');

const authenticate = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    const user = findUserById(payload.sub);
    if (!user) return res.status(401).json({ message: 'Invalid or inactive user' });
    req.user = { id: user.id, name: user.name, role: user.role };
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Forbidden for this role' });
  }
  next();
};

module.exports = { authenticate, authorize };
