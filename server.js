import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { isValidYoutubeUrl, getVideoMetadata, processDownload, processStream, cleanupPreview } from './src/lib/ytdlp.js';


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

// CORS configuration - Allow all origins for Chrome extension & web app
app.use(cors());

// Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files from dist directory
const astroDist = path.join(__dirname, 'dist');
app.use(express.static(astroDist));





// Rate Limiter: Maximum 60 requests per 1 minute window per IP address
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 60,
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
 * GET /api/download
 * Direct download link endpoint for browser extensions & direct browser links
 */
app.get('/api/download', async (req, res) => {
  req.setTimeout(0);
  res.setTimeout(0);

  try {
    const { url, formatId, type = 'video', quality = 'best', title } = req.query;

    if (!url || !isValidYoutubeUrl(url)) {
      return res.status(400).send('Valid YouTube URL is required for download.');
    }

    await processDownload(url, { formatId, type, quality, title }, res);
  } catch (err) {
    console.error('Error processing download GET:', err.message || err);
    if (!res.headersSent) {
      return res.status(500).send('Failed to process download request.');
    }
  }
});

/**
 * POST /api/download
 * Process and stream video/audio file download without timeout (DIRECT DOWNLOAD)
 */
app.post('/api/download', async (req, res) => {
  req.setTimeout(0);
  res.setTimeout(0);

  try {
    const { url, formatId, type = 'video', quality = 'best', title } = req.body;

    if (!url || !isValidYoutubeUrl(url)) {
      return res.status(400).json({
        success: false,
        error: 'Valid YouTube URL is required for download.'
      });
    }

    await processDownload(url, { formatId, type, quality, title }, res);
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

// Fallback route: serve 404 page for unmatched routes
app.get('*', (req, res) => {
  const page404Html = path.join(astroDist, '404.html');
  const page404Dir = path.join(astroDist, '404', 'index.html');
  const fallbackIndex = path.join(astroDist, 'index.html');

  if (fs.existsSync(page404Html)) {
    return res.status(404).sendFile(page404Html);
  } else if (fs.existsSync(page404Dir)) {
    return res.status(404).sendFile(page404Dir);
  } else if (fs.existsSync(fallbackIndex)) {
    return res.sendFile(fallbackIndex);
  }
  return res.status(404).send('404 Page Not Found');
});

// Express Global Error Handler (500 Internal Error)
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  const page500Html = path.join(astroDist, '500.html');
  const page500Dir = path.join(astroDist, '500', 'index.html');
  if (fs.existsSync(page500Html)) {
    return res.status(500).sendFile(page500Html);
  } else if (fs.existsSync(page500Dir)) {
    return res.status(500).sendFile(page500Dir);
  }
  return res.status(500).send('500 Internal Server Error');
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
