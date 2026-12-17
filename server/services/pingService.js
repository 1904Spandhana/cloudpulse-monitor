const http = require('http');
const https = require('https');
const cron = require('node-cron');
const Monitor = require('../models/Monitor');
const CheckLog = require('../models/CheckLog');
const Incident = require('../models/Incident');

function measureRequest(targetUrl, timeoutMs = 8000) {
  return new Promise((resolve) => {
    const start = Date.now();
    let dnsAt = start;
    let tcpAt = start;
    let tlsAt = start;
    let firstByteAt = start;

    let parsedUrl;
    try {
      parsedUrl = new URL(targetUrl);
    } catch {
      return resolve({
        ok: false,
        statusCode: null,
        totalMs: 0,
        timings: { dns: 0, tcp: 0, tls: 0, ttfb: 0, download: 0 },
        errorCode: 'INVALID_URL',
        errorMessage: 'Invalid URL format',
      });
    }

    const isHttps = parsedUrl.protocol === 'https:';
    const lib = isHttps ? https : http;

    const req = lib.request(
      {
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || (isHttps ? 443 : 80),
        path: parsedUrl.pathname + parsedUrl.search,
        method: 'GET',
        timeout: timeoutMs,
        headers: { 'User-Agent': 'CloudPulse-Monitor/1.0' },
      },
      (res) => {
        firstByteAt = Date.now();
        res.on('data', () => {});
        res.on('end', () => {
          const end = Date.now();
          const dns = Math.max(0, dnsAt - start);
          const tcp = Math.max(0, tcpAt - dnsAt);
          const tls = isHttps ? Math.max(0, tlsAt - tcpAt) : 0;
          const afterConnect = isHttps ? tlsAt : tcpAt;
          const ttfb = Math.max(0, firstByteAt - afterConnect);
          const download = Math.max(0, end - firstByteAt);

          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 400,
            statusCode: res.statusCode,
            totalMs: end - start,
            timings: { dns, tcp, tls, ttfb, download },
            errorCode: null,
            errorMessage:
              res.statusCode >= 400 ? `HTTP ${res.statusCode}` : null,
          });
        });
      }
    );

    req.on('socket', (socket) => {
      socket.on('lookup', () => {
        dnsAt = Date.now();
      });
      socket.on('connect', () => {
        tcpAt = Date.now();
        if (!isHttps) tlsAt = tcpAt;
      });
      socket.on('secureConnect', () => {
        tlsAt = Date.now();
      });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({
        ok: false,
        statusCode: null,
        totalMs: Date.now() - start,
        timings: { dns: 0, tcp: 0, tls: 0, ttfb: 0, download: 0 },
        errorCode: 'ETIMEDOUT',
        errorMessage: `Request timed out after ${timeoutMs}ms`,
      });
    });

    req.on('error', (err) => {
      resolve({
        ok: false,
        statusCode: null,
        totalMs: Date.now() - start,
        timings: { dns: 0, tcp: 0, tls: 0, ttfb: 0, download: 0 },
        errorCode: err.code || 'NETWORK_ERROR',
        errorMessage: err.message,
      });
    });

    req.end();
  });
}

function buildDiagnosis(result, state, threshold) {
  if (state === 'DOWN') {
    if (result.errorCode === 'ENOTFOUND')
      return 'DNS Lookup Failed: Domain name could not be resolved.';
    if (result.errorCode === 'ECONNREFUSED')
      return 'Connection Refused: Server is offline or port is closed.';
    if (result.errorCode === 'ETIMEDOUT')
      return 'Request Timed Out: Server did not respond in time.';
    if (result.statusCode === 503)
      return 'Server Overloaded (503): Service temporarily unavailable.';
    if (result.statusCode === 429)
      return 'Rate Limited (429): Too many requests sent to this endpoint.';
    if (result.statusCode >= 500)
      return `Server Error (${result.statusCode}): Backend crashed or failed.`;
    return `Endpoint Down: ${result.errorMessage || 'Network unreachable'}`;
  }

  const { dns, tcp, tls, ttfb, download } = result.timings;
  const stages = [
    { key: 'DNS Lookup', ms: dns, tip: 'Slow DNS resolution' },
    { key: 'TCP Connect', ms: tcp, tip: 'High network latency or distant server' },
    { key: 'SSL/TLS', ms: tls, tip: 'Slow HTTPS security handshake' },
    { key: 'Server (TTFB)', ms: ttfb, tip: 'Slow backend server processing' },
    { key: 'Download', ms: download, tip: 'Large response payload' },
  ];
  const bottleneck = stages.reduce((a, b) => (b.ms > a.ms ? b : a), stages[0]);

  if (state === 'DEGRADED') {
    return `Slow (${result.totalMs}ms > ${threshold}ms limit): ${bottleneck.tip} (${bottleneck.key} took ${bottleneck.ms}ms).`;
  }

  return `Healthy (${result.totalMs}ms): Biggest phase was ${bottleneck.key} (${bottleneck.ms}ms).`;
}

async function pingMonitor(monitor) {
  const result = await measureRequest(monitor.url);

  let state = 'DOWN';
  if (result.ok) {
    state = result.totalMs > monitor.latencyThreshold ? 'DEGRADED' : 'UP';
  }

  const diagnosis = buildDiagnosis(result, state, monitor.latencyThreshold);

  const log = await CheckLog.create({
    monitorId: monitor._id,
    statusCode: result.statusCode,
    responseTimeMs: result.totalMs,
    state,
    errorMessage: result.errorMessage,
    timings: result.timings,
    diagnosis,
  });

  // Update monitor status
  monitor.currentStatus = state;
  monitor.lastCheckedAt = new Date();
  await monitor.save();

  // Manage incidents
  const openIncident = await Incident.findOne({
    monitorId: monitor._id,
    status: 'OPEN',
  });

  if (state === 'DOWN' && !openIncident) {
    await Incident.create({
      monitorId: monitor._id,
      status: 'OPEN',
      errorMessage: diagnosis,
    });
  } else if (state !== 'DOWN' && openIncident) {
    openIncident.status = 'RESOLVED';
    openIncident.resolvedAt = new Date();
    await openIncident.save();
  }

  return log;
}

function startPingScheduler() {
  console.log('Ping scheduler started (runs every 1 minute)');
  cron.schedule('* * * * *', async () => {
    const monitors = await Monitor.find();
    for (const monitor of monitors) {
      await pingMonitor(monitor);
    }
  });
}

module.exports = { pingMonitor, startPingScheduler };