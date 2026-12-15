const { validationResult } = require('express-validator');
const { findUserByUsername, verifyPassword } = require('../config/users');
const generateToken = require('../utils/generateToken');

const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ message: 'Validation failed', errors: errors.array() });

    const user = findUserByUsername(req.body.username);
    if (!user || !(await verifyPassword(req.body.password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid username or password' });
    }

    res.json({
      token: generateToken(user),
      user: { id: user.id, name: user.name, role: user.role }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { login };
