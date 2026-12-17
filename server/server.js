require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { startPingScheduler } = require('./services/pingService');
const monitorRoutes = require('./routes/monitorRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', service: 'CloudPulse API' });
});

app.use('/api', monitorRoutes);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  startPingScheduler();
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});