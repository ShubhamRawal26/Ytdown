document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const themeToggle = document.getElementById('themeToggle');
  const sunIcon = themeToggle.querySelector('.sun-icon');
  const moonIcon = themeToggle.querySelector('.moon-icon');

  const urlForm = document.getElementById('urlForm');
  const videoUrlInput = document.getElementById('videoUrl');
  const clearInputBtn = document.getElementById('clearInputBtn');
  const fetchBtn = document.getElementById('fetchBtn');
  const urlError = document.getElementById('urlError');

  const cyberTerminalSection = document.getElementById('cyberTerminalSection');
  const terminalConsole = document.getElementById('terminalConsole');

  const resultSection = document.getElementById('resultSection');
  const metaThumbnail = document.getElementById('metaThumbnail');
  const metaDuration = document.getElementById('metaDuration');
  const metaTitle = document.getElementById('metaTitle');
  const metaAuthor = document.getElementById('metaAuthor');
  const metaViews = document.getElementById('metaViews');

  const tabVideo = document.getElementById('tabVideo');
  const tabAudio = document.getElementById('tabAudio');
  const videoFormatList = document.getElementById('videoFormatList');
  const audioFormatList = document.getElementById('audioFormatList');

  const downloadBtn = document.getElementById('downloadBtn');
  const downloadProgressContainer = document.getElementById('downloadProgressContainer');
  const progressBar = document.getElementById('progressBar');
  const progressPercentage = document.getElementById('progressPercentage');
  const progressStatus = document.getElementById('progressStatus');
  
  const downloadSuccessSection = document.getElementById('downloadSuccessSection');
  const downloadAnotherBtn = document.getElementById('downloadAnotherBtn');
  const toastContainer = document.getElementById('toastContainer');

  // Application State
  let currentMetadata = null;
  let activeTab = 'video';
  let selectedFormat = null;
  let terminalTaskInterval = null;

  /* ==========================================================================
     Theme Switcher
     ========================================================================== */
  const savedTheme = localStorage.getItem('cyber_theme') || 'dark';
  setTheme(savedTheme);

  themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
  });

  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('cyber_theme', theme);
    if (theme === 'light') {
      sunIcon.classList.add('hidden');
      moonIcon.classList.remove('hidden');
    } else {
      sunIcon.classList.remove('hidden');
      moonIcon.classList.add('hidden');
    }
  }

  /* ==========================================================================
     Fast Scrolling Real English Terminal Task Logger
     ========================================================================== */
  const realEnglishTasks = [
    'CONNECTING TO YOUTUBE HIGH-SPEED ENDPOINT...',
    'EXTRACTING ADAPTIVE VIDEO & AUDIO MANIFEST...',
    'BYPASSING CIPHER PROTECTION PROTOCOLS... COMPLETED',
    'PARSING AVAILABLE RESOLUTION STREAM CHUNKS...',
    'FETCHING HIGH-DEFINITION 1080P VIDEO CHUNKS... COMPLETED',
    'EXTRACTING 320KBPS HIGH-FIDELITY AUDIO STREAM... COMPLETED',
    'INITIALIZING FFMPEG ADAPTIVE STREAM MERGER... COMPLETED',
    'MERGING VIDEO & AUDIO PAYLOAD CHUNKS... COMPLETED',
    'FINALIZING HIGH-DEFINITION MP4 CONTAINER... COMPLETED',
    'DELIVERING PAYLOAD FILE STREAM TO BROWSER... COMPLETED'
  ];

  function startFastTerminalStream() {
    if (!terminalConsole) return;
    terminalConsole.innerHTML = '';
    let index = 0;

    if (terminalTaskInterval) clearInterval(terminalTaskInterval);

    terminalTaskInterval = setInterval(() => {
      const taskText = realEnglishTasks[index % realEnglishTasks.length];
      const timeStr = new Date().toLocaleTimeString();

      const line = document.createElement('div');
      line.className = 'console-line green';
      line.textContent = `[${timeStr}] [TASK_${(index + 1).toString().padStart(2, '0')}] ${taskText}`;

      terminalConsole.appendChild(line);
      terminalConsole.scrollTop = terminalConsole.scrollHeight;

      index++;
    }, 120);
  }

  function stopFastTerminalStream() {
    if (terminalTaskInterval) {
      clearInterval(terminalTaskInterval);
      terminalTaskInterval = null;
    }
  }

  function addConsoleLog(msg, isCompleted = false) {
    if (!terminalConsole) return;
    const line = document.createElement('div');
    line.className = `console-line ${isCompleted ? 'completed' : 'green'}`;
    line.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
    terminalConsole.appendChild(line);
    terminalConsole.scrollTop = terminalConsole.scrollHeight;
  }

  /* ==========================================================================
     Input Validation
     ========================================================================== */
  videoUrlInput.addEventListener('input', () => {
    const val = videoUrlInput.value.trim();
    if (val.length > 0) {
      clearInputBtn.classList.remove('hidden');
    } else {
      clearInputBtn.classList.add('hidden');
    }
    urlError.classList.add('hidden');
  });

  clearInputBtn.addEventListener('click', resetAllViews);

  function resetAllViews() {
    videoUrlInput.value = '';
    clearInputBtn.classList.add('hidden');
    urlError.classList.add('hidden');
    resultSection.classList.add('hidden');
    cyberTerminalSection.classList.add('hidden');
    downloadSuccessSection.classList.add('hidden');
    stopFastTerminalStream();
    currentMetadata = null;
    videoUrlInput.focus();
  }

  downloadAnotherBtn.addEventListener('click', () => {
    resetAllViews();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  function validateYoutubeUrl(url) {
    const youtubeRegex = /^(https?:\/\/)?(www\.|m\.)?(youtube\.com|youtu\.be)\/(watch\?v=|embed\/|v\/|shorts\/)?([a-zA-Z0-9_-]{11})(\S+)?$/;
    return youtubeRegex.test(url);
  }

  /* ==========================================================================
     Toast Notifications
     ========================================================================== */
  function showToast(message, type = 'error') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    const svgIcon = type === 'error'
      ? `<svg class="toast-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`
      : `<svg class="toast-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`;

    toast.innerHTML = `
      ${svgIcon}
      <span class="toast-message">${message}</span>
    `;

    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  /* ==========================================================================
     Fetch Video Metadata & Trigger Fast English Terminal Stream
     ========================================================================== */
  urlForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = videoUrlInput.value.trim();

    if (!url) {
      showInputError('ENTER A VALID TARGET YOUTUBE URL.');
      return;
    }

    if (!validateYoutubeUrl(url)) {
      showInputError('INVALID YOUTUBE TARGET URL.');
      return;
    }

    urlError.classList.add('hidden');
    downloadSuccessSection.classList.add('hidden');
    setLoadingState(fetchBtn, true);

    // Show Terminal & Start Fast English Text Stream
    cyberTerminalSection.classList.remove('hidden');
    startFastTerminalStream();

    try {
      const response = await fetch('/api/info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'FAILED TO EXTRACT MEDIA CHUNKS.');
      }

      currentMetadata = data.data;
      renderVideoMetadata(currentMetadata);

      addConsoleLog('[TASK_COMPLETE] METADATA & 1080P STREAMS EXTRACTED.', true);

      setTimeout(() => {
        resultSection.classList.remove('hidden');
        resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 300);

    } catch (err) {
      addConsoleLog(`[ERROR] ${err.message}`);
      showToast(err.message, 'error');
      showInputError(err.message);
    } finally {
      setLoadingState(fetchBtn, false);
    }
  });

  function showInputError(msg) {
    urlError.textContent = msg;
    urlError.classList.remove('hidden');
  }

  function setLoadingState(button, isLoading) {
    const textEl = button.querySelector('.btn-text');
    const spinnerEl = button.querySelector('.spinner');

    if (isLoading) {
      button.disabled = true;
      if (textEl) textEl.classList.add('hidden');
      if (spinnerEl) spinnerEl.classList.remove('hidden');
    } else {
      button.disabled = false;
      if (textEl) textEl.classList.remove('hidden');
      if (spinnerEl) spinnerEl.classList.add('hidden');
    }
  }

  /* ==========================================================================
     Render Metadata & Options
     ========================================================================== */
  function renderVideoMetadata(meta) {
    metaThumbnail.src = meta.thumbnail;
    metaDuration.textContent = meta.duration;
    metaTitle.textContent = meta.title;
    metaAuthor.textContent = meta.uploader.toUpperCase();
    metaViews.textContent = `${meta.viewCount} VIEWS`;

    renderFormatCards();
  }

  function renderFormatCards() {
    videoFormatList.innerHTML = '';
    audioFormatList.innerHTML = '';

    if (!currentMetadata) return;

    const vOpts = currentMetadata.videoOptions || [];
    if (vOpts.length === 0) {
      videoFormatList.innerHTML = '<p class="format-size">No video formats detected.</p>';
    } else {
      vOpts.forEach((opt, idx) => {
        const card = createFormatCard(opt, 'video', idx === 0);
        videoFormatList.appendChild(card);
      });
    }

    const aOpts = currentMetadata.audioOptions || [];
    aOpts.forEach((opt, idx) => {
      const card = createFormatCard(opt, 'audio', idx === 0 && vOpts.length === 0);
      audioFormatList.appendChild(card);
    });

    if (vOpts.length > 0) {
      selectedFormat = { ...vOpts[0], type: 'video' };
    } else if (aOpts.length > 0) {
      selectedFormat = { ...aOpts[0], type: 'audio' };
    }
  }

  function createFormatCard(opt, type, isDefaultSelected) {
    const card = document.createElement('div');
    const isUltra = opt.height && opt.height >= 2160;
    
    card.className = `format-card ${isUltra ? 'ultra-hd' : ''} ${isDefaultSelected ? 'selected' : ''}`;
    card.dataset.formatId = opt.formatId;
    card.dataset.type = type;
    card.dataset.quality = opt.resolution || opt.type || 'best';

    const titleText = type === 'video' ? opt.resolution : opt.label;
    const badgeText = opt.note ? opt.note : (type === 'audio' ? 'MP3' : 'MP4');
    const sizeText = opt.filesize || 'Variable size';

    let badgeClass = 'format-badge';
    if (badgeText.includes('8K') || badgeText.includes('4K')) {
      badgeClass += ' badge-4k';
    } else if (badgeText.includes('2K') || badgeText.includes('FULL HD')) {
      badgeClass += ' badge-1080p';
    }

    card.innerHTML = `
      <div class="format-title">
        <span>${titleText}</span>
        <span class="${badgeClass}">${badgeText}</span>
      </div>
      <div class="format-size">${sizeText}</div>
    `;

    card.addEventListener('click', () => {
      const parent = type === 'video' ? videoFormatList : audioFormatList;
      parent.querySelectorAll('.format-card').forEach(c => c.classList.remove('selected'));
      
      card.classList.add('selected');
      selectedFormat = {
        formatId: opt.formatId,
        type: type,
        quality: opt.resolution || opt.type || 'best',
        ext: opt.ext
      };
    });

    return card;
  }

  /* ==========================================================================
     Tab Switcher
     ========================================================================== */
  tabVideo.addEventListener('click', () => {
    activeTab = 'video';
    tabVideo.classList.add('active');
    tabAudio.classList.remove('active');
    videoFormatList.classList.remove('hidden');
    audioFormatList.classList.add('hidden');

    const firstVideoCard = videoFormatList.querySelector('.format-card');
    if (firstVideoCard) firstVideoCard.click();
  });

  tabAudio.addEventListener('click', () => {
    activeTab = 'audio';
    tabAudio.classList.add('active');
    tabVideo.classList.remove('active');
    audioFormatList.classList.remove('hidden');
    videoFormatList.classList.add('hidden');

    const firstAudioCard = audioFormatList.querySelector('.format-card');
    if (firstAudioCard) firstAudioCard.click();
  });

  /* ==========================================================================
     Download Stream Handler — Closes Terminal & Shows Big Success Heading
     ========================================================================== */
  downloadBtn.addEventListener('click', async () => {
    if (!currentMetadata || !selectedFormat) {
      showToast('SELECT A FORMAT BEFORE DOWNLOADING.', 'error');
      return;
    }

    const payload = {
      url: currentMetadata.url,
      formatId: selectedFormat.formatId,
      type: selectedFormat.type,
      quality: selectedFormat.quality
    };

    setLoadingState(downloadBtn, true);
    downloadProgressContainer.classList.remove('hidden');
    downloadSuccessSection.classList.add('hidden');
    updateProgress(15, '[TASK_START] INITIATING MATRIX STREAM...');

    // Open Cyber Terminal & Start English Task Stream
    cyberTerminalSection.classList.remove('hidden');
    startFastTerminalStream();

    let progress = 15;
    const progressTicker = setInterval(() => {
      if (progress < 95) {
        progress += Math.floor(Math.random() * 8) + 5;
        if (progress > 95) progress = 95;
        updateProgress(progress, `[DOWNLOADING] PARALLEL STREAM CHUNKS: ${progress}%`);
      }
    }, 100);

    try {
      const response = await fetch('/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'FAILED TO DELIVER MEDIA STREAM PAYLOAD.');
      }

      clearInterval(progressTicker);
      updateProgress(100, '[COMPLETED] DOWNLOAD FINISHED.');

      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = 'download.' + (selectedFormat.type === 'audio' ? 'mp3' : 'mp4');
      if (contentDisposition) {
        const match = contentDisposition.match(/filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/);
        if (match) {
          filename = decodeURIComponent(match[1] || match[2]);
        }
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = downloadUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadUrl);
      a.remove();

      showToast('FILE STREAM DELIVERED SUCCESSFULLY.', 'success');

      // CLOSE HACKING TERMINAL SCREEN & SHOW BIG SUCCESS HEADING CARD
      setTimeout(() => {
        cyberTerminalSection.classList.add('hidden');
        stopFastTerminalStream();
        downloadProgressContainer.classList.add('hidden');

        downloadSuccessSection.classList.remove('hidden');
        downloadSuccessSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 500);

    } catch (err) {
      clearInterval(progressTicker);
      showToast(err.message, 'error');
      updateProgress(0, 'DOWNLOAD FAILED.');
    } finally {
      setTimeout(() => {
        setLoadingState(downloadBtn, false);
      }, 600);
    }
  });

  function updateProgress(percent, statusText) {
    progressBar.style.width = `${percent}%`;
    progressPercentage.textContent = `${percent}%`;
    if (statusText) {
      progressStatus.textContent = statusText;
    }
  }
});
