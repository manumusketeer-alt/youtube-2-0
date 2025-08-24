import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';
import mime from 'mime-types';
import initDb, { getDb } from './db.js';
import { transcodeToHLS } from './ffmpeg.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5173;
const UPLOAD_DIR = path.resolve(__dirname, process.env.UPLOAD_DIR || 'uploads');
const HLS_OUTPUT_DIR = path.resolve(__dirname, process.env.HLS_OUTPUT_DIR || 'public/streams');
const PUBLIC_BASE = process.env.PUBLIC_BASE || '';

await initDb();

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files (client + public assets)
app.use('/streams', express.static(path.join(__dirname, 'public/streams')));
app.use('/', express.static(path.join(__dirname, '../client')));

// Multer storage (disk)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.' + (mime.extension(file.mimetype) || 'mp4');
    cb(null, uuidv4() + ext);
  }
});
const upload = multer({ storage });

// Upload endpoint
app.post('/api/upload', upload.single('video'), async (req, res) => {
  try {
    const { title = 'Untitled', description = '' } = req.body;
    if (!req.file) return res.status(400).json({ error: 'Missing file' });
    const id = uuidv4();
    const createdAt = Date.now();

    const videoDir = path.join(HLS_OUTPUT_DIR, id);
    await transcodeToHLS(req.file.path, videoDir);

    const db = await getDb();
    const hlsPublicPath = path.posix.join('/streams', id, 'index.m3u8');
    await db.run(
      'INSERT INTO videos (id, title, description, createdAt, views, hlsPath, poster) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, title, description, createdAt, 0, hlsPublicPath, null]
    );

    res.json({ id, title, description, createdAt, hlsPath: hlsPublicPath });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// List videos
app.get('/api/videos', async (req, res) => {
  const db = await getDb();
  const rows = await db.all('SELECT * FROM videos ORDER BY createdAt DESC');
  res.json(rows);
});

// Get single video
app.get('/api/videos/:id', async (req, res) => {
  const { id } = req.params;
  const db = await getDb();
  const row = await db.get('SELECT * FROM videos WHERE id = ?', [id]);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(row);
});

// Increment views
app.post('/api/videos/:id/view', async (req, res) => {
  const { id } = req.params;
  const db = await getDb();
  await db.run('UPDATE videos SET views = views + 1 WHERE id = ?', [id]);
  res.json({ ok: true });
});

// Fallback to index.html (client router-less simple pages)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

app.listen(PORT, () => {
  console.log('Server on http://localhost:' + PORT);
  console.log('Open http://localhost:' + PORT + ' in your browser.');
});
