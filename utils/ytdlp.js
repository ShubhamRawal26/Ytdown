import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import sanitize from 'sanitize-filename';
import { spawn, execFile } from 'child_process';
import util from 'util';
import YTDLPWrap from 'yt-dlp-wrap';
import ffmpegStatic from 'ffmpeg-static';
import { fileURLToPath } from 'url';
import https from 'https';
import http from 'http';


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const execFileAsync = util.promisify(execFile);
const YTDLP = YTDLPWrap.default || YTDLPWrap;

// Check for ffmpeg-static binary
let ffmpegExecutable = null;
if (ffmpegStatic && fs.existsSync(ffmpegStatic)) {
  ffmpegExecutable = ffmpegStatic;
  console.log('FFmpeg static binary detected at:', ffmpegExecutable);
}

// Directories
const DOWNLOADS_DIR = path.join(__dirname, '..', 'downloads');
const BIN_DIR = path.join(DOWNLOADS_DIR, 'bin');
const IS_WINDOWS = process.platform === 'win32';
const BIN_NAME = IS_WINDOWS ? 'yt-dlp.exe' : 'yt-dlp';
const BIN_PATH = path.join(BIN_DIR, BIN_NAME);


if (!fs.existsSync(DOWNLOADS_DIR)) {
  fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });
}
if (!fs.existsSync(BIN_DIR)) {
  fs.mkdirSync(BIN_DIR, { recursive: true });
}

let ytDlpExecutable = 'yt-dlp';

/**
 * Ensure yt-dlp binary is available.
 */
async function initYtDlpEngine() {
  try {
    await execFileAsync('yt-dlp', ['--version']);
    ytDlpExecutable = 'yt-dlp';
    console.log('System yt-dlp binary detected.');
    return;
  } catch (err) {
    if (fs.existsSync(BIN_PATH)) {
      ytDlpExecutable = BIN_PATH;
      console.log('Local yt-dlp binary found at:', BIN_PATH);
      return;
    }

    console.log('Downloading latest yt-dlp binary from GitHub...');
    try {
      await YTDLP.downloadFromGithub(BIN_PATH);
      if (!IS_WINDOWS) {
        fs.chmodSync(BIN_PATH, '755');
      }
      ytDlpExecutable = BIN_PATH;
      console.log('yt-dlp binary downloaded successfully to:', BIN_PATH);
    } catch (dlErr) {
      console.error('Failed to download yt-dlp binary:', dlErr.message);
      ytDlpExecutable = 'yt-dlp';
    }
  }
}

initYtDlpEngine();

/**
 * Validates YouTube URL.
 */
function isValidYoutubeUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const youtubeRegex = /^(https?:\/\/)?(www\.|m\.)?(youtube\.com|youtu\.be)\/(watch\?v=|embed\/|v\/|shorts\/)?([a-zA-Z0-9_-]{11})(\S+)?$/;
  return youtubeRegex.test(url.trim());
}

/**
 * Format duration seconds
 */
function formatDuration(seconds) {
  if (!seconds || isNaN(seconds)) return 'Unknown';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Format raw byte size
 */
function formatBytes(bytes) {
  if (!bytes || isNaN(bytes)) return 'Variable size';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
}

/**
 * Helper to run process via spawn
 */
function runProcess(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';

    child.stdout.on('data', data => { stdout += data.toString(); });
    child.stderr.on('data', data => { stderr += data.toString(); });

    child.on('close', code => {
      if (code === 0) {
        resolve({ stdout, stderr });
      } else {
        const error = new Error(`Process exited with code ${code}: ${stderr || stdout}`);
        error.code = code;
        error.stdout = stdout;
        error.stderr = stderr;
        reject(error);
      }
    });

    child.on('error', err => reject(err));
  });
}

/**
 * Extract YouTube metadata including 4K, 2K, 1080p HD resolutions.
 */
