# 🎬 StreamVault - YouTube Video & Audio Downloader Web Application

A modern, responsive, and robust full-stack YouTube Video & MP3 Downloader web application built with **Node.js**, **Express**, `@distube/yt-dlp-exec` (`yt-dlp`), and a sleek glassmorphic Single Page Application (SPA) frontend.

---

## 🌟 Key Features

1. **4K Ultra HD & 60FPS Video Extractions**:
   - Supports 4K Ultra HD (2160p), 2K Quad HD (1440p), Full HD (1080p 60fps), 720p HD, and SD resolutions.
   - Built-in `ffmpeg-static` integration automatically merges separate high-bitrate video streams with studio-quality audio.

2. **URL Input & Instant Metadata Extraction**:
   - Accepts YouTube Watch URLs, Shorts, Embeds, and shortlinks (`youtu.be`).
   - Fetches title, channel name, video thumbnail, view count, duration, frame rates, and formatted resolutions.

3. **In-App HD Preview & Streaming Mode**:
   - Integrated Custom HTML5 Video Player with sleek dark controls (Play/Pause, Seek Bar, Volume, 0.5x–2x Speed, Fullscreen).
   - Serves streams via `GET /api/stream` with **HTTP Range 206 Partial Content** headers for instant playback without iframe ads or popups.
   - Includes **Close & Delete Cache** action (`POST /api/stream/cleanup`) to prevent temporary storage bloat.

4. **Secure High-Speed Direct Download**:
   - Primary direct download functionality (`POST /api/download`) remains 100% intact with unthrottled media streaming.
   - Auto-deletes temporary files from the server immediately after stream delivery.

3. **Built-in Security & Rate Limiting**:
   - **Rate Limiting**: Protected with `express-rate-limit` (10 requests per minute per IP address).
   - **Security**: Hardened using `helmet`, `cors`, and command argument array isolation (`shell: false`) to completely prevent CLI command injection attacks.

4. **Premium Responsive Glassmorphism UI**:
   - Dark and Light mode theme switcher with automatic preference persistence.
   - Real-time download progress bar and status feedback.
   - Toast notification alerts for user errors (e.g. invalid URLs, age-restricted or private videos).

---

## 📁 Directory Structure

```
Ytdown/
├── package.json              # Express server dependencies & scripts
├── server.js                 # Express backend API & static file server
├── utils/
│   └── ytdlp.js              # URL validation, metadata parsing & yt-dlp execution
├── public/
│   ├── index.html            # Main SPA HTML structure
│   ├── css/
│   │   └── style.css         # Glassmorphic CSS design system & dark/light themes
│   └── js/
│       └── app.js            # Frontend state, API handling, and UI interactions
├── downloads/                # Temporary download directory (auto-cleaned)
└── README.md                 # Setup & run documentation
```

---

## ⚙️ Prerequisites

- **Node.js**: `v18.x` or higher (Tested on Node `v24.18.0`).
- **npm**: `v9.x` or higher.
- **FFmpeg**: Required by `yt-dlp` for merging high-definition video and audio streams into single `.mp4` / `.mp3` files.

---

## 🚀 Step-by-Step Installation & Local Run Guide

### Step 1: Install Dependencies
Open your terminal in the `Ytdown` project directory and run:

```bash
npm install
```

This installs Express, `@distube/yt-dlp-exec`, Helmet, CORS, and Express Rate Limit.
*(Note: `@distube/yt-dlp-exec` automatically manages and downloads the latest `yt-dlp` executable if not already installed globally).*

### Step 2: Start the Web Application
To run the server:

```bash
npm start
```

For automatic server reload during development:

```bash
npm run dev
```

### Step 3: Access the Web App
Open your browser and navigate to:
```
http://localhost:3000
```

---

## 🛠️ API Reference

### 1. Extract Video Metadata
- **Endpoint**: `POST /api/info`
- **Body**: `{ "url": "https://www.youtube.com/watch?v=VIDEO_ID" }`
- **Response**:
```json
{
  "success": true,
  "data": {
    "title": "Sample Video Title",
    "uploader": "Channel Name",
    "duration": "03:45",
    "viewCount": "1,234,567",
    "thumbnail": "https://i.ytimg.com/vi/.../maxresdefault.jpg",
    "videoOptions": [
      { "formatId": "137", "resolution": "1080p", "filesize": "45.2 MB", "label": "1080p (mp4) - 45.2 MB" }
    ],
    "audioOptions": [
      { "formatId": "bestaudio", "type": "mp3", "label": "Audio MP3 - Best Quality" }
    ]
  }
}
```

### 2. Download Media File
- **Endpoint**: `POST /api/download`
- **Body**:
```json
{
  "url": "https://www.youtube.com/watch?v=VIDEO_ID",
  "formatId": "137",
  "type": "video",
  "quality": "1080p"
}
```
- **Response**: Binary file stream attachment (`Content-Disposition: attachment`).

---

## 🔒 Operational Security Notes

- **Command Injection Prevention**: Input URLs are validated against strict YouTube URL domain regular expressions. `yt-dlp` commands are executed using parameter arrays without invoking shell commands.
- **Server Storage Management**: Downloads are isolated using unique temporary files and piped to the HTTP response stream. On stream completion (`res.on('finish')` or `res.on('close')`), `fs.unlink()` deletes the temporary file.
