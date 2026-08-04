const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const { isValidYoutubeUrl, getVideoMetadata, processDownload, processStream, cleanupPreview } = require('./utils/ytdlp');

const app = express();
const INITIAL_PORT = parseInt(process.env.PORT, 10) || 3000;

// Security Headers setup with Helmet
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.tailwindcss.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https:", "http:"],
        mediaSrc: ["'self'", "blob:", "data:"],
        connectSrc: ["'self'"]
      }
    }
  })
);

// CORS configuration
app.use(cors());

// Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files from 'public' folder
app.use(express.static(path.join(__dirname, 'public')));

// Rate Limiter: Maximum 30 requests per 1 minute window per IP address
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: 'Too many requests from this IP. Please try again after 1 minute.'
  }
});

app.use('/api/', apiLimiter);

/**
 * GET /api/health
 */
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * POST /api/info
 */
app.post('/api/info', async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a YouTube video URL.'
      });
    }

    if (!isValidYoutubeUrl(url)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid YouTube URL format. Please check the URL and try again.'
      });
    }

    const metadata = await getVideoMetadata(url);
    return res.json({
      success: true,
      data: metadata
    });
  } catch (err) {
    console.error('Error fetching metadata:', err.message || err);

    let userErrorMessage = 'Failed to extract video information.';
    const errMsg = err.message ? err.message.toLowerCase() : '';

    if (errMsg.includes('private video') || errMsg.includes('login')) {
      userErrorMessage = 'This video is private or requires authentication.';
    } else if (errMsg.includes('age-restricted') || errMsg.includes('confirm your age')) {
      userErrorMessage = 'This video is age-restricted and cannot be processed.';
    } else if (errMsg.includes('unavailable') || errMsg.includes('not exist')) {
      userErrorMessage = 'This video is unavailable or has been deleted.';
    }

    return res.status(500).json({
      success: false,
      error: userErrorMessage
    });
  }
});

/**
 * GET /api/stream
 * In-App Preview Streaming endpoint supporting HTTP Range 206 headers
 */
app.get('/api/stream', async (req, res) => {
  req.setTimeout(0);
  res.setTimeout(0);

  try {
    await processStream(req, res);
  } catch (err) {
    console.error('Error processing preview stream:', err.message || err);
    if (!res.headersSent) {
      return res.status(500).send('Failed to process preview stream.');
    }
  }
});

/**
 * POST /api/stream/cleanup
 * Clean up preview temp cache file when user closes player
 */
app.post('/api/stream/cleanup', (req, res) => {
  try {
    const { url, formatId, type } = req.body || {};
    cleanupPreview(url, formatId, type);
    return res.json({ success: true, message: 'Preview cache cleaned successfully.' });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/download
 * Process and stream video/audio file download without timeout (DIRECT DOWNLOAD)
 */
app.post('/api/download', async (req, res) => {
  // Disable HTTP socket timeout for large 1080p/4K downloads
  req.setTimeout(0);
  res.setTimeout(0);

  try {
    const { url, formatId, type = 'video', quality = 'best' } = req.body;

    if (!url || !isValidYoutubeUrl(url)) {
      return res.status(400).json({
        success: false,
        error: 'Valid YouTube URL is required for download.'
      });
    }

    await processDownload(url, { formatId, type, quality }, res);
  } catch (err) {
    console.error('Error processing download:', err.message || err);
    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        error: 'Failed to process download request. Please try again later.'
      });
    }
  }
});

// Fallback route: serve index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Resilient Server Startup
function startServer(portAttempt) {
  const server = app.listen(portAttempt, () => {
    console.log(`=================================================`);
    console.log(`🚀 YouTube Downloader Web App is running!`);
    console.log(`🌐 Local URL: http://localhost:${portAttempt}`);
    console.log(`=================================================`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`⚠️ Port ${portAttempt} is in use. Trying port ${portAttempt + 1}...`);
      startServer(portAttempt + 1);
    } else {
      console.error('❌ Server error:', err);
    }
  });
}

startServer(INITIAL_PORT);
