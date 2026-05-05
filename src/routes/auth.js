const express = require('express');
const router = express.Router();
const axios = require('axios');

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';
const PUBLIC_BACKEND_URL = process.env.PUBLIC_BACKEND_URL || BACKEND_URL;

// Initiate GitHub OAuth
// Redirect browser directly to public backend URL so GitHub callback works
router.get('/github', (req, res) => {
  res.redirect(`${PUBLIC_BACKEND_URL}/api/v1/auth/github?client_type=web`);
});

// Logout
router.post('/logout', async (req, res) => {
  try {
    const refreshToken = req.cookies?.refresh_token;
    if (refreshToken) {
      await axios.post(`${BACKEND_URL}/api/v1/auth/logout`, {
        refresh_token: refreshToken,
      }).catch(() => {});
    }
  } catch {}

  res.clearCookie('access_token');
  res.clearCookie('refresh_token');
  res.json({ status: 'success', message: 'Logged out' });
});

// Get current user
router.get('/me', async (req, res) => {
  const accessToken = req.cookies?.access_token;
  const refreshToken = req.cookies?.refresh_token;

  if (!accessToken && !refreshToken) {
    return res.status(401).json({ status: 'error', message: 'Not authenticated' });
  }

  if (accessToken) {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      return res.json(response.data);
    } catch (err) {
      if (err.response?.status !== 401) {
        return res.status(err.response?.status || 500).json(
          err.response?.data || { status: 'error', message: 'Failed to get user' }
        );
      }
    }
  }

  if (refreshToken) {
    try {
      const refreshRes = await axios.post(`${BACKEND_URL}/api/v1/auth/refresh`, {
        refresh_token: refreshToken,
      });

      const { access_token, refresh_token } = refreshRes.data;

      res.cookie('access_token', access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 15 * 60 * 1000,
      });

      res.cookie('refresh_token', refresh_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      const retryRes = await axios.get(`${BACKEND_URL}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${access_token}` },
      });

      return res.json(retryRes.data);
    } catch {
      res.clearCookie('access_token');
      res.clearCookie('refresh_token');
      return res.status(401).json({
        status: 'error',
        message: 'Session expired. Please login again.',
      });
    }
  }

  return res.status(401).json({ status: 'error', message: 'Not authenticated' });
});

module.exports = router;
