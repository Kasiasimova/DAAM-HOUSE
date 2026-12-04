import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, Pause, Play, RotateCcw } from 'lucide-react';
import { BRAND_ASSETS, CONTACT_INFO } from '../data/menu';
import { Language, TRANSLATIONS } from '../i18n/translations';

type AspectFormat = '16:9' | '9:16';

interface SceneConfig {
  imageSrc: string;
  secondarySrc?: string;
  startSec: number;
  endSec: number;
  zoomFrom: number;
  zoomTo: number;
  panXFrom: number;
  panXTo: number;
  panYFrom: number;
  panYTo: number;
  showSachetCallouts?: boolean;
}

const TOTAL_DURATION_SEC = 18;
const CROSSFADE_SEC = 0.55;

const SCENES: SceneConfig[] = [
  {
    imageSrc: BRAND_ASSETS.phoneOrder,
    startSec: 0,
    endSec: 4.5,
    zoomFrom: 1.02,
    zoomTo: 1.11,
    panXFrom: 0,
    panXTo: -0.02,
    panYFrom: 0,
    panYTo: -0.02,
  },
  {
    imageSrc: BRAND_ASSETS.bowlsAssortment,
    startSec: 4.5,
    endSec: 9.5,
    zoomFrom: 1.04,
    zoomTo: 1.15,
    panXFrom: -0.02,
    panXTo: 0.02,
    panYFrom: 0.02,
    panYTo: -0.02,
  },
  {
    imageSrc: BRAND_ASSETS.caesarPhoto,
    secondarySrc: BRAND_ASSETS.container1kg,
    startSec: 9.5,
    endSec: 14,
    zoomFrom: 1.03,
    zoomTo: 1.12,
    panXFrom: 0.015,
    panXTo: -0.015,
    panYFrom: 0,
    panYTo: -0.015,
    showSachetCallouts: true,
  },
  {
    imageSrc: BRAND_ASSETS.hero,
    startSec: 14,
    endSec: 18,
    zoomFrom: 1.03,
    zoomTo: 1.1,
    panXFrom: 0,
    panXTo: 0,
    panYFrom: 0.015,
    panYTo: -0.02,
  },
];

