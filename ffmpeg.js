import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Transcode a source video to HLS (m3u8 + ts segments)
 * Requires ffmpeg in PATH.
 * Returns: Promise that resolves when finished.
 */
export function transcodeToHLS(srcPath, destDir) {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(destDir, { recursive: true });
    const args = [
      '-y',
      '-i', srcPath,
      '-profile:v', 'baseline',
      '-level', '3.0',
      '-start_number', '0',
      '-hls_time', '4',
      '-hls_list_size', '0',
      '-f', 'hls',
      path.join(destDir, 'index.m3u8')
    ];
    const ff = spawn('ffmpeg', args, { stdio: 'inherit' });
    ff.on('error', reject);
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error('ffmpeg exited with code ' + code));
    });
  });
}
