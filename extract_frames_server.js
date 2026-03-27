const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const FRAMES_DIR = path.join(__dirname, 'assets', 'frames');

// Ensure frames directory exists
if (!fs.existsSync(FRAMES_DIR)) {
    fs.mkdirSync(FRAMES_DIR, { recursive: true });
}

// Clear old frames
const oldFiles = fs.readdirSync(FRAMES_DIR);
for (const file of oldFiles) {
    fs.unlinkSync(path.join(FRAMES_DIR, file));
}

const server = http.createServer((req, res) => {
    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'OPTIONS, POST, GET');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    if (req.method === 'GET' && req.url === '/extract_frames.html') {
        const html = fs.readFileSync(path.join(__dirname, 'extract_frames.html'));
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(html);
        return;
    }

    if (req.method === 'GET' && req.url.startsWith('/assets/raw_files/')) {
        const videoPath = path.join(__dirname, req.url);
        if (fs.existsSync(videoPath)) {
            const video = fs.readFileSync(videoPath);
            res.writeHead(200, { 'Content-Type': 'video/mp4' });
            res.end(video);
            return;
        }
    }

    if (req.method === 'POST' && req.url === '/save-frame') {
        let body = '';
        // Increase payload limit for base64 images
        req.on('data', chunk => {
            body += chunk.toString();
        });
        req.on('end', () => {
            try {
                const data = JSON.parse(body);
                const { frameNumber, base64Image } = data;
                
                // Remove data URL prefix
                const base64Data = base64Image.replace(/^data:image\/jpeg;base64,/, "");
                
                const paddedNumber = String(frameNumber).padStart(4, '0');
                const filePath = path.join(FRAMES_DIR, `frame_${paddedNumber}.jpg`);
                
                fs.writeFileSync(filePath, base64Data, 'base64');
                console.log(`Saved frame ${paddedNumber}`);
                
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: true }));
            } catch (e) {
                console.error('Error saving frame:', e);
                res.writeHead(500);
                res.end(JSON.stringify({ error: e.message }));
            }
        });
        return;
    }

    res.writeHead(404);
    res.end('Not found');
});

server.listen(PORT, () => {
    console.log(`Frame extraction server running!`);
    console.log(`Please open http://localhost:${PORT}/extract_frames.html in your browser to begin extraction.`);
    console.log(`Waiting for frames...`);
});
