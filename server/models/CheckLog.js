const mongoose = require('mongoose');

const checkLogSchema = new mongoose.Schema({
  monitorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Monitor',
    required: true,
    index: true,
  },
  statusCode: { type: Number, default: null },
  responseTimeMs: { type: Number, required: true },
  state: {
    type: String,
    enum: ['UP', 'DEGRADED', 'DOWN'],
    required: true,
  },
  errorMessage: { type: String, default: null },
  timings: {
    dns: { type: Number, default: 0 },
    tcp: { type: Number, default: 0 },
    tls: { type: Number, default: 0 },
    ttfb: { type: Number, default: 0 },
    download: { type: Number, default: 0 },
  },
  diagnosis: { type: String, default: 'Healthy response' },
  checkedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('CheckLog', checkLogSchema);