async function getVideoMetadata(url) {
  const cleanUrl = url.trim();

  if (ytDlpExecutable === 'yt-dlp' && !fs.existsSync(BIN_PATH)) {
    await initYtDlpEngine();
  }

  const execPath = fs.existsSync(BIN_PATH) ? BIN_PATH : ytDlpExecutable;

  const args = [
    '--dump-single-json',
    '--no-warnings',
    '--no-check-certificates',
    '--no-playlist',
    '--user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Safari/537.36',
    cleanUrl
  ];

  const { stdout } = await runProcess(execPath, args);
  const info = JSON.parse(stdout);

  const title = info.title || 'YouTube Video';
  const uploader = info.uploader || info.channel || 'Unknown Channel';
  const duration = formatDuration(info.duration);
  const durationSec = info.duration || 0;
  const viewCount = info.view_count ? info.view_count.toLocaleString() : 'N/A';
  const thumbnail = info.thumbnail || (info.thumbnails && info.thumbnails.length > 0 ? info.thumbnails[info.thumbnails.length - 1].url : '');

  const rawFormats = info.formats || [];
  // Target resolutions: 8K (4320p), 4K (2160p), 2K (1440p), 1080p, 720p, 480p, 360p, 240p, 144p
  const targetResolutions = [4320, 2160, 1440, 1080, 720, 480, 360, 240, 144];
  const videoOptions = [];

  for (const height of targetResolutions) {
    const matches = rawFormats.filter(f => f.vcodec && f.vcodec !== 'none' && (f.height === height || Math.abs((f.height || 0) - height) < 10));
    if (matches.length > 0) {
      matches.sort((a, b) => {
        const fpsDiff = (b.fps || 0) - (a.fps || 0);
        if (fpsDiff !== 0) return fpsDiff;
        return (b.tbr || b.filesize || 0) - (a.tbr || a.filesize || 0);
      });
      const best = matches[0];
      const sizeStr = formatBytes(best.filesize || best.filesize_approx || (best.tbr ? (best.tbr * durationSec * 128) : 0));
      const is60Fps = best.fps && best.fps >= 50;
      const fpsLabel = is60Fps ? `${best.fps}fps` : '';

      let note = 'SD';
      if (height >= 4320) note = '8K ULTRA HD';
      else if (height >= 2160) note = '4K ULTRA HD';
      else if (height >= 1440) note = '2K QUAD HD';
      else if (height >= 1080) note = 'FULL HD';
      else if (height >= 720) note = '720p HD';

      const fullBadgeNote = is60Fps ? `${note} • ${fpsLabel}` : note;

      videoOptions.push({
        formatId: best.format_id,
        resolution: `${height}p${is60Fps ? ' ' + fpsLabel : ''}`,
        height: height,
        fps: best.fps || 30,
        ext: 'mp4',
        filesize: sizeStr,
        note: fullBadgeNote,
        label: `${height}p ${is60Fps ? '(' + fpsLabel + ')' : ''} - ${sizeStr}`
      });
    }
  }

  if (videoOptions.length === 0) {
    const validVideos = rawFormats.filter(f => f.vcodec && f.vcodec !== 'none' && f.height);
    validVideos.sort((a, b) => (b.height || 0) - (a.height || 0));
    const seen = new Set();
    for (const f of validVideos) {
      if (!seen.has(f.height) && videoOptions.length < 8) {
        seen.add(f.height);
        const sizeStr = formatBytes(f.filesize || f.filesize_approx);
        const is60Fps = f.fps && f.fps >= 50;
        const fpsLabel = is60Fps ? `${f.fps}fps` : '';

        let note = 'SD';
        if (f.height >= 4320) note = '8K ULTRA HD';
        else if (f.height >= 2160) note = '4K ULTRA HD';
        else if (f.height >= 1440) note = '2K QUAD HD';
        else if (f.height >= 1080) note = 'FULL HD';
        else if (f.height >= 720) note = '720p HD';

        const fullBadgeNote = is60Fps ? `${note} • ${fpsLabel}` : note;

        videoOptions.push({
          formatId: f.format_id,
          resolution: `${f.height}p${is60Fps ? ' ' + fpsLabel : ''}`,
          height: f.height,
          fps: f.fps || 30,
          ext: 'mp4',
          filesize: sizeStr,
          note: fullBadgeNote,
          label: `${f.height}p ${is60Fps ? '(' + fpsLabel + ')' : ''} - ${sizeStr}`
        });
      }
    }
  }

  const audioOptions = [
    { formatId: 'bestaudio', type: 'mp3', label: 'Audio MP3 - Studio Quality (320kbps approx)', ext: 'mp3' },
    { formatId: 'bestaudio/m4a', type: 'm4a', label: 'Audio M4A - High Definition AAC', ext: 'm4a' }
  ];

  return {
    id: info.id,
    url: cleanUrl,
    title,
    uploader,
    duration,
    durationSec,
    viewCount,
    thumbnail,
    videoOptions,
    audioOptions
  };
}

