// YouTube Downloader Pro — Content Script Injected on YouTube

(function () {
  'use strict';

  let currentVideoUrl = '';
  let activeModal = null;
  const dismissedUrls = new Set();
  const SERVER_BASE = 'http://localhost:3000';

  // Watch for YouTube SPA Page Navigations & Video Play Events
  const observer = new MutationObserver(() => {
    handleAutoDetection();
  });

  observer.observe(document.body, { childList: true, subtree: true });

  // Native YouTube Event Listeners for seamless auto-popup trigger
  window.addEventListener('yt-navigate-finish', handleAutoDetection);
  document.addEventListener('play', (e) => {
    if (e.target && e.target.tagName === 'VIDEO') {
      handleAutoDetection(true);
    }
  }, true);

  // Keyboard Escape listener to close modal easily
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeModal) {
      dismissModal();
    }
  });

  // Initial check on script injection
  handleAutoDetection();

  function handleAutoDetection(fromPlayEvent = false) {
    const isWatchPage = window.location.pathname === '/watch' || window.location.pathname.startsWith('/shorts/');
    if (!isWatchPage) return;

    const newUrl = window.location.href;

    // Check if video URL changed or first load
    if (newUrl !== currentVideoUrl) {
      currentVideoUrl = newUrl;
      
      // Inject native button on YouTube page
      setTimeout(injectDownloadButton, 800);

      // Auto-open download popup modal if not previously dismissed by user
      if (!dismissedUrls.has(currentVideoUrl)) {
        setTimeout(() => {
          if (!activeModal && !dismissedUrls.has(currentVideoUrl)) {
            openDownloadModal(currentVideoUrl, true);
          }
        }, 1000);
      }
    } else {
      // Ensure button is present
      if (!document.querySelector('.yt-downloader-ext-btn')) {
        injectDownloadButton();
      }
    }
  }

  function injectDownloadButton() {
    if (document.querySelector('.yt-downloader-ext-btn')) return;

    const targetContainers = [
      '#top-level-buttons-computed',
      '#owner',
      '#actions-inner',
      '.ytd-watch-metadata #actions',
      '#subscribe-button'
    ];

    let targetEl = null;
    for (const selector of targetContainers) {
      targetEl = document.querySelector(selector);
      if (targetEl) break;
    }

    if (!targetEl) return;

    const btn = document.createElement('button');
    btn.className = 'yt-downloader-ext-btn';
    btn.type = 'button';
    btn.innerHTML = `
      <svg viewBox="0 0 24 24"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
      <span>DOWNLOAD HD / MP3</span>
    `;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openDownloadModal(window.location.href, false);
    });

    targetEl.appendChild(btn);
  }

  async function openDownloadModal(url, isAutoOpened = false) {
    if (activeModal) activeModal.remove();

    const overlay = document.createElement('div');
    overlay.className = 'ytd-ext-overlay';

    overlay.innerHTML = `
      <div class="ytd-ext-modal">
        <div class="ytd-ext-header">
          <div class="ytd-ext-brand">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#FF0000"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
            <span>YouTube Downloader Pro</span>
            ${isAutoOpened ? '<span class="auto-tag">AUTO DETECTED</span>' : ''}
          </div>
          <button type="button" class="ytd-ext-close-btn" title="Close Popup (Esc)">&times;</button>
        </div>

        <div class="ytd-ext-body">
          <div class="ytd-ext-loading" style="text-align: center; padding: 30px; font-weight: bold; color: #FF0000;">
            Auto-Detecting Video & Fetching Formats...
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    activeModal = overlay;

    overlay.querySelector('.ytd-ext-close-btn').addEventListener('click', dismissModal);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) dismissModal();
    });

    try {
      const metaData = await fetchMetadataViaExtension(url);
      renderModalContent(overlay, metaData);
    } catch (err) {
      const body = overlay.querySelector('.ytd-ext-body');
      body.innerHTML = `
        <div style="color: #FF0000; padding: 20px; text-align: center; line-height: 1.5;">
          <strong>Error:</strong> ${err.message}<br>
          <small style="color: #606060;">Please verify that node server is running on <code>http://localhost:3000</code>.</small>
        </div>
      `;
    }
  }

  // Uses Extension Background Worker to bypass HTTPS mixed content & CORS restrictions on YouTube
  function fetchMetadataViaExtension(url) {
    return new Promise((resolve, reject) => {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime.sendMessage({ action: 'FETCH_INFO', url }, (response) => {
          if (chrome.runtime.lastError) {
            console.warn('Extension background warning, using direct fetch:', chrome.runtime.lastError.message);
            directFetchInfo(url).then(resolve).catch(reject);
          } else if (response && response.success) {
            resolve(response.data);
          } else {
            const err = response && response.error ? response.error : 'Failed to fetch video metadata from local server.';
            reject(new Error(err));
          }
        });
      } else {
        directFetchInfo(url).then(resolve).catch(reject);
      }
    });
  }

  async function directFetchInfo(url) {
    const res = await fetch(`${SERVER_BASE}/api/info`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Make sure local server is running on http://localhost:3000');
    }
    return data.data;
  }

  function dismissModal() {
    if (activeModal) {
      activeModal.remove();
      activeModal = null;
    }
    if (currentVideoUrl) {
      dismissedUrls.add(currentVideoUrl);
    }
  }

  function renderModalContent(overlay, meta) {
    const body = overlay.querySelector('.ytd-ext-body');
    let activeType = 'video';
    let selectedFormat = meta.videoOptions && meta.videoOptions[0] ? meta.videoOptions[0] : null;

    body.innerHTML = `
      <div class="ytd-ext-preview">
        <img class="ytd-ext-thumb" src="${meta.thumbnail}" alt="Thumbnail">
        <div class="ytd-ext-details">
          <div class="ytd-ext-title">${meta.title}</div>
          <div class="ytd-ext-author">Channel: ${meta.uploader} &bull; ${meta.duration}</div>
        </div>
      </div>

      <div class="ytd-ext-tabs">
        <button type="button" class="ytd-ext-tab tab-v active">VIDEO (MP4)</button>
        <button type="button" class="ytd-ext-tab tab-a">AUDIO (MP3)</button>
      </div>

      <div class="ytd-ext-grid format-grid-container"></div>

      <div class="ytd-ext-actions">
        <button type="button" class="ytd-ext-btn-download">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
          <span class="dl-text">START DIRECT DOWNLOAD</span>
        </button>
        <button type="button" class="ytd-ext-btn-preview">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
          <span>WATCH PREVIEW</span>
        </button>
        <button type="button" class="ytd-ext-btn-website">
          <span>OPEN ON WEBSITE</span>
        </button>
      </div>

      <div class="ytd-ext-player-box hidden" style="margin-top: 14px; background: #000; border-radius: 12px; overflow: hidden;">
        <video class="ytd-ext-video-player" controls style="width: 100%; aspect-ratio: 16/9; display: block;"></video>
      </div>
    `;

    const grid = body.querySelector('.format-grid-container');
    const tabV = body.querySelector('.tab-v');
    const tabA = body.querySelector('.tab-a');
    const dlBtn = body.querySelector('.ytd-ext-btn-download');
    const previewBtn = body.querySelector('.ytd-ext-btn-preview');
    const webBtn = body.querySelector('.ytd-ext-btn-website');
    const playerBox = body.querySelector('.ytd-ext-player-box');
    const videoPlayer = body.querySelector('.ytd-ext-video-player');

    function renderGrid() {
      grid.innerHTML = '';
      const list = activeType === 'video' ? (meta.videoOptions || []) : (meta.audioOptions || []);

      list.forEach((opt) => {
        const card = document.createElement('div');
        card.className = `ytd-ext-option ${selectedFormat && selectedFormat.formatId === opt.formatId ? 'selected' : ''}`;
        
        const title = activeType === 'video' ? opt.resolution : opt.label;
        const size = opt.filesize || 'Variable';

        card.innerHTML = `
          <div class="ytd-ext-opt-res">${title}</div>
          <div class="ytd-ext-opt-meta">${size}</div>
        `;

        card.addEventListener('click', () => {
          grid.querySelectorAll('.ytd-ext-option').forEach(c => c.classList.remove('selected'));
          card.classList.add('selected');
          selectedFormat = opt;
        });

        grid.appendChild(card);
      });
    }

    renderGrid();

    tabV.addEventListener('click', () => {
      activeType = 'video';
      tabV.classList.add('active');
      tabA.classList.remove('active');
      selectedFormat = meta.videoOptions ? meta.videoOptions[0] : null;
      renderGrid();
    });

    tabA.addEventListener('click', () => {
      activeType = 'audio';
      tabA.classList.add('active');
      tabV.classList.remove('active');
      selectedFormat = meta.audioOptions ? meta.audioOptions[0] : null;
      renderGrid();
    });

    dlBtn.addEventListener('click', () => {
      if (!selectedFormat) return;

      const downloadUrl = `${SERVER_BASE}/api/download?url=${encodeURIComponent(meta.url)}&formatId=${encodeURIComponent(selectedFormat.formatId)}&type=${encodeURIComponent(activeType)}&quality=${encodeURIComponent(selectedFormat.resolution || selectedFormat.type || 'best')}&title=${encodeURIComponent(meta.title)}`;

      window.open(downloadUrl, '_blank');

      dlBtn.querySelector('.dl-text').textContent = 'DOWNLOAD STARTED!';
      setTimeout(() => {
        dismissModal();
      }, 1500);
    });

    previewBtn.addEventListener('click', () => {
      if (!selectedFormat) return;
      const streamUrl = `${SERVER_BASE}/api/stream?url=${encodeURIComponent(meta.url)}&formatId=${encodeURIComponent(selectedFormat.formatId)}&type=${encodeURIComponent(activeType)}&quality=${encodeURIComponent(selectedFormat.resolution || 'best')}`;
      
      videoPlayer.src = streamUrl;
      videoPlayer.load();
      videoPlayer.play().catch(() => {});
      playerBox.classList.remove('hidden');
    });

    webBtn.addEventListener('click', () => {
      window.open(`${SERVER_BASE}/?url=${encodeURIComponent(meta.url)}`, '_blank');
    });
  }
})();
