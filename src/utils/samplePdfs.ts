import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export interface SampleDocPreset {
  id: string;
  title: string;
  subtitle: string;
  pageCount: number;
  approxSize: string;
  category: string;
}

export const SAMPLE_PRESETS: SampleDocPreset[] = [
  {
    id: 'deck',
    title: 'Executive Pitch Deck',
    subtitle: '10 pages with high-resolution slide layouts & visual diagrams',
    pageCount: 10,
    approxSize: '~6.4 MB',
    category: 'Presentations',
  },
  {
    id: 'report',
    title: 'Annual Performance Report',
    subtitle: '8 pages of business metrics, charts & full-color editorial layouts',
    pageCount: 8,
    approxSize: '~4.7 MB',
    category: 'Business',
  },
  {
    id: 'scanned',
    title: 'Scanned Project Agreement',
    subtitle: '12 pages mimicking high-DPI scanned paper documents',
    pageCount: 12,
    approxSize: '~6.9 MB',
    category: 'Legal',
  },
  {
    id: 'math',
    title: 'Canva Handwritten Math Solutions',
    subtitle: '8 pages of digital stylus math, fractions, graphs & handwritten steps',
    pageCount: 8,
    approxSize: '~4.9 MB',
    category: 'Canva / Education',
  },
];

/**
 * Creates a sample multi-page PDF with high-res graphics and realistic document layouts
 */
