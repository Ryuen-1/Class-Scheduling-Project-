import express from 'express';
import fetch from 'node-fetch';

const router = express.Router();

// Simple image proxy: fetches an image and streams it back with permissive CORS
// Usage: /api/proxy-image?url=<encoded_url>
router.get('/proxy-image', async (req, res) => {
  try {
    const { url } = req.query;
    if (!url) return res.status(400).json({ success: false, message: 'Missing url parameter' });

    // Basic validation - only allow http/https
    if (!/^https?:\/\//i.test(url)) return res.status(400).json({ success: false, message: 'Invalid url' });

    const response = await fetch(url, { timeout: 10000 });
    if (!response.ok) return res.status(502).json({ success: false, message: 'Failed to fetch image' });

    const contentType = response.headers.get('content-type') || 'application/octet-stream';
    res.setHeader('Content-Type', contentType);
    // Allow cross-origin access for frontend html2canvas
    res.setHeader('Access-Control-Allow-Origin', '*');

    const buffer = await response.arrayBuffer();
    res.send(Buffer.from(buffer));
  } catch (err) {
    console.error('Image proxy error:', err.message || err);
    res.status(500).json({ success: false, message: 'Proxy error' });
  }
});

export default router;
