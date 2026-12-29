const express = require('express');
const cors = require('cors');
const ytdlp = require('yt-dlp-exec');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('WSY Video API is running!');
});

app.post('/api/download', async (req, res) => {
  const { url, format } = req.body;

  if (!url || !/^https?:\/\//i.test(url)) {
    return res.status(400).json({ error: 'Valid URL required' });
  }

  let ytdlpFormat = 'best[ext=mp4]/best';
  if (format === '1080p') ytdlpFormat = 'best[height<=1080][ext=mp4]/best';
  if (format === '720p') ytdlpFormat = 'best[height<=720][ext=mp4]/best';
  if (format === '480p') ytdlpFormat = 'best[height<=480][ext=mp4]/best';
  if (format === 'audio') ytdlpFormat = 'bestaudio/best';

  try {
    const info = await ytdlp(url, {
      dumpSingleJson: true,
      noWarnings: true,
      format: ytdlpFormat,
    });

    const downloadUrl = info.url || (info.formats && info.formats[info.formats.length - 1]?.url);
    if (!downloadUrl) {
      return res.status(404).json({ error: 'Download link nahi mila' });
    }

    res.json({ title: info.title || 'video', downloadUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Video fetch karne mein error aaya.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server running on port ' + PORT));
