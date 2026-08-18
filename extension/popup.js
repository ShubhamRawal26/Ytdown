document.addEventListener('DOMContentLoaded', () => {
  const popupUrlInput = document.getElementById('popupUrlInput');
  const detectTabBtn = document.getElementById('detectTabBtn');
  const fetchInfoBtn = document.getElementById('fetchInfoBtn');

  const popupLoading = document.getElementById('popupLoading');
  const popupError = document.getElementById('popupError');
  const popupContent = document.getElementById('popupContent');

  const popupThumb = document.getElementById('popupThumb');
  const popupTitle = document.getElementById('popupTitle');
  const popupChannel = document.getElementById('popupChannel');

  const tabVideo = document.getElementById('tabVideo');
  const tabAudio = document.getElementById('tabAudio');
  const formatGrid = document.getElementById('formatGrid');

  const popupDownloadBtn = document.getElementById('popupDownloadBtn');
  const popupPreviewBtn = document.getElementById('popupPreviewBtn');
  const openWebsiteBtn = document.getElementById('openWebsiteBtn');

  const popupPlayerBox = document.getElementById('popupPlayerBox');
  const popupVideoPlayer = document.getElementById('popupVideoPlayer');
  const closePopupPlayerBtn = document.getElementById('closePopupPlayerBtn');

  const SERVER_BASE = 'http://localhost:3000';
  let currentMetadata = null;
  let activeType = 'video';
  let selectedFormat = null;

  // Auto-detect current tab URL
  autoDetectTabUrl();

  detectTabBtn.addEventListener('click', autoDetectTabUrl);

  function autoDetectTabUrl() {
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs && tabs[0] && tabs[0].url) {
          const url = tabs[0].url;
          if (url.includes('youtube.com/') || url.includes('youtu.be/')) {
            popupUrlInput.value = url;
            fetchVideoInfo(url);
          }
        }
      });
    }
  }

  fetchInfoBtn.addEventListener('click', () => {
    const url = popupUrlInput.value.trim();
    if (!url) {
      showError('Please enter a YouTube video URL.');
      return;
    }
    fetchVideoInfo(url);
  });

  async function fetchVideoInfo(url) {
    popupError.classList.add('hidden');
    popupContent.classList.add('hidden');
    popupLoading.classList.remove('hidden');

    try {
      const res = await fetch(`${SERVER_BASE}/api/info`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Check local server at http://localhost:3000');
      }

      currentMetadata = data.data;
      renderMetadata(currentMetadata);
    } catch (err) {
      showError(err.message);
    } finally {
      popupLoading.classList.add('hidden');
    }
  }

  function renderMetadata(meta) {
    popupThumb.src = meta.thumbnail;
    popupTitle.textContent = meta.title;
    popupChannel.textContent = `${meta.uploader} • ${meta.duration}`;

    activeType = 'video';
    tabVideo.classList.add('active');
    tabAudio.classList.remove('active');
    selectedFormat = meta.videoOptions ? meta.videoOptions[0] : null;

    renderGrid();
    popupContent.classList.remove('hidden');
  }

  function renderGrid() {
    formatGrid.innerHTML = '';
    if (!currentMetadata) return;

    const list = activeType === 'video' ? (currentMetadata.videoOptions || []) : (currentMetadata.audioOptions || []);

    list.forEach(opt => {
      const card = document.createElement('div');
      card.className = `opt-card ${selectedFormat && selectedFormat.formatId === opt.formatId ? 'selected' : ''}`;
      
      const resText = activeType === 'video' ? opt.resolution : opt.label;
      const sizeText = opt.filesize || 'Variable';

      card.innerHTML = `
        <div class="opt-res">${resText}</div>
        <div class="opt-meta">${sizeText}</div>
      `;

      card.addEventListener('click', () => {
        formatGrid.querySelectorAll('.opt-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        selectedFormat = opt;
      });

      formatGrid.appendChild(card);
    });
  }

  tabVideo.addEventListener('click', () => {
    activeType = 'video';
    tabVideo.classList.add('active');
    tabAudio.classList.remove('active');
    selectedFormat = currentMetadata.videoOptions ? currentMetadata.videoOptions[0] : null;
    renderGrid();
  });

  tabAudio.addEventListener('click', () => {
    activeType = 'audio';
    tabAudio.classList.add('active');
    tabVideo.classList.remove('active');
    selectedFormat = currentMetadata.audioOptions ? currentMetadata.audioOptions[0] : null;
    renderGrid();
  });

  // Direct Download Trigger — Uses Chrome Downloads API for 100% reliable background downloading
  popupDownloadBtn.addEventListener('click', () => {
    if (!currentMetadata || !selectedFormat) return;

    const downloadUrl = `${SERVER_BASE}/api/download?url=${encodeURIComponent(currentMetadata.url)}&formatId=${encodeURIComponent(selectedFormat.formatId)}&type=${encodeURIComponent(activeType)}&quality=${encodeURIComponent(selectedFormat.resolution || selectedFormat.type || 'best')}&title=${encodeURIComponent(currentMetadata.title)}`;

    const ext = activeType === 'audio' ? (selectedFormat.ext || 'mp3') : 'mp4';
    const filename = `${sanitizeTitle(currentMetadata.title)}.${ext}`;

    if (typeof chrome !== 'undefined' && chrome.downloads) {
      chrome.downloads.download({
        url: downloadUrl,
        filename: filename,
        saveAs: true
      }, (downloadId) => {
        if (chrome.runtime.lastError) {
          console.warn('Chrome downloads API notice, using tab trigger:', chrome.runtime.lastError.message);
          window.open(downloadUrl, '_blank');
        }
      });
    } else {
      window.open(downloadUrl, '_blank');
    }

    popupDownloadBtn.querySelector('span').textContent = 'DOWNLOAD STARTED!';
    setTimeout(() => {
      popupDownloadBtn.querySelector('span').textContent = 'START DIRECT DOWNLOAD';
    }, 2500);
  });

  // Watch Preview inside Extension Popup Player
  if (popupPreviewBtn) {
    popupPreviewBtn.addEventListener('click', () => {
      if (!currentMetadata || !selectedFormat) return;

      const streamUrl = `${SERVER_BASE}/api/stream?url=${encodeURIComponent(currentMetadata.url)}&formatId=${encodeURIComponent(selectedFormat.formatId)}&type=${encodeURIComponent(activeType)}&quality=${encodeURIComponent(selectedFormat.resolution || 'best')}`;

      popupVideoPlayer.src = streamUrl;
      popupVideoPlayer.load();
      popupVideoPlayer.play().catch(() => {});
      popupPlayerBox.classList.remove('hidden');
    });
  }

  if (closePopupPlayerBtn) {
    closePopupPlayerBtn.addEventListener('click', () => {
      popupVideoPlayer.pause();
      popupVideoPlayer.removeAttribute('src');
      popupVideoPlayer.load();
      popupPlayerBox.classList.add('hidden');
    });
  }

  // Open on Website Direct View
  if (openWebsiteBtn) {
    openWebsiteBtn.addEventListener('click', () => {
      const targetUrl = currentMetadata ? currentMetadata.url : popupUrlInput.value;
      const webAppUrl = `${SERVER_BASE}/?url=${encodeURIComponent(targetUrl)}`;
      if (typeof chrome !== 'undefined' && chrome.tabs) {
        chrome.tabs.create({ url: webAppUrl });
      } else {
        window.open(webAppUrl, '_blank');
      }
    });
  }

  function sanitizeTitle(str) {
    return str.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim().substring(0, 60) || 'youtube_video';
  }

  function showError(msg) {
    popupError.textContent = msg;
    popupError.classList.remove('hidden');
  }
});