function easeInOut(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5
    ? 2 * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 2) / 2;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  zoom: number,
  panX: number,
  panY: number,
  alpha: number,
) {
  if (!img.complete || img.naturalWidth === 0) return;

  ctx.save();
  ctx.globalAlpha = alpha;

  const imgRatio = img.naturalWidth / img.naturalHeight;
  const canvasRatio = width / height;

  let drawW: number;
  let drawH: number;
  if (imgRatio > canvasRatio) {
    drawH = height * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = width * zoom;
    drawH = drawW / imgRatio;
  }

  const x = (width - drawW) / 2 + panX * width;
  const y = (height - drawH) / 2 + panY * height;

  ctx.drawImage(img, x, y, drawW, drawH);
  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

interface ProcessVideoPlayerProps {
  lang: Language;
}

export function ProcessVideoPlayer({ lang }: ProcessVideoPlayerProps) {
  const t = TRANSLATIONS[lang].processVideo;

  const [aspect, setAspect] = useState<AspectFormat>('16:9');
  const [isPlaying, setIsPlaying] = useState(true);
  const [displaySec, setDisplaySec] = useState(0);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [imagesReady, setImagesReady] = useState(false);

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageMapRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const timeRef = useRef(0);
  const playingRef = useRef(true);
  const exportingRef = useRef(false);
  const lastSecRef = useRef(0);
  const lastSceneRef = useRef(0);

  const dimensions = useMemo(
    () => (aspect === '16:9' ? { width: 1280, height: 720 } : { width: 720, height: 1280 }),
    [aspect],
  );

  // Preload all kitchen & brand photos used in the video
  useEffect(() => {
    let active = true;
    const sources = Array.from(
      new Set([
        BRAND_ASSETS.logo,
        ...SCENES.map((s) => s.imageSrc),
        ...SCENES.map((s) => s.secondarySrc).filter((s): s is string => Boolean(s)),
      ]),
    );

    let loaded = 0;
    const markDone = () => {
      loaded += 1;
      if (active && loaded >= sources.length) {
        setImagesReady(true);
      }
    };

    for (const src of sources) {
      if (imageMapRef.current.has(src)) {
        markDone();
        continue;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = markDone;
      img.onerror = markDone;
      img.src = src;
      imageMapRef.current.set(src, img);
    }

    return () => {
      active = false;
    };
  }, []);

  const renderFrame = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number, sec: number) => {
      const clampedSec = ((sec % TOTAL_DURATION_SEC) + TOTAL_DURATION_SEC) % TOTAL_DURATION_SEC;
      const isVertical = height > width;

      // Base warm dark forest background
      ctx.fillStyle = '#0E241C';
      ctx.fillRect(0, 0, width, height);

      // Determine active scene and optional crossfade next/previous scene
      let activeIndex = SCENES.findIndex(
        (s) => clampedSec >= s.startSec && clampedSec < s.endSec,
      );
      if (activeIndex === -1) activeIndex = SCENES.length - 1;

      const scene = SCENES[activeIndex];
      const sceneDuration = scene.endSec - scene.startSec;
      const localTime = clampedSec - scene.startSec;
      const localProgress = Math.max(0, Math.min(1, localTime / sceneDuration));

      const drawSceneLayer = (idx: number, progress: number, alpha: number) => {
        const cfg = SCENES[idx];
        const img = imageMapRef.current.get(cfg.imageSrc);
        if (!img) return;
        const zoom = cfg.zoomFrom + (cfg.zoomTo - cfg.zoomFrom) * progress;
        const panX = cfg.panXFrom + (cfg.panXTo - cfg.panXFrom) * progress;
        const panY = cfg.panYFrom + (cfg.panYTo - cfg.panYFrom) * progress;
        drawCoverImage(ctx, img, width, height, zoom, panX, panY, alpha);

        // Optional crisp framed inset for Scene 3 (showing sealed 1 kg container alongside sauce cup)
        if (cfg.secondarySrc && alpha > 0.15) {
          const secImg = imageMapRef.current.get(cfg.secondarySrc);
          if (secImg && secImg.complete && secImg.naturalWidth > 0) {
            const boxSize = isVertical ? Math.round(width * 0.34) : Math.round(height * 0.33);
            const pad = isVertical ? 36 : 48;
            const bx = width - boxSize - pad;
            const by = isVertical ? 148 : 96;

            ctx.save();
            ctx.globalAlpha = alpha * Math.min(1, progress * 3);
            ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
            ctx.shadowBlur = 24;
            ctx.shadowOffsetY = 8;

            drawRoundedRect(ctx, bx - 4, by - 4, boxSize + 8, boxSize + 8, 18);
            ctx.fillStyle = '#FAF7F2';
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.globalAlpha = alpha * Math.min(1, progress * 3);
            drawRoundedRect(ctx, bx, by, boxSize, boxSize, 14);
            ctx.clip();
            const ratio = secImg.naturalWidth / secImg.naturalHeight;
            let sw = boxSize;
            let sh = boxSize;
            if (ratio > 1) {
              sw = boxSize * ratio;
            } else {
              sh = boxSize / ratio;
            }
            ctx.drawImage(secImg, bx - (sw - boxSize) / 2, by - (sh - boxSize) / 2, sw, sh);
            ctx.restore();
          }
        }
      };

      // Crossfade into previous scene at start of each scene
      if (localTime < CROSSFADE_SEC && activeIndex > 0) {
        const fade = easeInOut(localTime / CROSSFADE_SEC);
        drawSceneLayer(activeIndex - 1, 1, 1);
        drawSceneLayer(activeIndex, localProgress, fade);
      } else {
        drawSceneLayer(activeIndex, localProgress, 1);
      }

      // Top & bottom subtle dark forest gradient scrims for crisp readability
      const topGrad = ctx.createLinearGradient(0, 0, 0, height * 0.24);
      topGrad.addColorStop(0, 'rgba(13, 45, 34, 0.72)');
      topGrad.addColorStop(1, 'rgba(13, 45, 34, 0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, width, height * 0.24);

      const bottomGrad = ctx.createLinearGradient(0, height * 0.45, 0, height);
      bottomGrad.addColorStop(0, 'rgba(13, 45, 34, 0)');
      bottomGrad.addColorStop(0.55, 'rgba(13, 45, 34, 0.72)');
      bottomGrad.addColorStop(1, 'rgba(10, 31, 24, 0.94)');
      ctx.fillStyle = bottomGrad;
      ctx.fillRect(0, height * 0.45, width, height * 0.55);

      const padX = isVertical ? 44 : 56;
      const topY = isVertical ? 48 : 38;

      // Top brand header inside video frame
      const logoImg = imageMapRef.current.get(BRAND_ASSETS.logo);
      const logoSize = isVertical ? 48 : 44;
      if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(padX + logoSize / 2, topY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(logoImg, padX, topY, logoSize, logoSize);
        ctx.restore();
      }

      ctx.fillStyle = '#FAF7F2';
      ctx.font = `600 ${isVertical ? 26 : 24}px "Cormorant Garamond", Georgia, serif`;
      ctx.textBaseline = 'middle';
      ctx.fillText('DAAM HOUSE', padX + logoSize + 14, topY + logoSize / 2);

      // Step indicator top right
      const sceneCopy = t.scenes[activeIndex] ?? t.scenes[0];
      ctx.fillStyle = '#C9A45C';
      ctx.font = `600 ${isVertical ? 20 : 18}px "Manrope", sans-serif`;
      ctx.textAlign = 'right';
      ctx.fillText(`${sceneCopy.step} / 04`, width - padX, topY + logoSize / 2);
      ctx.textAlign = 'left';

      // Scene 3 minimal callout labels for separate sauce/oil/salt/spices
      if (scene.showSachetCallouts) {
        const callouts =
          lang === 'ky'
            ? ['Соус жана май — өзүнчө идиште', 'Туз жана татымалдар — кичинекей баштыкчада']
            : ['Соусы и масло — в отдельных соусниках', 'Соль и специи — в маленьких пакетиках'];

        const calloutAlpha = easeInOut(Math.min(1, localTime / 0.9));
        ctx.save();
        ctx.globalAlpha = calloutAlpha;
        let cy = isVertical ? height * 0.48 : height * 0.44;
        const fontSize = isVertical ? 20 : 18;
        ctx.font = `500 ${fontSize}px "Manrope", sans-serif`;

        for (const label of callouts) {
          const textW = ctx.measureText(label).width;
          const boxW = textW + 34;
          const boxH = isVertical ? 46 : 42;
          drawRoundedRect(ctx, padX, cy, boxW, boxH, 10);
          ctx.fillStyle = 'rgba(18, 60, 45, 0.88)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(201, 164, 92, 0.6)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = '#FAF7F2';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, padX + 17, cy + boxH / 2);
          cy += boxH + 12;
        }
        ctx.restore();
      }

      // Bottom editorial caption block
      const textFade =
        localTime < 0.45
          ? easeInOut(localTime / 0.45)
          : localTime > sceneDuration - 0.35
          ? easeInOut((sceneDuration - localTime) / 0.35)
          : 1;

      const textMaxW = width - padX * 2;
      const titleFontSize = isVertical ? 48 : 44;
      const captionFontSize = isVertical ? 24 : 21;

      ctx.save();
      ctx.globalAlpha = textFade;

      ctx.font = `600 ${titleFontSize}px "Cormorant Garamond", Georgia, serif`;
      const titleLines = wrapLines(ctx, sceneCopy.title, textMaxW);

      ctx.font = `400 ${captionFontSize}px "Manrope", sans-serif`;
      const captionLines = wrapLines(ctx, sceneCopy.caption, textMaxW);

      const titleLineH = titleFontSize * 1.12;
      const captionLineH = captionFontSize * 1.42;
      const footerH = isVertical ? 64 : 52;
      const blockH =
        titleLines.length * titleLineH + 18 + captionLines.length * captionLineH + footerH;
      let cursorY = height - blockH - (isVertical ? 54 : 36);

      // Gold hairline above title
      ctx.fillStyle = '#C9A45C';
      ctx.fillRect(padX, cursorY - 18, 56, 3);

      // Title
      ctx.fillStyle = '#FAF7F2';
      ctx.font = `600 ${titleFontSize}px "Cormorant Garamond", Georgia, serif`;
      ctx.textBaseline = 'top';
      for (const line of titleLines) {
        ctx.fillText(line, padX, cursorY);
        cursorY += titleLineH;
      }

      cursorY += 12;

      // Caption
      ctx.fillStyle = 'rgba(250, 247, 242, 0.9)';
      ctx.font = `400 ${captionFontSize}px "Manrope", sans-serif`;
      for (const line of captionLines) {
        ctx.fillText(line, padX, cursorY);
        cursorY += captionLineH;
      }

      // Subtle brand contact line at bottom
      const footerText =
        activeIndex === SCENES.length - 1
          ? `${CONTACT_INFO.phoneDisplay} · ${CONTACT_INFO.instagramHandle} · ${CONTACT_INFO.city[lang]}`
          : t.outroLine;

      ctx.fillStyle = 'rgba(201, 164, 92, 0.92)';
      ctx.font = `500 ${isVertical ? 19 : 16}px "Manrope", sans-serif`;
      ctx.fillText(footerText, padX, height - (isVertical ? 56 : 40));

      ctx.restore();

      // Thin progress bar along very bottom edge
      const barY = height - 6;
      ctx.fillStyle = 'rgba(250, 247, 242, 0.2)';
      ctx.fillRect(0, barY, width, 6);
      ctx.fillStyle = '#C9A45C';
      ctx.fillRect(0, barY, (clampedSec / TOTAL_DURATION_SEC) * width, 6);
    },
    [lang, t],
  );

  // Sync playing and exporting refs
  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    exportingRef.current = isExporting;
  }, [isExporting]);

  // Main live preview animation loop (updates React state only on whole-second or scene boundary)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      if (!document.hidden && !exportingRef.current) {
        if (playingRef.current) {
          timeRef.current = (timeRef.current + dt) % TOTAL_DURATION_SEC;
          const wholeSec = Math.floor(timeRef.current);
          if (wholeSec !== lastSecRef.current) {
            lastSecRef.current = wholeSec;
            setDisplaySec(wholeSec);
          }
          const idx = SCENES.findIndex(
            (s) => timeRef.current >= s.startSec && timeRef.current < s.endSec,
          );
          const safeIdx = idx === -1 ? SCENES.length - 1 : idx;
          if (safeIdx !== lastSceneRef.current) {
            lastSceneRef.current = safeIdx;
            setActiveSceneIndex(safeIdx);
          }
        }

        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            renderFrame(ctx, dimensions.width, dimensions.height, timeRef.current);
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [dimensions, renderFrame, imagesReady]);

  const jumpToScene = (index: number) => {
    const target = SCENES[index];
    if (!target) return;
    timeRef.current = target.startSec + 0.01;
    const wholeSec = Math.floor(timeRef.current);
    lastSecRef.current = wholeSec;
    lastSceneRef.current = index;
    setDisplaySec(wholeSec);
    setActiveSceneIndex(index);
    setIsPlaying(true);
  };

  const handleRestart = () => {
    timeRef.current = 0;
    lastSecRef.current = 0;
    lastSceneRef.current = 0;
    setDisplaySec(0);
    setActiveSceneIndex(0);
    setIsPlaying(true);
  };

  const handleExportVideo = async () => {
    setExportError(null);
    setExportStatus(null);

    if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
      setExportError(t.exportUnsupported);
      return;
    }

    const offscreen = document.createElement('canvas');
    offscreen.width = dimensions.width;
    offscreen.height = dimensions.height;
    const ctx = offscreen.getContext('2d');
    if (!ctx || typeof offscreen.captureStream !== 'function') {
      setExportError(t.exportUnsupported);
      return;
    }

    const mimeCandidates = [
      'video/mp4;codecs=avc1.42E01E',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const mimeType =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

    try {
      setIsExporting(true);
      setExportProgress(0);

      const stream = offscreen.captureStream(30);
      const recorder = mimeType
        ? new MediaRecorder(stream, {
            mimeType,
            videoBitsPerSecond: 4_500_000,
          })
        : new MediaRecorder(stream);

      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const recordingDone = new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: recorder.mimeType || mimeType || 'video/webm' }));
        };
        recorder.onerror = () => reject(new Error('MediaRecorder failed'));
      });

      recorder.start(200);
      const startTime = performance.now();

      await new Promise<void>((resolve) => {
        const step = (now: number) => {
          const elapsedSec = (now - startTime) / 1000;
          const clamped = Math.min(elapsedSec, TOTAL_DURATION_SEC);
          renderFrame(ctx, dimensions.width, dimensions.height, clamped);
          setExportProgress(Math.min(99, Math.round((clamped / TOTAL_DURATION_SEC) * 100)));

          if (elapsedSec < TOTAL_DURATION_SEC) {
            window.requestAnimationFrame(step);
          } else {
            resolve();
          }
        };
        window.requestAnimationFrame(step);
      });

      recorder.stop();
      const blob = await recordingDone;
      stream.getTracks().forEach((track) => track.stop());

      const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
      const suffix = aspect === '16:9' ? '16x9' : '9x16-reels';
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `daam-house-process-${lang}-${suffix}.${ext}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);

      setExportProgress(100);
      setExportStatus(t.downloadReady);
    } catch {
      setExportError(t.exportError);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="mt-14 rounded-2xl border border-[#123C2D]/12 bg-white p-6 sm:p-8">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#56615B] uppercase">
            {t.eyebrow}
          </p>
          <h3 className="font-display mt-2 text-3xl leading-tight font-semibold text-[#123C2D] sm:text-4xl">
            {t.title}
          </h3>
          <p className="mt-2.5 text-sm leading-relaxed text-[#56615B] sm:text-base">
            {t.subtitle}
          </p>
        </div>

        {/* Aspect Ratio Switcher: Website 16:9 vs Instagram Reels / WhatsApp 9:16 */}
        <div
          role="group"
          aria-label="Формат видео"
          className="inline-flex w-full rounded-lg border border-[#123C2D]/15 bg-[#FAF7F2] p-1 sm:w-auto"
        >
          <button
            type="button"
            disabled={isExporting}
            onClick={() => setAspect('16:9')}
            className={`min-h-[44px] flex-1 rounded-md px-4 text-xs font-semibold whitespace-nowrap transition-colors sm:flex-initial sm:text-sm ${
              aspect === '16:9'
                ? 'bg-[#123C2D] text-[#FAF7F2]'
                : 'text-[#1F2421] hover:text-[#123C2D]'
            }`}
          >
            {t.formatWide}
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={() => setAspect('9:16')}
            className={`min-h-[44px] flex-1 rounded-md px-4 text-xs font-semibold whitespace-nowrap transition-colors sm:flex-initial sm:text-sm ${
              aspect === '9:16'
                ? 'bg-[#123C2D] text-[#FAF7F2]'
                : 'text-[#1F2421] hover:text-[#123C2D]'
            }`}
          >
            {t.formatVertical}
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Live Canvas Video Stage */}
        <div className="lg:col-span-7">
          <div className="flex justify-center overflow-hidden rounded-xl bg-[#0E241C]">
            <canvas
              ref={canvasRef}
              width={dimensions.width}
              height={dimensions.height}
              onClick={() => setIsPlaying((p) => !p)}
              className={`block cursor-pointer object-contain ${
                aspect === '16:9'
                  ? 'aspect-video w-full'
                  : 'aspect-[9/16] max-h-[540px] w-auto max-w-full'
              }`}
            />
          </div>

          {/* Player Controls & Video Download */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex min-h-[44px] items-center gap-2 rounded-lg border border-[#123C2D]/20 bg-[#FAF7F2] px-4 text-sm font-semibold text-[#123C2D] transition-colors hover:bg-[#F3ECE0]"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{isPlaying ? t.pause : t.play}</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                aria-label={t.restart}
                className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#123C2D]/20 bg-[#FAF7F2] text-[#123C2D] transition-colors hover:bg-[#F3ECE0]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <span className="ml-1 text-xs font-medium tabular-nums text-[#56615B]">
                0:{displaySec.toString().padStart(2, '0')} / 0:{TOTAL_DURATION_SEC}
              </span>
            </div>

            <button
              type="button"
              disabled={isExporting}
              onClick={handleExportVideo}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#123C2D] px-5 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#0D2D22] disabled:cursor-wait disabled:opacity-75 sm:w-auto"
            >
              <Download className="h-4 w-4" />
              <span className="tabular-nums">
                {isExporting ? t.exportingLabel(exportProgress) : t.downloadBtn}
              </span>
            </button>
          </div>

          {exportStatus && (
            <p className="mt-3 flex items-center gap-2 text-sm font-medium text-[#123C2D]">
              <Check className="h-4 w-4" />
              <span>{exportStatus}</span>
            </p>
          )}
          {exportError && (
            <p role="alert" className="mt-3 text-sm font-medium text-[#8B2635]">
              {exportError}
            </p>
          )}
        </div>

        {/* Interactive 4-Scene Storyboard Controls */}
        <div className="space-y-3 lg:col-span-5">
          {t.scenes.map((scene, index) => {
            const isActive = index === activeSceneIndex;
            return (
              <button
                key={scene.step}
                type="button"
                onClick={() => jumpToScene(index)}
                className={`block w-full rounded-xl border p-4 text-left transition-colors ${
                  isActive
                    ? 'border-[#123C2D] bg-[#FAF7F2]'
                    : 'border-[#123C2D]/10 bg-white hover:border-[#123C2D]/30 hover:bg-[#FAF7F2]/60'
                }`}
              >
                <div className="flex items-baseline gap-3">
                  <span
                    className={`font-display text-2xl font-semibold tabular-nums ${
                      isActive ? 'text-[#123C2D]' : 'text-[#C9A45C]'
                    }`}
                  >
                    {scene.step}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#123C2D] sm:text-base">
                      {scene.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#56615B] sm:text-sm">
                      {scene.caption}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
