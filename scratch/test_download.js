const { getVideoMetadata, processDownload } = require('../utils/ytdlp');

async function test() {
  try {
    const testUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    console.log('Fetching metadata for:', testUrl);
    const meta = await getVideoMetadata(testUrl);
    console.log('Metadata title:', meta.title);
    console.log('Video options:', meta.videoOptions);

    if (meta.videoOptions.length > 0) {
      const selected = meta.videoOptions[0];
      console.log('Testing download for format:', selected);
      
      const mockRes = {
        setHeader: (k, v) => console.log(`Header: ${k} = ${v}`),
        on: (ev, cb) => {},
        status: (code) => { console.log('Status code:', code); return mockRes; },
        json: (data) => console.log('JSON response:', data)
      };

      // Mock write stream
      const fs = require('fs');
      const writable = new (require('stream').Writable)({
        write(chunk, encoding, callback) {
          callback();
        }
      });
      mockRes.pipe = (stream) => {};

      await processDownload(testUrl, {
        formatId: selected.formatId,
        type: 'video',
        quality: selected.resolution
      }, mockRes);

      console.log('TEST COMPLETED SUCCESSFULLY!');
    }
  } catch (err) {
    console.error('TEST ERROR TRACEBACK:');
    console.error(err);
  }
}

test();
