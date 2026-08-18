const fs = require('fs');
const path = require('path');

// Simple PNG generator for 16x16, 48x48, 128x128 red play button icons
// Uses minimalist valid PNG buffer encoding
function createRedPlayIconPNG(size) {
  // SVG Icon string
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 128">
    <rect width="128" height="128" rx="28" fill="#FF0000"/>
    <polygon points="50,34 92,64 50,94" fill="#FFFFFF"/>
  </svg>`;
  return svg;
}

// Write SVG icons which Chrome extensions natively support or fallback SVG files
const dir = __dirname;
fs.writeFileSync(path.join(dir, 'icon.svg'), createRedPlayIconPNG(128));
console.log('Generated extension/icon.svg icon file.');
