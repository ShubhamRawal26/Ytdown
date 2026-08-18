# YouTube Downloader Pro — Browser Extension (Manifest V3)

This browser extension integrates directly into YouTube (`youtube.com`), adding a native **"DOWNLOAD HD / MP3"** button directly to YouTube video pages, and providing an action toolbar popup for quick 1-click conversions.

> **Note**: Your main web application remains 100% intact! This extension connects to your running local server (`http://localhost:3000`).

---

## Features

1. **In-Page YouTube Integration**:
   - Injects a red **"DOWNLOAD HD / MP3"** button right next to YouTube's native Subscribe & Share buttons on `youtube.com/watch` pages and Shorts.
   - Clicking the button opens a floating YouTube-themed modal where you can select 4K, 1080p, 720p, or 320kbps MP3 audio, and download directly.

2. **Toolbar Popup Window**:
   - Click the extension icon in your browser toolbar while watching any YouTube video.
   - Automatically detects current active video tab, fetches metadata, and lets you download in 1 click.

---

## How to Install in Google Chrome / Brave / Edge

1. Open your browser and go to the Extensions page:
   - **Chrome**: `chrome://extensions/`
   - **Brave**: `brave://extensions/`
   - **Edge**: `edge://extensions/`

2. Enable **Developer mode** toggle switch (top-right corner).

3. Click **"Load unpacked"** (or *Load unpacked extension*).

4. Select the `extension` folder inside this repository:
   ```
   c:\Users\asus\OneDrive\Desktop\MyAllRepo\Ytdown\extension
   ```

5. Make sure your local server is running:
   ```bash
   npm run dev
   ```

6. Open any YouTube video e.g. `https://www.youtube.com/watch?v=dQw4w9WgXcQ`. You will see the new red **"DOWNLOAD HD / MP3"** button injected right onto YouTube!
