const express = require('express');
const router = express.Router();
const {
  getMonitors,
  createMonitor,
  getMonitorDetails,
  updateMonitor,
  deleteMonitor,
  triggerPing,
  getIncidents,
} = require('../controllers/monitorController');

router.get('/monitors', getMonitors);
router.post('/monitors', createMonitor);
router.get('/monitors/:id', getMonitorDetails);
router.put('/monitors/:id', updateMonitor);
router.delete('/monitors/:id', deleteMonitor);
router.post('/monitors/:id/ping', triggerPing);
router.get('/incidents', getIncidents);

module.exports = router;