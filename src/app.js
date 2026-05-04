require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const authRoutes = require('./routes/auth');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 3000;

// Security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "cdn.jsdelivr.net"],
      styleSrc: ["'self'", "'unsafe-inline'", "cdn.jsdelivr.net", "fonts.googleapis.com"],
      fontSrc: ["'self'", "fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "avatars.githubusercontent.com"],
    },
  },
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { status: 'error', message: 'Too many requests' },
});
app.use(limiter);

// Middleware
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve static files
app.use(express.static(path.join(__dirname, '..', 'public')));

// Routes
app.use('/auth', authRoutes);
app.use('/api', apiRoutes);

// Serve HTML pages
app.get('/', (req, res) => {
  const token = req.cookies?.access_token;
  if (token) {
    return res.redirect('/dashboard');
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.get('/dashboard', (req, res) => {
  const token = req.cookies?.access_token;
  if (!token) {
    return res.redirect('/');
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'dashboard.html'));
});

app.get('/profiles', (req, res) => {
  const token = req.cookies?.access_token;
  if (!token) {
    return res.redirect('/');
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'profiles.html'));
});

// 404
app.use((req, res) => {
  res.status(404).json({ status: 'error', message: 'Not found' });
});

app.listen(PORT, () => {
  console.log(`✅ Web portal running on http://localhost:${PORT}`);
});
