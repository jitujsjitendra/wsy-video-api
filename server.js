const express = require('express');
const cors = require('cors');
const { spawn } = require('child_process');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('WSY Video API is running!');
});

// Direct file download stream endpoint
app.get('/api/download', (req, res) => {
  const url = String(req.query.url || '').trim();
  const format = String(req.query.format || '720p');

  if (!url || !/^https?:\/\//i.test(url)) {
    return res.status(400).send('Valid URL required');
  }

  let ytdlpFormat = 'b[ext=mp4]/b';
  let ext = 'mp4';
  if (format === '1080p') ytdlpFormat = 'b[height<=1080][ext=mp4]/b[height<=1080]/b';
  else if (format === '720p') ytdlpFormat = 'b[height<=720][ext=mp4]/b[height<=720]/b';
  else if (format === '480p') ytdlpFormat = 'b[height<=480][ext=mp4]/b[height<=480]/b';
  else if (format === 'audio') {
    ytdlpFormat = 'ba/b';
    ext = 'mp3';
  }

  // Browser ko force-download karne ke headers
  const filename = `wsy-video-${Date.now()}.${ext}`;
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Type', ext === 'mp3' ? 'audio/mpeg' : 'video/mp4');

  // yt-dlp binary ko directly stream karna (-o -)
  const ytdlpBin = path.join(__dirname, 'node_modules', 'yt-dlp-exec', 'bin', 'yt-dlp');
  const args = [
    '-f', ytdlpFormat,
    '--no-playlist',
    '--no-warnings',
    '--no-check-certificates',
    '-o', '-',
    url
  ];

  const proc = spawn(ytdlpBin, args);

  proc.stdout.pipe(res);

  proc.stderr.on('data', (chunk) => {
    console.error('YT-DLP:', chunk.toString());
  });

  proc.on('error', (err) => {
    console.error('Spawn error:', err);
    if (!res.headersSent) res.status(500).send('Server error');
  });

  proc.on('close', (code) => {
    if (code !== 0 && !res.headersSent) {
      res.status(500).send('Download failed. Video may be restricted.');
    }
  });

  // Agar user beech mein cancel kar de to process band karein
  req.on('close', () => {
    if (!proc.killed) proc.kill();
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server running on port ' + PORT));
