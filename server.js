const express = require('express');
const cors = require('cors');
const ytdlp = require('yt-dlp-exec');

const app = express();
app.use(cors());
app.use(express.json());

const cache = new Map();
const CACHE_TTL = 10 * 60 * 1000;

app.get('/', (req, res) => {
  res.send('WSY Video API is running!');
});

app.post('/api/download', async (req, res) => {
  const { url, format } = req.body;

  if (!url || !/^https?:\/\//i.test(url)) {
    return res.status(400).json({ error: 'Valid URL required' });
  }

  const cacheKey = `${url}|${format}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.time < CACHE_TTL) {
    return res.json({ downloadUrl: cached.downloadUrl, cached: true });
  }

  let ytdlpFormat = 'b[ext=mp4]/b';
  if (format === '1080p') ytdlpFormat = 'b[height<=1080][ext=mp4]/b[height<=1080]/b';
  if (format === '720p') ytdlpFormat = 'b[height<=720][ext=mp4]/b[height<=720]/b';
  if (format === '480p') ytdlpFormat = 'b[height<=480][ext=mp4]/b[height<=480]/b';
  if (format === 'audio') ytdlpFormat = 'ba/b';

  try {
    const output = await ytdlp(url, {
      getUrl: true,
      noPlaylist: true,
      noWarnings: true,
      skipDownload: true,
      noCheckCertificates: true,
      format: ytdlpFormat,
    });

    const downloadUrl = String(output).trim().split('\n')[0];
    if (!downloadUrl || !/^https?:\/\//i.test(downloadUrl)) {
      return res.status(404).json({ error: 'Direct download link nahi mila.' });
    }

    cache.set(cacheKey, { downloadUrl, time: Date.now() });
    res.json({ downloadUrl });
  } catch (err) {
    const msg = (err.stderr || err.message || 'Unknown error').slice(0, 200);
    console.error('YT-DLP ERROR:', msg);
    res.status(500).json({ error: msg });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server running on port ' + PORT));
