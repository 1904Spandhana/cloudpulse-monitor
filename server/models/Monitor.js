const mongoose = require('mongoose');

const monitorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Monitor name is required'],
      trim: true,
    },
    url: {
      type: String,
      required: [true, 'URL is required'],
      trim: true,
      validate: {
        validator: (v) => /^https?:\/\/.+/.test(v),
        message: 'URL must start with http:// or https://',
      },
    },
    interval: {
      type: Number,
      default: 1, // in minutes
      min: 1,
    },
    latencyThreshold: {
      type: Number,
      default: 1000, // in milliseconds
      min: 100,
    },
    currentStatus: {
      type: String,
      enum: ['UP', 'DEGRADED', 'DOWN'],
      default: 'UP',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Monitor', monitorSchema);