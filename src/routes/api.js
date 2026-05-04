const express = require('express');
const router = express.Router();
const axios = require('axios');

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

// Middleware: check auth cookie and forward token
async function requireAuth(req, res, next) {
  const token = req.cookies?.access_token;
  if (!token) {
    return res.status(401).json({ status: 'error', message: 'Not authenticated' });
  }
  req.accessToken = token;
  next();
}

// Proxy helper
async function proxyRequest(req, res, url, params = {}) {
  try {
    const response = await axios.get(url, {
      headers: { Authorization: `Bearer ${req.accessToken}` },
      params,
    });
    res.json(response.data);
  } catch (err) {
    const status = err.response?.status || 500;
    res.status(status).json(err.response?.data || { status: 'error', message: 'Request failed' });
  }
}

// GET /api/profiles
router.get('/profiles', requireAuth, (req, res) => {
  proxyRequest(req, res, `${BACKEND_URL}/api/v1/profiles`, req.query);
});

// GET /api/profiles/search
router.get('/profiles/search', requireAuth, (req, res) => {
  proxyRequest(req, res, `${BACKEND_URL}/api/v1/profiles/search`, req.query);
});

// GET /api/profiles/export — stream CSV back to browser
router.get('/profiles/export', requireAuth, async (req, res) => {
  try {
    const response = await axios.get(`${BACKEND_URL}/api/v1/profiles/export`, {
      headers: { Authorization: `Bearer ${req.accessToken}` },
      params: req.query,
      responseType: 'text',
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="profiles-${Date.now()}.csv"`);
    res.send(response.data);
  } catch (err) {
    res.status(500).json({ status: 'error', message: 'Export failed' });
  }
});

module.exports = router;
