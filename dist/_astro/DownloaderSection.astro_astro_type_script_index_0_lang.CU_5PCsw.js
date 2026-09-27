document.addEventListener(`DOMContentLoaded`,()=>{let e=document.getElementById(`yt-downloader-form`),t=document.getElementById(`yt-url-input`),n=document.getElementById(`paste-btn`),r=document.getElementById(`error-box`),i=document.getElementById(`error-message`),a=document.getElementById(`loading-box`),o=document.getElementById(`result-box`);n?.addEventListener(`click`,async()=>{try{let e=await navigator.clipboard.readText();e&&(t.value=e.trim(),t.focus())}catch(e){console.warn(`Clipboard read failed:`,e)}}),e?.addEventListener(`submit`,async e=>{e.preventDefault(),await s()});let s=async()=>{let e=t.value.trim();if(!e){c(`Please paste or enter a valid YouTube video URL.`);return}l(),u(),o?.classList.add(`hidden`);try{let t=await(await fetch(`/api/info`,{method:`POST`,headers:{"Content-Type":`application/json`},body:JSON.stringify({url:e})})).json();if(d(),!t.success||!t.data){c(t.error||`Failed to analyze YouTube video. Please try again.`);return}p(t.data,e)}catch{d(),c(`Network error. Make sure the server is running.`)}};function c(e){r&&i&&(i.textContent=e,r.classList.remove(`hidden`))}function l(){r?.classList.add(`hidden`)}function u(){a?.classList.remove(`hidden`)}function d(){a?.classList.add(`hidden`)}function f(e){if(!e)return`N/A`;let t=Math.floor(e/60),n=Math.floor(e%60);return`${t}:${n<10?`0`:``}${n}`}function p(e,t){if(!o)return;let n=encodeURIComponent(t),r=encodeURIComponent(e.title||`youtube_video`),i=e.videoOptions&&e.videoOptions.length>0?e.videoOptions.map(e=>{let t=encodeURIComponent(e.formatId);return`
            <div class="flex items-center justify-between p-3.5 rounded-2xl bg-[#f9f9f9] dark:bg-[#222222] border border-black/5 dark:border-white/10 hover:border-[#ff0000] transition">
              <div class="flex items-center gap-3">
                <span class="px-2.5 py-1 text-xs font-mono font-bold rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300">${e.resolution||e.height+`p`}</span>
                <div>
                  <div class="text-sm font-bold text-[#0f0f0f] dark:text-white">${e.note||e.resolution} — MP4</div>
                  <div class="text-[11px] text-[#606060] dark:text-[#aaaaaa]">MP4 Container • ${e.filesize||`Variable size`}</div>
                </div>
              </div>
              <a href="/api/download?url=${n}&formatId=${t}&type=video&title=${r}"
                 download
                 class="px-4 py-2 text-xs font-bold bg-[#ff0000] hover:bg-[#cc0000] text-white rounded-full transition apple-btn-spring flex items-center gap-1.5 shadow-xs">
                <span>Download</span>
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
              </a>
            </div>`}).join(``):`<p class="p-4 text-sm text-[#606060] dark:text-[#aaaaaa] text-center">No video formats found for this video.</p>`,a=e.audioOptions&&e.audioOptions.length>0?e.audioOptions.map(e=>{let t=encodeURIComponent(e.formatId),i=(e.ext||e.type||`mp3`).toLowerCase();return`
            <div class="flex items-center justify-between p-3.5 rounded-2xl bg-[#f9f9f9] dark:bg-[#222222] border border-black/5 dark:border-white/10 hover:border-[#ff0000] transition">
              <div class="flex items-center gap-3">
                <span class="px-2.5 py-1 text-xs font-mono font-bold rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300">${i.toUpperCase()}</span>
                <div>
                  <div class="text-sm font-bold text-[#0f0f0f] dark:text-white">${e.label||`Audio Track`}</div>
                  <div class="text-[11px] text-[#606060] dark:text-[#aaaaaa]">High Quality Audio</div>
                </div>
              </div>
              <a href="/api/download?url=${n}&formatId=${t}&type=audio&quality=${encodeURIComponent(i)}&title=${r}"
                 download
                 class="px-4 py-2 text-xs font-bold bg-[#ff0000] hover:bg-[#cc0000] text-white rounded-full transition apple-btn-spring flex items-center gap-1.5 shadow-xs">
                <span>Download ${i.toUpperCase()}</span>
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
              </a>
            </div>`}).join(``):`<p class="p-4 text-sm text-[#606060] dark:text-[#aaaaaa] text-center">No audio formats found.</p>`,s=e.videoOptions&&e.videoOptions.length>0?encodeURIComponent(e.videoOptions[0].formatId):``,c=`/api/stream?url=${n}${s?`&formatId=`+s:``}`;o.innerHTML=`
        <div class="rounded-3xl bg-white dark:bg-[#181818] border border-black/10 dark:border-white/10 p-5 sm:p-7 apple-card-hover transition-colors duration-300">

          <!-- Video Metadata Header -->
          <div class="flex flex-col md:flex-row gap-6 items-start">
            <div class="relative w-full md:w-64 rounded-2xl overflow-hidden bg-black border border-black/5 dark:border-white/10 shrink-0 aspect-video">
              <img src="${e.thumbnail}" alt="${e.title}" class="w-full h-full object-cover" loading="lazy" />
              <span class="absolute bottom-2 right-2 bg-black/80 text-white text-[10px] font-mono font-bold px-2 py-0.5 rounded-full">
                ${f(e.durationSec)}
              </span>
            </div>

            <div class="flex-1 space-y-2.5">
              <div class="flex items-center gap-2">
                <span class="px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase rounded-full bg-red-500/10 text-[#ff0000]">YouTube</span>
                <span class="text-xs font-mono text-[#606060] dark:text-[#aaaaaa]">${e.viewCount||`N/A`}</span>
              </div>
              <h2 class="text-lg sm:text-xl font-bold text-[#0f0f0f] dark:text-white line-clamp-2 leading-snug">${e.title}</h2>
              <p class="text-xs text-[#606060] dark:text-[#aaaaaa] flex items-center gap-1.5 font-medium">
                <svg class="w-4 h-4 text-[#ff0000]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                Channel: <span class="text-[#0f0f0f] dark:text-white font-semibold">${e.uploader||`Creator`}</span>
              </p>

              <!-- In-Browser Preview -->
              <div class="pt-2">
                <a href="${c}" target="_blank"
                   class="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0f0f0f] dark:text-white bg-[#f9f9f9] dark:bg-[#282828] border border-black/5 dark:border-white/10 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition apple-btn-spring">
                  <svg class="w-3.5 h-3.5 text-[#ff0000] fill-current" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                  <span>Quick In-Browser Preview</span>
                </a>
                <p class="text-[10px] text-[#aaaaaa] mt-1.5 ml-1">⚠️ Preview buffers the full video first — may take a moment for long videos.</p>
              </div>
            </div>
          </div>

          <!-- Format Tabs -->
          <div class="mt-6 border-t border-black/10 dark:border-white/10 pt-6">
            <div class="flex items-center gap-2 border-b border-black/10 dark:border-white/10 pb-3 overflow-x-auto">

              <button type="button" class="tab-btn active px-4 py-2 text-xs sm:text-sm font-bold rounded-full bg-[#ff0000] text-white flex items-center gap-2 transition apple-btn-spring" data-tab="video-tab">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>
                <span>Video (MP4)</span>
              </button>

              <button type="button" class="tab-btn px-4 py-2 text-xs sm:text-sm font-semibold rounded-full text-[#606060] dark:text-[#aaaaaa] hover:bg-[#f9f9f9] dark:hover:bg-white/10 flex items-center gap-2 transition apple-btn-spring" data-tab="audio-tab">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12 0c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"/></svg>
                <span>Audio (MP3)</span>
              </button>

              <button type="button" class="tab-btn px-4 py-2 text-xs sm:text-sm font-semibold rounded-full text-[#606060] dark:text-[#aaaaaa] hover:bg-[#f9f9f9] dark:hover:bg-white/10 flex items-center gap-2 transition apple-btn-spring" data-tab="subtitles-tab">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                <span>Captions (.SRT)</span>
              </button>

              <button type="button" class="tab-btn px-4 py-2 text-xs sm:text-sm font-semibold rounded-full text-[#606060] dark:text-[#aaaaaa] hover:bg-[#f9f9f9] dark:hover:bg-white/10 flex items-center gap-2 transition apple-btn-spring" data-tab="thumbnail-tab">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                <span>HD Cover Art</span>
              </button>

            </div>

            <!-- Video Tab Panel -->
            <div id="video-tab" class="tab-panel mt-4 space-y-2">
              <div class="grid grid-cols-1 gap-2">${i}</div>
            </div>

            <!-- Audio Tab Panel -->
            <div id="audio-tab" class="tab-panel hidden mt-4 space-y-2">
              <div class="grid grid-cols-1 gap-2">${a}</div>
            </div>

            <!-- Subtitles Tab Panel -->
            <div id="subtitles-tab" class="tab-panel hidden mt-4">
              <div class="p-4 rounded-2xl bg-[#f9f9f9] dark:bg-[#222222] border border-black/5 dark:border-white/10 text-sm text-[#0f0f0f] dark:text-white">
                <p class="font-bold mb-1">Available Captions / Subtitles:</p>
                <p class="text-xs text-[#606060] dark:text-[#aaaaaa] mb-3">Download auto-generated or uploaded subtitles in SubRip (.SRT) or WebVTT (.VTT) format.</p>
                <div class="flex flex-wrap gap-2">
                  <a href="/api/download?url=${n}&type=subtitles&format=srt" target="_blank" class="px-4 py-2 text-xs font-bold bg-white dark:bg-[#282828] border border-black/10 dark:border-white/10 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#0f0f0f] dark:text-white transition apple-btn-spring">Download .SRT</a>
                  <a href="/api/download?url=${n}&type=subtitles&format=vtt" target="_blank" class="px-4 py-2 text-xs font-bold bg-white dark:bg-[#282828] border border-black/10 dark:border-white/10 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-[#0f0f0f] dark:text-white transition apple-btn-spring">Download .VTT</a>
                </div>
              </div>
            </div>

            <!-- Thumbnail Tab Panel -->
            <div id="thumbnail-tab" class="tab-panel hidden mt-4">
              <div class="p-4 rounded-2xl bg-[#f9f9f9] dark:bg-[#222222] border border-black/5 dark:border-white/10">
                <p class="text-xs text-[#606060] dark:text-[#aaaaaa] mb-3">Download high resolution YouTube thumbnail artwork:</p>
                <div class="flex flex-wrap gap-2">
                  <a href="${e.thumbnail}" target="_blank" download="thumbnail_maxres.jpg" class="px-4 py-2 text-xs font-bold bg-[#ff0000] hover:bg-[#cc0000] text-white rounded-full transition apple-btn-spring shadow-xs">Download Max Resolution HD Cover</a>
                </div>
              </div>
            </div>

          </div>
        </div>
      `,o.classList.remove(`hidden`);let l=o.querySelectorAll(`.tab-btn`),u=o.querySelectorAll(`.tab-panel`);l.forEach(e=>{e.addEventListener(`click`,()=>{let t=e.getAttribute(`data-tab`);l.forEach(e=>{e.classList.remove(`bg-[#ff0000]`,`text-white`),e.classList.add(`text-[#606060]`,`dark:text-[#aaaaaa]`,`hover:bg-[#f9f9f9]`,`dark:hover:bg-white/10`)}),e.classList.remove(`text-[#606060]`,`dark:text-[#aaaaaa]`,`hover:bg-[#f9f9f9]`,`dark:hover:bg-white/10`),e.classList.add(`bg-[#ff0000]`,`text-white`),u.forEach(e=>e.classList.add(`hidden`));let n=o.querySelector(`#${t}`);n&&n.classList.remove(`hidden`)})})}});