const http = require('http');

const server = require('./server.js');

setTimeout(() => {
  http.get('http://127.0.0.1:8080/health', (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      console.log('Health check response:', data);
      if (res.statusCode === 200) {
        console.log('TEST PASSED');
        process.exit(0);
      } else {
        console.log('TEST FAILED');
        process.exit(1);
      }
    });
  }).on('error', (err) => {
    console.error('TEST ERROR', err);
    process.exit(1);
  });
}, 1000);