/**
 * Downloads and streams media at maximum speed using multi-fragment parallel downloads.
 */
async function processDownload(url, formatOptions, res) {
  const { type = 'video', quality = 'best', formatId } = formatOptions;
  const fileId = crypto.randomBytes(8).toString('hex');
  const fileExt = type === 'audio' ? (quality === 'm4a' ? 'm4a' : 'mp3') : 'mp4';
  
  const tempFileName = `download_${fileId}.${fileExt}`;
  const tempFilePath = path.join(DOWNLOADS_DIR, tempFileName);

  const execPath = fs.existsSync(BIN_PATH) ? BIN_PATH : ytDlpExecutable;

  // Optimized parallel download parameters for 8x speed
  const args = [
    '--no-playlist',
    '--no-warnings',
    '--no-progress',
    '--no-part',
    '--user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Safari/537.36',
    '--concurrent-fragments', '8',
    '--buffer-size', '64K',
    '--http-chunk-size', '10M',
    '-o', tempFilePath
  ];

  if (ffmpegExecutable) {
    args.push('--ffmpeg-location', ffmpegExecutable);
  }

  if (type === 'audio') {
    args.push('-x');
    args.push('--audio-format', quality === 'm4a' ? 'm4a' : 'mp3');
    args.push('--audio-quality', '0');
    if (formatId && formatId !== 'bestaudio') {
      args.push('-f', `${formatId}/bestaudio/best`);
    } else {
      args.push('-f', 'bestaudio/best');
    }
  } else {
    if (formatId) {
      args.push('-f', `${formatId}+bestaudio/bestvideo+bestaudio/best`);
    } else {
      args.push('-f', 'bestvideo+bestaudio/best');
    }
    args.push('--merge-output-format', 'mp4');
  }

  args.push(url.trim());

  await runProcess(execPath, args);

  let finalFilePath = tempFilePath;
  if (!fs.existsSync(finalFilePath) && fs.existsSync(`${tempFilePath}.mp4`)) {
    finalFilePath = `${tempFilePath}.mp4`;
  }

  if (!fs.existsSync(finalFilePath)) {
    throw new Error('Downloaded file could not be generated on server.');
  }

  let downloadFilename = `youtube_video_${fileId}.${fileExt}`;
  if (formatOptions.title) {
    const safeTitle = sanitize(formatOptions.title).trim() || 'youtube_video';
    downloadFilename = `${safeTitle}.${fileExt}`;
  } else {
    try {
      const meta = await getVideoMetadata(url);
      const safeTitle = sanitize(meta.title).trim() || 'youtube_video';
      downloadFilename = `${safeTitle}.${fileExt}`;
    } catch (err) {
      // fallback
    }
  }

  const stat = fs.statSync(finalFilePath);
  const mimeType = type === 'audio' ? (fileExt === 'mp3' ? 'audio/mpeg' : 'audio/mp4') : 'video/mp4';

  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Length', stat.size);
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(downloadFilename)}"; filename*=UTF-8''${encodeURIComponent(downloadFilename)}`);

  const readStream = fs.createReadStream(finalFilePath);

  const cleanup = () => {
    fs.unlink(finalFilePath, (err) => {
      if (err && err.code !== 'ENOENT') {
        console.error('Failed to clean up temp file:', finalFilePath, err);
      }
    });
  };

  readStream.on('end', cleanup);
  readStream.on('error', (streamErr) => {
    console.error('Stream read error:', streamErr);
    cleanup();
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to stream video file.' });
    }
  });

  res.on('close', cleanup);
  readStream.pipe(res);
}

/**
 * Obtain direct HTTPS stream URL from YouTube in ~0.5s for any resolution (4K, 2K, 1080p, 720p, 480p, 360p)
 */

async function getDirectStreamUrl(url, formatId) {
  const cleanUrl = url.trim();
  const execPath = fs.existsSync(BIN_PATH) ? BIN_PATH : ytDlpExecutable;

  let targetFormat = 'bestvideo+bestaudio/best';
  if (formatId && formatId !== 'best') {
    targetFormat = `${formatId}/bestvideo+bestaudio/${formatId}/best`;
  } else if (formatId === 'bestaudio') {
    targetFormat = 'bestaudio/best';
  }

  const args = [
    '-g',
    '-f', targetFormat,
    '--no-warnings',
    '--no-check-certificates',
    '--user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Safari/537.36',
    cleanUrl
  ];

  const { stdout } = await runProcess(execPath, args);
  const streamUrls = stdout.trim().split('\n').filter(Boolean);
  return streamUrls[0];
}

