require('dotenv').config();

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const managerRoutes = require('./routes/managerRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

app.use('/api/auth', authRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/manager', managerRoutes);

app.use(notFound);
app.use(errorHandler);

const start = async () => {
  await connectDB();
  const port = parseInt(process.env.PORT, 10) || 5000;
  app.listen(port, () => {
    console.log(`IT Ticketing API listening on port ${port}`);
  });
};

if (require.main === module) {
  start().catch((error) => {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  });
}

module.exports = { app, start };
