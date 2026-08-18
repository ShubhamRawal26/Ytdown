// Background Service Worker for YouTube Downloader Pro Extension

const SERVER_BASE = 'http://localhost:3000';

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'FETCH_INFO') {
    fetchVideoInfo(request.url)
      .then(data => sendResponse({ success: true, data }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true; // Keep message channel open for async response
  }

  if (request.action === 'TRIGGER_DOWNLOAD') {
    startDownload(request.payload)
      .then(() => sendResponse({ success: true }))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true;
  }
});

async function fetchVideoInfo(url) {
  const res = await fetch(`${SERVER_BASE}/api/info`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url })
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || 'Failed to extract video information from local server.');
  }
  return json.data;
}

async function startDownload({ url, formatId, type, quality, filename }) {
  const downloadUrl = `${SERVER_BASE}/api/download`;

  // Use Chrome Downloads API to trigger browser download prompt
  try {
    const res = await fetch(downloadUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, formatId, type, quality })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Server processing error during download.');
    }

    const contentDisposition = res.headers.get('Content-Disposition');
    let outFilename = filename || `youtube_${Date.now()}.${type === 'audio' ? 'mp3' : 'mp4'}`;
    if (contentDisposition) {
      const match = contentDisposition.match(/filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/);
      if (match) {
        outFilename = decodeURIComponent(match[1] || match[2]);
      }
    }

    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);

    await chrome.downloads.download({
      url: blobUrl,
      filename: outFilename,
      saveAs: true
    });

  } catch (err) {
    console.error('Extension Download Error:', err);
    throw err;
  }
}