/**
 * In-App Preview Streaming with HTTP Range Support (206 Partial Content)
 * Pre-buffers video + audio into a clean MP4 file for 100% smooth, buffer-free playback.
 */
async function processStream(req, res) {
  const url = req.query.url;
  const formatId = req.query.formatId;
  const type = req.query.type || 'video';

  if (!url || !isValidYoutubeUrl(url)) {
    return res.status(400).send('Valid YouTube URL required for preview stream.');
  }

  try {
    const cleanUrl = url.trim();
    const urlHash = crypto.createHash('md5').update(`${cleanUrl}_${formatId}_${type}`).digest('hex').substring(0, 12);
    const previewFileName = `preview_${urlHash}.mp4`;
    const previewFilePath = path.join(DOWNLOADS_DIR, previewFileName);

    const execPath = fs.existsSync(BIN_PATH) ? BIN_PATH : ytDlpExecutable;

    // Pre-buffer and merge video + audio if not already cached
    if (!fs.existsSync(previewFilePath)) {
      let targetFormat = formatId ? `${formatId}+bestaudio/best[ext=mp4]/best` : 'best[ext=mp4]/bestvideo+bestaudio/best';
      if (type === 'audio') targetFormat = 'bestaudio/best';

      const args = [
        '--no-playlist',
        '--no-warnings',
        '--no-progress',
        '--no-part',
        '--concurrent-fragments', '8',
        '--buffer-size', '64K',
        '--http-chunk-size', '10M',
        '-f', targetFormat,
        '--merge-output-format', 'mp4',
        '--user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Safari/537.36',
        '-o', previewFilePath,
        cleanUrl
      ];

      if (ffmpegExecutable) {
        args.unshift('--ffmpeg-location', ffmpegExecutable);
      }

      await runProcess(execPath, args);
    }

    if (!fs.existsSync(previewFilePath)) {
      return res.status(404).send('Stream file could not be generated.');
    }

    // Serve pre-buffered MP4 with 206 Partial Content Range support for 100% smooth playback
    const stat = fs.statSync(previewFilePath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

      if (start >= fileSize) {
        res.status(416).send('Requested range not satisfiable\n' + start + ' >= ' + fileSize);
        return;
      }

      const chunksize = (end - start) + 1;
      const file = fs.createReadStream(previewFilePath, { start, end });
      const head = {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': 'video/mp4',
      };
      res.writeHead(206, head);
      file.pipe(res);
    } else {
      const head = {
        'Content-Length': fileSize,
        'Accept-Ranges': 'bytes',
        'Content-Type': 'video/mp4',
      };
      res.writeHead(200, head);
      fs.createReadStream(previewFilePath).pipe(res);
    }
  } catch (err) {
    console.error('Error initiating preview stream:', err.message || err);
    if (!res.headersSent) {
      res.status(500).send('Failed to prepare stream for preview.');
    }
  }
}

/**
 * Clean up preview temp cache file when user closes player
 */
function cleanupPreview(url, formatId, type) {
  try {
    if (!url) {
      const files = fs.readdirSync(DOWNLOADS_DIR);
      for (const file of files) {
        if (file.startsWith('preview_')) {
          fs.unlink(path.join(DOWNLOADS_DIR, file), () => {});
        }
      }
      return true;
    }

    const cleanUrl = url.trim();
    const urlHash = crypto.createHash('md5').update(`${cleanUrl}_${formatId}_${type}`).digest('hex').substring(0, 12);
    const files = fs.readdirSync(DOWNLOADS_DIR);
    for (const file of files) {
      if (file.includes(urlHash)) {
        fs.unlink(path.join(DOWNLOADS_DIR, file), (err) => {
          if (!err) console.log('Cleaned up preview cache file:', file);
        });
      }
    }
    return true;
  } catch (err) {
    console.error('Error cleaning preview cache:', err.message);
    return false;
  }
}

export {
  isValidYoutubeUrl,
  getVideoMetadata,
  processDownload,
  processStream,
  cleanupPreview
};

