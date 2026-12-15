const bcrypt = require('bcryptjs');

// One bcrypt hash is used for all sample accounts. Each user is stored in memory,
// keeping authentication outside MongoDB while passwords remain hashed.
const samplePasswordHash =
  '$2a$12$W.LLKfttGd30dnYCO2dYYOXSa/1MzYUY4Eft6M8USlxlubBjFk7V.';

const technicians = [
  { id: 'tech1', name: 'Technician One', username: 'tech1', role: 'technician', passwordHash: samplePasswordHash },
  { id: 'tech2', name: 'Technician Two', username: 'tech2', role: 'technician', passwordHash: samplePasswordHash },
  { id: 'tech3', name: 'Technician Three', username: 'tech3', role: 'technician', passwordHash: samplePasswordHash }
];

const users = [
  { id: 'mgr1', name: 'IT Manager', username: 'manager', role: 'manager', passwordHash: samplePasswordHash },
  ...technicians,
  ...Array.from({ length: 60 }, (_, index) => {
    const number = index + 1;
    return {
      id: `employee${String(number).padStart(2, '0')}`,
      name: `Employee ${number}`,
      username: `employee${number}`,
      role: 'user',
      passwordHash: samplePasswordHash
    };
  })
];

const findUserByUsername = (username) =>
  users.find((user) => user.username.toLowerCase() === String(username).toLowerCase());

const findUserById = (id) => users.find((user) => user.id === id);

const verifyPassword = (password, passwordHash) => bcrypt.compare(password, passwordHash);

module.exports = {
  users,
  technicians,
  findUserByUsername,
  findUserById,
  verifyPassword
};
