import QRCode from 'qrcode';
import { Ticket } from '@/lib/tickets';

export async function renderTicketImage(ticket: Ticket): Promise<HTMLCanvasElement> {
  const scale = 2; // render at 2x for crisp printing/sharing
  const W = 640;
  const H = 900;
  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  // Background
  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(0, 0, W, H);

  // Card
  const cardX = 28;
  const cardY = 28;
  const cardW = W - 56;
  const cardH = H - 56;
  const r = 28;
  roundRect(ctx, cardX, cardY, cardW, cardH, r);
  const grad = ctx.createLinearGradient(0, cardY, 0, cardY + cardH);
  grad.addColorStop(0, '#1c1c1c');
  grad.addColorStop(1, '#141414');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#2c2c2c';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top accent bar (green -> orange)
  const accent = ctx.createLinearGradient(cardX, 0, cardX + cardW, 0);
  accent.addColorStop(0, '#1ab553');
  accent.addColorStop(1, '#fe5411');
  ctx.fillStyle = accent;
  roundRect(ctx, cardX, cardY, cardW, 10, { tl: r, tr: r, bl: 0, br: 0 });
  ctx.fill();

  // Event name
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fe5411';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('ACHEKE FOOD BAZAR', W / 2, cardY + 72);
  ctx.fillStyle = '#a3a3a3';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText('2026', W / 2, cardY + 108);

  // Attendee name
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 34px system-ui, sans-serif';
  ctx.fillText(clip(ctx, ticket.full_name, cardW - 80), W / 2, cardY + 168);

  // Package badge
  const isStudent = ticket.package === 'student';
  const badgeLabel = isStudent ? 'STUDENT · STUDENT DISCOUNT' : 'GENERAL · PARTY DISCOUNT';
  ctx.font = '700 15px system-ui, sans-serif';
  const badgeW = ctx.measureText(badgeLabel).width + 48;
  const badgeY = cardY + 196;
  ctx.fillStyle = isStudent ? 'rgba(26,181,83,0.15)' : 'rgba(254,84,17,0.15)';
  roundRect(ctx, (W - badgeW) / 2, badgeY, badgeW, 34, 17);
  ctx.fill();
  ctx.strokeStyle = isStudent ? 'rgba(26,181,83,0.4)' : 'rgba(254,84,17,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = isStudent ? '#71e39a' : '#ffaa70';
  ctx.fillText(badgeLabel, W / 2, badgeY + 23);

  // Ticket number
  ctx.fillStyle = '#a3a3a3';
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(`TICKET #${ticket.ticket_number} OF 200`, W / 2, badgeY + 78);

  // Dashed divider
  const divY = cardY + 320;
  ctx.strokeStyle = '#2c2c2c';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(cardX + 24, divY);
  ctx.lineTo(cardX + cardW - 24, divY);
  ctx.stroke();
  ctx.setLineDash([]);
  // Notches
  ctx.fillStyle = '#0a0a0a';
  ctx.beginPath();
  ctx.arc(cardX, divY, 14, 0, Math.PI * 2);
  ctx.arc(cardX + cardW, divY, 14, 0, Math.PI * 2);
  ctx.fill();

  // QR code
  const qrSize = 300;
  const qrY = divY + 40;
  const qrDataUrl = await QRCode.toDataURL(ticket.ticket_code, {
    width: qrSize * scale,
    margin: 2,
    color: { dark: '#0a0a0a', light: '#ffffff' },
    errorCorrectionLevel: 'H',
  });
  const qrImg = await loadImage(qrDataUrl);
  ctx.drawImage(qrImg, (W - qrSize) / 2, qrY, qrSize, qrSize);

  // Ticket code
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 26px ui-monospace, monospace';
  ctx.fillText(ticket.ticket_code, W / 2, qrY + qrSize + 52);

  // Footer note
  ctx.fillStyle = '#525252';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('Scans exactly once · Keep it private', W / 2, qrY + qrSize + 84);

  return canvas;
}

function clip(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (clipped.length > 1 && ctx.measureText(clipped + '…').width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return clipped + '…';
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number | { tl: number; tr: number; bl: number; br: number }
) {
  const r = typeof radius === 'number' ? { tl: radius, tr: radius, bl: radius, br: radius } : radius;
  ctx.beginPath();
  ctx.moveTo(x + r.tl, y);
  ctx.lineTo(x + w - r.tr, y);
  ctx.arcTo(x + w, y, x + w, y + r.tr, r.tr);
  ctx.lineTo(x + w, y + h - r.br);
  ctx.arcTo(x + w, y + h, x + w - r.br, y + h, r.br);
  ctx.lineTo(x + r.bl, y + h);
  ctx.arcTo(x, y + h, x, y + h - r.bl, r.bl);
  ctx.lineTo(x, y + r.tl);
  ctx.arcTo(x, y, x + r.tl, y, r.tl);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
