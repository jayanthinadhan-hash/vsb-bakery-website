'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { DATA_DIR } = require('./db');

// Public product photos (served at /uploads) vs. private student ID documents (never served statically).
// Both live under DATA_DIR so they survive redeploys on hosts with a persistent disk.
const PUBLIC_UPLOADS = path.join(DATA_DIR, 'uploads');
const PRIVATE_UPLOADS = path.join(DATA_DIR, 'private-uploads');
fs.mkdirSync(PUBLIC_UPLOADS, { recursive: true });
fs.mkdirSync(PRIVATE_UPLOADS, { recursive: true });

const TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

function uploader(dir, maxMB = 5) {
  return multer({
    storage: multer.diskStorage({
      destination: dir,
      filename: (_req, file, cb) => cb(null, crypto.randomBytes(12).toString('hex') + TYPES[file.mimetype])
    }),
    limits: { fileSize: maxMB * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => TYPES[file.mimetype] ? cb(null, true) : cb(new Error('Please upload a JPG, PNG or WebP image.'))
  });
}

// Check magic bytes so a renamed non-image file is rejected.
function looksLikeImage(file) {
  const buf = Buffer.alloc(12);
  const fd = fs.openSync(file, 'r');
  fs.readSync(fd, buf, 0, 12, 0);
  fs.closeSync(fd);
  const hex = buf.toString('hex');
  return hex.startsWith('ffd8ff') || hex.startsWith('89504e47') || (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP');
}

module.exports = {
  PUBLIC_UPLOADS, PRIVATE_UPLOADS, looksLikeImage,
  productUpload: uploader(PUBLIC_UPLOADS, 15), // shrunk to WebP after upload
  studentIdUpload: uploader(PRIVATE_UPLOADS)
};
