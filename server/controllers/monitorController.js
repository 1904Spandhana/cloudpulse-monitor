const Monitor = require('../models/Monitor');
const CheckLog = require('../models/CheckLog');
const Incident = require('../models/Incident');
const { pingMonitor } = require('../services/pingService');

// GET /api/monitors
const getMonitors = async (req, res) => {
  try {
    const monitors = await Monitor.find().sort({ createdAt: -1 });
    res.json(monitors);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/monitors
const createMonitor = async (req, res) => {
  try {
    const { name, url, interval, latencyThreshold } = req.body;

    // Validate required fields
    if (!name || typeof name !== 'string') {
      return res.status(400).json({ error: 'Name is required' });
    }
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: 'URL is required' });
    }
    try {
      new URL(url);
    } catch {
      return res.status(400).json({ error: 'URL must be a valid URL string' });
    }

    const monitor = await Monitor.create({
      name,
      url,
      interval: interval || 1,
      latencyThreshold: latencyThreshold || 1000,
    });

    // Run an immediate first ping so the dashboard has data right away
    await pingMonitor(monitor);

    const updatedMonitor = await Monitor.findById(monitor._id);
    res.status(201).json(updatedMonitor);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// GET /api/monitors/:id (monitor details + recent logs + uptime % + incidents)
const getMonitorDetails = async (req, res) => {
  try {
    const monitor = await Monitor.findById(req.params.id);
    if (!monitor) return res.status(404).json({ error: 'Monitor not found' });

    const logs = await CheckLog.find({ monitorId: monitor._id })
      .sort({ checkedAt: -1 })
      .limit(50);

    const incidents = await Incident.find({ monitorId: monitor._id })
      .sort({ startedAt: -1 })
      .limit(20);

    const totalChecks = logs.length;
    const upChecks = logs.filter((l) => l.state !== 'DOWN').length;
    const uptimePercent =
      totalChecks > 0 ? Number(((upChecks / totalChecks) * 100).toFixed(2)) : 100;

    res.json({
      monitor,
      uptimePercent,
      logs: logs.reverse(), // oldest -> newest for charts
      incidents,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// PUT /api/monitors/:id
const updateMonitor = async (req, res) => {
  try {
    const monitor = await Monitor.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!monitor) return res.status(404).json({ error: 'Monitor not found' });
    res.json(monitor);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// DELETE /api/monitors/:id
const deleteMonitor = async (req, res) => {
  try {
    const monitor = await Monitor.findByIdAndDelete(req.params.id);
    if (!monitor) return res.status(404).json({ error: 'Monitor not found' });

    await CheckLog.deleteMany({ monitorId: monitor._id });
    await Incident.deleteMany({ monitorId: monitor._id });

    res.json({ message: 'Monitor deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/monitors/:id/ping (manual ping)
const triggerPing = async (req, res) => {
  try {
    const monitor = await Monitor.findById(req.params.id);
    if (!monitor) return res.status(404).json({ error: 'Monitor not found' });

    // Validate monitor has a usable URL before pinging
    if (!monitor.url || typeof monitor.url !== 'string') {
      return res.status(400).json({ error: 'Monitor URL is missing' });
    }
    try {
      new URL(monitor.url);
    } catch {
      return res.status(400).json({ error: 'Monitor URL is invalid' });
    }

    const log = await pingMonitor(monitor);
    res.json({ monitor, log });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/incidents
const getIncidents = async (req, res) => {
  try {
    const incidents = await Incident.find()
      .populate('monitorId', 'name url')
      .sort({ startedAt: -1 })
      .limit(50);
    res.json(incidents);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getMonitors,
  createMonitor,
  getMonitorDetails,
  updateMonitor,
  deleteMonitor,
  triggerPing,
  getIncidents,
};