export async function generateSamplePdf(
  presetId: string,
  onProgress?: (progress: number, message: string) => void
): Promise<{ bytes: Uint8Array; fileName: string }> {
  const preset = SAMPLE_PRESETS.find(p => p.id === presetId) || SAMPLE_PRESETS[0];
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const totalPages = preset.pageCount;
  const canvasWidth = 1400;
  const canvasHeight = 1000;

  for (let i = 1; i <= totalPages; i++) {
    if (onProgress) {
      onProgress(Math.round((i / totalPages) * 100), `Synthesizing sample page ${i} of ${totalPages}...`);
    }

    // Render a high-resolution graphical slide on an HTML5 canvas
    const canvas = document.createElement('canvas');
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      // Dynamic background based on preset & page
      const bgGrad = ctx.createLinearGradient(0, 0, canvasWidth, canvasHeight);
      if (presetId === 'deck') {
        bgGrad.addColorStop(0, '#0f172a');
        bgGrad.addColorStop(0.5, '#1e293b');
        bgGrad.addColorStop(1, '#090d16');
      } else if (presetId === 'report') {
        bgGrad.addColorStop(0, '#f8fafc');
        bgGrad.addColorStop(0.5, '#f1f5f9');
        bgGrad.addColorStop(1, '#e2e8f0');
      } else {
        // Scanned paper texture simulation
        bgGrad.addColorStop(0, '#fafaf9');
        bgGrad.addColorStop(1, '#f5f5f4');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      // Noise/texture pattern to give authentic payload weight
      const isDark = presetId === 'deck';
      ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)';
      for (let x = 0; x < canvasWidth; x += 16) {
        for (let y = 0; y < canvasHeight; y += 16) {
          if ((x + y) % 32 === 0) {
            ctx.fillRect(x, y, 12, 12);
          }
        }
      }

      // Page Title & Header
      ctx.fillStyle = isDark ? '#ffffff' : '#0f172a';
      ctx.font = 'bold 44px sans-serif';
      ctx.fillText(
        i === 1 ? preset.title : `Section ${i}: Performance Analysis & Operational Metrics`,
        80,
        120
      );

      ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
      ctx.font = '22px sans-serif';
      ctx.fillText(
        `Document Reference: DOC-${2026}-${String(i).padStart(3, '0')} · Confidential · Page ${i} of ${totalPages}`,
        80,
        165
      );

      // If math preset: render a realistic digital math notebook with handwritten formulas
      if (presetId === 'math') {
        // Grid notebook paper background
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        // Draw graph grid lines (like standard math graph paper)
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        for (let gx = 0; gx < canvasWidth; gx += 28) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, canvasHeight);
          ctx.stroke();
        }
        for (let gy = 0; gy < canvasHeight; gy += 28) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(canvasWidth, gy);
          ctx.stroke();
        }

        // Left margin line (like a real student notebook)
        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(112, 0);
        ctx.lineTo(112, canvasHeight);
        ctx.stroke();

        // Title
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 36px sans-serif';
        ctx.fillText(`Math Homework & Canvas Formulas — Sheet ${i} of ${totalPages}`, 140, 75);

        ctx.fillStyle = '#64748b';
        ctx.font = '18px sans-serif';
        ctx.fillText(`Student Stylus Notes · Calculus & Quadratic Equations · High-Res Ink Vector`, 140, 110);

        // Problem 1: Quadratic formula
        ctx.fillStyle = '#1e3a8a'; // Deep blue pen ink
        ctx.font = 'bold 28px serif';
        ctx.fillText(`Problem ${i}.1) Solve for x:  2x² - 8x + 6 = 0`, 140, 180);

        // Step by step handwriting
        ctx.fillStyle = '#2563eb';
        ctx.font = 'italic 24px serif';
        ctx.fillText(`Formula: x = (-b ± √(b² - 4ac)) / 2a`, 160, 225);
        ctx.fillText(`a = 2,  b = -8,  c = 6`, 160, 265);
        ctx.fillText(`x = (8 ± √(64 - 4(2)(6))) / 4 = (8 ± √(64 - 48)) / 4`, 160, 310);
        ctx.fillText(`x = (8 ± √16) / 4 = (8 ± 4) / 4`, 160, 355);
        ctx.fillText(`➔  x₁ = (8 + 4) / 4 = 3,   x₂ = (8 - 4) / 4 = 1`, 160, 400);

        // Teacher checkmark in red ink
        ctx.fillStyle = '#dc2626';
        ctx.font = 'bold 32px sans-serif';
        ctx.fillText(`✓ Correct (10/10)`, 720, 380);

        // Problem 2: Definite Integral
        ctx.fillStyle = '#1e3a8a';
        ctx.font = 'bold 28px serif';
        ctx.fillText(`Problem ${i}.2) Evaluate the Definite Integral:`, 140, 480);

        ctx.fillStyle = '#2563eb';
        ctx.font = 'italic 26px serif';
        ctx.fillText(`∫ [from 0 to 2] (3x² - 2x + 4) dx`, 160, 530);
        ctx.fillText(`= [ x³ - x² + 4x ]  (evaluated from 0 to 2)`, 160, 580);
        ctx.fillText(`= ( (2)³ - (2)² + 4(2) ) - ( 0 )`, 160, 630);
        ctx.fillText(`= ( 8 - 4 + 8 ) = 12`, 160, 680);

        // Coordinate axis & curve
        const plotX = 820;
        const plotY = 460;
        const plotW = 480;
        const plotH = 280;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(plotX, plotY, plotW, plotH, 12);
        ctx.fill();
        ctx.stroke();

        // Axes
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(plotX + 40, plotY + plotH - 30);
        ctx.lineTo(plotX + plotW - 20, plotY + plotH - 30); // X axis
        ctx.moveTo(plotX + 60, plotY + 20);
        ctx.lineTo(plotX + 60, plotY + plotH - 10); // Y axis
        ctx.stroke();

        // Parabola curve
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let px = 0; px < 380; px += 5) {
          const normX = (px - 140) / 70;
          const normY = normX * normX - 2;
          const py = plotY + plotH - 50 - normY * 35;
          if (px === 0) ctx.moveTo(plotX + 60 + px, py);
          else ctx.lineTo(plotX + 60 + px, py);
        }
        ctx.stroke();

        ctx.fillStyle = '#0284c7';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText(`y = x² - 2 (Roots at x = ±√2)`, plotX + 120, plotY + 45);

        // Footer
        ctx.fillStyle = '#64748b';
        ctx.font = '14px sans-serif';
        ctx.fillText(
          `Canva / Digital Stylus Pen Export · Ultra-sharp mathematical vector fidelity maintained`,
          140,
          canvasHeight - 40
        );
      } else {
        // Draw complex diagram / chart graphics
        const chartColors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
        const chartX = 80;
        const chartY = 220;
        const chartW = canvasWidth - 160;
        const chartH = 460;

        // Card container
        ctx.fillStyle = isDark ? 'rgba(30, 41, 59, 0.7)' : 'rgba(255, 255, 255, 0.9)';
        ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(chartX, chartY, chartW, chartH, 16);
        ctx.fill();
        ctx.stroke();

        // Draw high-resolution data bars & curves
        const barCount = 14;
        const barSpacing = chartW / (barCount + 1);
        for (let b = 0; b < barCount; b++) {
          const barH = 100 + Math.sin(b * 0.7 + i) * 120 + ((b * 15) % 180);
          const bx = chartX + (b + 0.5) * barSpacing;
          const by = chartY + chartH - 60 - barH;
          const color = chartColors[b % chartColors.length];

          ctx.fillStyle = color;
          ctx.fillRect(bx, by, barSpacing * 0.6, barH);

          // Bar label
          ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
          ctx.font = '14px monospace';
          ctx.fillText(`W${b + 1}`, bx, chartY + chartH - 30);
        }

        // Draw secondary data cards below
        const cardY = chartY + chartH + 30;
        const cardW = (chartW - 40) / 3;
        const cardH = 180;

        for (let c = 0; c < 3; c++) {
          const cx = chartX + c * (cardW + 20);
          ctx.fillStyle = isDark ? 'rgba(30, 41, 59, 0.5)' : '#ffffff';
          ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';
          ctx.beginPath();
          ctx.roundRect(cx, cardY, cardW, cardH, 12);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isDark ? '#e2e8f0' : '#1e293b';
          ctx.font = 'bold 20px sans-serif';
          ctx.fillText(`Indicator ${(i - 1) * 3 + c + 1}`, cx + 24, cardY + 45);

          ctx.fillStyle = chartColors[c];
          ctx.font = 'bold 36px monospace';
          ctx.fillText(`$${((i * 1.4 + c * 2.8) * 124).toFixed(1)}k`, cx + 24, cardY + 95);

          ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
          ctx.font = '16px sans-serif';
          ctx.fillText('+24.8% vs. prior quarter baseline', cx + 24, cardY + 135);
        }
      }

      // Footer
      ctx.fillStyle = isDark ? '#64748b' : '#94a3b8';
      ctx.font = '14px sans-serif';
      ctx.fillText(
        `Generated via DocShrink Demonstration Engine · Ready for compression & page split evaluation`,
        80,
        canvasHeight - 40
      );

      // Fine grain, like a camera or scanner adds: without it the JPEG is too small to show compression
      const pixels = ctx.getImageData(0, 0, canvasWidth, canvasHeight);
      for (let p = 0; p < pixels.data.length; p += 4) {
        const grain = (Math.random() - 0.5) * 34;
        pixels.data[p] += grain;
        pixels.data[p + 1] += grain;
        pixels.data[p + 2] += grain;
      }
      ctx.putImageData(pixels, 0, 0);

      // Convert canvas to high-quality JPEG to produce a realistic ~5-7MB source file
      const imgDataUrl = canvas.toDataURL('image/jpeg', 0.94);
      const base64Data = imgDataUrl.split(',')[1];
      const imgBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));

      const embeddedImg = await pdfDoc.embedJpg(imgBytes);
      const page = pdfDoc.addPage([792, 612]); // standard US Letter Landscape
      page.drawImage(embeddedImg, {
        x: 0,
        y: 0,
        width: 792,
        height: 612,
      });
    }
  }

  const bytes = await pdfDoc.save({ useObjectStreams: false });
  const fileName = `${preset.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}.pdf`;
  return { bytes, fileName };
}
