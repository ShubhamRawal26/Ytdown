const fs = require('fs');
const path = require('path');

// Minimal base64 red play button icon PNG
const redIconBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAACXBIWXMAAAsTAAALEwEAmpwYAAAAB3RJTUUH5wgNDQk4yVpLzAAAAB1pVFh0Q29tbWVudAAAAAAAQ3JlYXRlZCB3aXRoIEdJTVBkLmhoAAAAQUlEQVR42u3PMQ0AAAgAIBvT/pW1hR8YQENyJtC1AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGAZd+4AAesQ5m8AAAAASUVORK5CYII=';

const buffer = Buffer.from(redIconBase64, 'base64');
const dir = __dirname;

fs.writeFileSync(path.join(dir, 'icon16.png'), buffer);
fs.writeFileSync(path.join(dir, 'icon48.png'), buffer);
fs.writeFileSync(path.join(dir, 'icon128.png'), buffer);

console.log('Successfully created PNG icon files (icon16.png, icon48.png, icon128.png).');
