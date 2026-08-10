const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, 'assets', 'resources', 'textures');
if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
}

function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

// 1. Glossy Block (128x128) - White Base for Tinting
const canvasBlock = createCanvas(128, 128);
const ctxBlock = canvasBlock.getContext('2d');
// Base shadow
ctxBlock.shadowColor = 'rgba(0,0,0,0.5)';
ctxBlock.shadowBlur = 4;
ctxBlock.shadowOffsetY = 4;
ctxBlock.fillStyle = '#FFFFFF';
roundRect(ctxBlock, 8, 8, 112, 112, 24);
ctxBlock.fill();
ctxBlock.shadowColor = 'transparent';

// Top reflection
ctxBlock.fillStyle = 'rgba(255, 255, 255, 0.6)';
roundRect(ctxBlock, 16, 16, 96, 40, 16);
ctxBlock.fill();

// Bottom shading (Inner shadow simulation)
const grad = ctxBlock.createLinearGradient(0, 80, 0, 120);
grad.addColorStop(0, 'rgba(0,0,0,0)');
grad.addColorStop(1, 'rgba(0,0,0,0.3)');
ctxBlock.fillStyle = grad;
ctxBlock.globalCompositeOperation = 'source-atop'; // keep inside shape
roundRect(ctxBlock, 8, 8, 112, 112, 24);
ctxBlock.fill();

fs.writeFileSync(path.join(outDir, 'block.png'), canvasBlock.toBuffer('image/png'));

// 2. Empty Cell Inset (128x128)
const canvasCell = createCanvas(128, 128);
const ctxCell = canvasCell.getContext('2d');
ctxCell.fillStyle = '#2A1813'; // Darker brown
roundRect(ctxCell, 8, 8, 112, 112, 16);
ctxCell.fill();
// Inner shadow
ctxCell.lineWidth = 4;
ctxCell.strokeStyle = '#1D0D09';
ctxCell.stroke();
fs.writeFileSync(path.join(outDir, 'cell.png'), canvasCell.toBuffer('image/png'));

// 3. Panel Background (256x256 9-sliceable)
const canvasPanel = createCanvas(256, 256);
const ctxPanel = canvasPanel.getContext('2d');
ctxPanel.shadowColor = 'rgba(0,0,0,0.6)';
ctxPanel.shadowBlur = 12;
ctxPanel.shadowOffsetY = 8;
ctxPanel.fillStyle = '#3E2723';
roundRect(ctxPanel, 16, 16, 224, 224, 32);
ctxPanel.fill();
ctxPanel.shadowColor = 'transparent';
// subtle highlight
ctxPanel.strokeStyle = 'rgba(255,255,255,0.1)';
ctxPanel.lineWidth = 2;
roundRect(ctxPanel, 18, 18, 220, 220, 30);
ctxPanel.stroke();
fs.writeFileSync(path.join(outDir, 'panel.png'), canvasPanel.toBuffer('image/png'));

// 4. Rounded Button (256x128 9-sliceable) - White Base for Tinting
const canvasBtn = createCanvas(256, 128);
const ctxBtn = canvasBtn.getContext('2d');
ctxBtn.shadowColor = 'rgba(0,0,0,0.5)';
ctxBtn.shadowBlur = 8;
ctxBtn.shadowOffsetY = 8;
ctxBtn.fillStyle = '#FFFFFF';
roundRect(ctxBtn, 16, 16, 224, 96, 48); // Pill shape
ctxBtn.fill();
ctxBtn.shadowColor = 'transparent';

// 3D bottom edge
ctxBtn.fillStyle = 'rgba(0,0,0,0.3)';
ctxBtn.globalCompositeOperation = 'source-atop';
ctxBtn.fillRect(0, 80, 256, 48);
// Top gloss
ctxBtn.fillStyle = 'rgba(255,255,255,0.7)';
roundRect(ctxBtn, 24, 24, 208, 40, 24);
ctxBtn.fill();
fs.writeFileSync(path.join(outDir, 'button.png'), canvasBtn.toBuffer('image/png'));

// 5. App Background (720x1280) - Wooden Gradient
const canvasBg = createCanvas(720, 1280);
const ctxBg = canvasBg.getContext('2d');
const bgGrad = ctxBg.createLinearGradient(0, 0, 0, 1280);
bgGrad.addColorStop(0, '#5D4037');
bgGrad.addColorStop(1, '#3E2723');
ctxBg.fillStyle = bgGrad;
ctxBg.fillRect(0, 0, 720, 1280);
// add some stripes
ctxBg.fillStyle = 'rgba(0,0,0,0.05)';
for(let i=0; i<720; i+=40) {
    ctxBg.fillRect(i, 0, 20, 1280);
}
fs.writeFileSync(path.join(outDir, 'bg.png'), canvasBg.toBuffer('image/png'));

console.log("Assets generated successfully!");
