import React, { useEffect, useRef, useState, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { BackgroundType, WipeTool, FogEffect } from '../types';
import { generateDroplets, renderDroplets, drawScenicBackground, WaterDroplet } from '../utils/droplets';
import { initHandLandmarker, detectWipePointsFromHand, DetectedWipePoint } from '../utils/handTracking';
import { playWipeSound, playSteamSound, playCompleteChime } from '../utils/audio';

interface FrostedCanvasProps {
  cameraEnabled: boolean;
  started: boolean;
  backgroundType: BackgroundType;
  customImageUrl: string | null;
  wipeTool: WipeTool;
  fogEffect: FogEffect;
  showHandSkeleton: boolean;
  soundEnabled: boolean;
  onWipePercentChange: (percent: number) => void;
  onStatusChange: (status: {
    cameraActive: boolean;
    cameraError: string | null;
    modelLoading: boolean;
    modelStatusText: string;
    handsCount: number;
  }) => void;
  reFogTrigger: number; // incremented to trigger re-fogging
  clearAllTrigger: number;
  snapshotTrigger: number;
}

export const FrostedCanvas: React.FC<FrostedCanvasProps> = ({
  cameraEnabled,
  started,
  backgroundType,
  customImageUrl,
  wipeTool,
  fogEffect,
  showHandSkeleton,
  soundEnabled,
  onWipePercentChange,
  onStatusChange,
  reFogTrigger,
  clearAllTrigger,
  snapshotTrigger,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const blurCanvasRef = useRef<HTMLCanvasElement>(null);
  const blurMaskCanvasRef = useRef<HTMLCanvasElement>(null);
  const fogCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);

  // Hand tracking state
  const handLandmarkerRef = useRef<any>(null);
  const lastVideoTimeRef = useRef<number>(-1);

  // Track detected hand positions for smooth strokes
  const lastHandPosRef = useRef<Map<number, { x: number; y: number }>>(new Map());

  // Grid for wipe percentage calculation (30x30 = 900 cells)
  const GRID_COLS = 32;
  const GRID_ROWS = 24;
  const wipeGridRef = useRef<Uint8Array>(new Uint8Array(GRID_COLS * GRID_ROWS));
  const celebratedRef = useRef<boolean>(false);

  // Condensation droplets
  const dropletsRef = useRef<WaterDroplet[]>([]);

  // Custom loaded image
  const customImgRef = useRef<HTMLImageElement | null>(null);

  // Dimensions state
  const [dimensions, setDimensions] = useState({ width: 1280, height: 720 });

  const mapVideoPointToCanvas = useCallback((x: number, y: number, video: HTMLVideoElement) => {
    const { width, height } = dimensions;
    const videoWidth = video.videoWidth || 1280;
    const videoHeight = video.videoHeight || 720;
    const ratio = Math.max(width / videoWidth, height / videoHeight);
    const drawnWidth = videoWidth * ratio;
    const drawnHeight = videoHeight * ratio;
    const offsetX = (width - drawnWidth) / 2;
    const offsetY = (height - drawnHeight) / 2;

    return {
      x: width - (offsetX + x * drawnWidth),
      y: offsetY + y * drawnHeight,
    };
  }, [dimensions]);

  // Update canvas sizes on resize
  useEffect(() => {
    const handleResize = () => {
      if (!containerRef.current) return;
      const { clientWidth, clientHeight } = containerRef.current;
      if (clientWidth > 0 && clientHeight > 0) {
        setDimensions({ width: clientWidth, height: clientHeight });
      }
    };

    handleResize();
    const ro = new ResizeObserver(handleResize);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Load custom image if provided
  useEffect(() => {
    if (customImageUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        customImgRef.current = img;
      };
      img.src = customImageUrl;
    } else {
      customImgRef.current = null;
    }
  }, [customImageUrl]);

  // Mark grid cells as wiped and compute percentage
  const markWipedArea = useCallback((x: number, y: number, radius: number) => {
    const { width, height } = dimensions;
    if (width === 0 || height === 0) return;

    const cellW = width / GRID_COLS;
    const cellH = height / GRID_ROWS;

    const minCol = Math.max(0, Math.floor((x - radius) / cellW));
    const maxCol = Math.min(GRID_COLS - 1, Math.floor((x + radius) / cellW));
    const minRow = Math.max(0, Math.floor((y - radius) / cellH));
    const maxRow = Math.min(GRID_ROWS - 1, Math.floor((y + radius) / cellH));

    const grid = wipeGridRef.current;
    let newlyCleared = false;

    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const cellCenterX = (c + 0.5) * cellW;
        const cellCenterY = (r + 0.5) * cellH;
        const dx = cellCenterX - x;
        const dy = cellCenterY - y;
        if (dx * dx + dy * dy <= radius * radius) {
          const idx = r * GRID_COLS + c;
          if (grid[idx] === 0) {
            grid[idx] = 1;
            newlyCleared = true;
          }
        }
      }
    }

    if (newlyCleared) {
      let count = 0;
      const total = GRID_COLS * GRID_ROWS;
      for (let i = 0; i < total; i++) {
        if (grid[i] === 1) count++;
      }
      const percent = (count / total) * 100;
      onWipePercentChange(percent);

      if (percent >= 92 && !celebratedRef.current) {
        celebratedRef.current = true;
        playCompleteChime(soundEnabled);
        confetti({
          particleCount: 80,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#38bdf8', '#34d399', '#f0fdfa', '#e0f2fe'],
        });
      }
    }
  }, [dimensions, onWipePercentChange, soundEnabled]);

  // Function to wipe stroke on the fog canvas
  const performWipeStroke = useCallback((
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    radius: number,
    opacity: number = 1
  ) => {
    const fogCanvas = fogCanvasRef.current;
    const blurMaskCanvas = blurMaskCanvasRef.current;
    if (!fogCanvas) return;
    const ctx = fogCanvas.getContext('2d', { willReadFrequently: false });
    if (!ctx) return;

    const dx = endX - startX;
    const dy = endY - startY;
    const distance = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(distance / (radius * 0.35)));

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const curX = startX + dx * t;
      const curY = startY + dy * t;

      const grad = ctx.createRadialGradient(curX, curY, radius * 0.45, curX, curY, radius);
      grad.addColorStop(0, `rgba(0, 0, 0, ${opacity})`);
      grad.addColorStop(0.7, `rgba(0, 0, 0, ${opacity * 0.85})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(curX, curY, radius, 0, Math.PI * 2);
      ctx.fill();

      markWipedArea(curX, curY, radius * 0.75);

      if (blurMaskCanvas) {
        const maskCtx = blurMaskCanvas.getContext('2d');
        if (maskCtx) {
          maskCtx.save();
          maskCtx.globalCompositeOperation = 'destination-out';
          maskCtx.beginPath();
          maskCtx.arc(curX, curY, radius, 0, Math.PI * 2);
          maskCtx.fill();
          maskCtx.restore();
        }
      }
    }

    // Add tiny rim droplets along the wipe edge
    if (fogEffect !== 'winter_frost' && Math.random() > 0.4) {
      ctx.globalCompositeOperation = 'source-over';
      const edgeAngle = Math.random() * Math.PI * 2;
      const edgeX = endX + Math.cos(edgeAngle) * radius * 0.95;
      const edgeY = endY + Math.sin(edgeAngle) * radius * 0.95;
      ctx.beginPath();
      ctx.arc(edgeX, edgeY, 1.5 + Math.random() * 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.fill();
    }

    ctx.restore();

    // Trigger audio based on speed
    playWipeSound(distance, soundEnabled);
  }, [markWipedArea, fogEffect, soundEnabled]);

  // Initialize or re-fog canvas with realistic frost / steam texture
  const initializeFog = useCallback(() => {
    const fogCanvas = fogCanvasRef.current;
    if (!fogCanvas) return;
    const ctx = fogCanvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = dimensions;
    if (width === 0 || height === 0) return;

    fogCanvas.width = width;
    fogCanvas.height = height;

    const blurCanvas = blurCanvasRef.current;
    const blurMaskCanvas = blurMaskCanvasRef.current;
    if (blurCanvas && blurMaskCanvas) {
      blurCanvas.width = width;
      blurCanvas.height = height;
      blurMaskCanvas.width = width;
      blurMaskCanvas.height = height;
      const maskCtx = blurMaskCanvas.getContext('2d');
      if (maskCtx) {
        maskCtx.clearRect(0, 0, width, height);
        maskCtx.fillStyle = '#fff';
        maskCtx.fillRect(0, 0, width, height);
      }
    }

    // Reset wiped grid
    wipeGridRef.current.fill(0);
    celebratedRef.current = false;
    onWipePercentChange(0);

    ctx.clearRect(0, 0, width, height);

    if (fogEffect === 'steamy_mirror') {
      // A translucent windshield-like blur keeps the person visible behind it.
      const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
      baseGrad.addColorStop(0, 'rgba(220, 235, 245, 0.76)');
      baseGrad.addColorStop(0.5, 'rgba(195, 218, 230, 0.82)');
      baseGrad.addColorStop(1, 'rgba(170, 198, 215, 0.78)');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, width, height);

      // Fine micro-mist texture
      dropletsRef.current = generateDroplets(width, height, Math.floor((width * height) / 2500));
      renderDroplets(ctx, dropletsRef.current);
    } else if (fogEffect === 'rainy_window') {
      // Wet rainy window with darker moody condensation and heavy droplets
      const rainGrad = ctx.createLinearGradient(0, 0, 0, height);
      rainGrad.addColorStop(0, 'rgba(190, 210, 230, 0.88)');
      rainGrad.addColorStop(1, 'rgba(160, 185, 215, 0.92)');
      ctx.fillStyle = rainGrad;
      ctx.fillRect(0, 0, width, height);

      dropletsRef.current = generateDroplets(width, height, Math.floor((width * height) / 1800));
      renderDroplets(ctx, dropletsRef.current);
    } else {
      // Winter Frost / Ice crystals
      const frostGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        width * 0.1,
        width * 0.5,
        height * 0.5,
        width * 0.8
      );
      frostGrad.addColorStop(0, 'rgba(245, 250, 255, 0.88)');
      frostGrad.addColorStop(0.8, 'rgba(235, 245, 255, 0.96)');
      frostGrad.addColorStop(1, 'rgba(220, 238, 255, 0.98)');
      ctx.fillStyle = frostGrad;
      ctx.fillRect(0, 0, width, height);

      // Frosted ice texture specks
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      for (let i = 0; i < 400; i++) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        const s = 1 + Math.random() * 4;
        ctx.fillRect(x, y, s, s);
      }
    }
  }, [dimensions, fogEffect, onWipePercentChange]);

  // Trigger re-fog on dependency change or button trigger
  useEffect(() => {
    const fogCanvas = fogCanvasRef.current;
    const blurMaskCanvas = blurMaskCanvasRef.current;
    if (!started) {
      fogCanvas?.getContext('2d')?.clearRect(0, 0, dimensions.width, dimensions.height);
      blurMaskCanvas?.getContext('2d')?.clearRect(0, 0, dimensions.width, dimensions.height);
      wipeGridRef.current.fill(0);
      onWipePercentChange(0);
      return;
    }

    initializeFog();
    if (reFogTrigger > 0) {
      playSteamSound(soundEnabled);
    }
  }, [started, initializeFog, reFogTrigger, fogEffect, dimensions, onWipePercentChange, soundEnabled]);

  // Trigger Clear All
  useEffect(() => {
    if (clearAllTrigger <= 0) return;
    const fogCanvas = fogCanvasRef.current;
    if (!fogCanvas) return;
    const ctx = fogCanvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, dimensions.width, dimensions.height);
    blurMaskCanvasRef.current?.getContext('2d')?.clearRect(0, 0, dimensions.width, dimensions.height);
    wipeGridRef.current.fill(1);
    onWipePercentChange(100);
    playCompleteChime(soundEnabled);
  }, [clearAllTrigger, dimensions, onWipePercentChange, soundEnabled]);

  // Trigger Snapshot
  useEffect(() => {
    if (snapshotTrigger <= 0) return;
    const bgCanvas = bgCanvasRef.current;
    const fogCanvas = fogCanvasRef.current;
    if (!bgCanvas || !fogCanvas) return;

    try {
      const mergedCanvas = document.createElement('canvas');
      mergedCanvas.width = dimensions.width;
      mergedCanvas.height = dimensions.height;
      const mCtx = mergedCanvas.getContext('2d');
      if (!mCtx) return;

      // Draw background
      mCtx.drawImage(bgCanvas, 0, 0);
      // Draw fog on top
      mCtx.drawImage(fogCanvas, 0, 0);

      const link = document.createElement('a');
      link.download = `frosted-glass-${Date.now()}.png`;
      link.href = mergedCanvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Failed to export snapshot:', err);
    }
  }, [snapshotTrigger, dimensions]);

  // Camera setup and MediaPipe loop
  useEffect(() => {
    let activeStream: MediaStream | null = null;
    let isCancelled = false;

    async function startCameraAndModel() {
      if (!cameraEnabled) {
        onStatusChange({
          cameraActive: false,
          cameraError: null,
          modelLoading: false,
          modelStatusText: '',
          handsCount: 0,
        });
        if (videoRef.current && videoRef.current.srcObject) {
          const stream = videoRef.current.srcObject as MediaStream;
          stream.getTracks().forEach(track => track.stop());
          videoRef.current.srcObject = null;
        }
        return;
      }

      try {
        onStatusChange({
          cameraActive: false,
          cameraError: null,
          modelLoading: true,
          modelStatusText: 'Requesting camera access...',
          handsCount: 0,
        });

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'user',
          },
          audio: false,
        });

        if (isCancelled) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }

        activeStream = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        onStatusChange({
          cameraActive: true,
          cameraError: null,
          modelLoading: true,
          modelStatusText: 'Loading MediaPipe Hand tracking model...',
          handsCount: 0,
        });

        const landmarker = await initHandLandmarker((msg) => {
          onStatusChange({
            cameraActive: true,
            cameraError: null,
            modelLoading: true,
            modelStatusText: msg,
            handsCount: 0,
          });
        });

        if (isCancelled) return;
        handLandmarkerRef.current = landmarker;

        onStatusChange({
          cameraActive: true,
          cameraError: null,
          modelLoading: false,
          modelStatusText: 'Active',
          handsCount: 0,
        });
      } catch (err: any) {
        console.error('Camera or model initialization error:', err);
        onStatusChange({
          cameraActive: false,
          cameraError: err.message || 'Camera permission denied or device not found',
          modelLoading: false,
          modelStatusText: '',
          handsCount: 0,
        });
      }
    }

    startCameraAndModel();

    return () => {
      isCancelled = true;
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
      }
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(t => t.stop());
        videoRef.current.srcObject = null;
      }
    };
  }, [cameraEnabled, onStatusChange]);

  // Main Render & Vision Detection Loop
  useEffect(() => {
    let animId: number;

    const renderLoop = () => {
      const { width, height } = dimensions;
      if (width === 0 || height === 0) {
        animId = requestAnimationFrame(renderLoop);
        return;
      }

      // 1. Render Background Canvas
      const bgCanvas = bgCanvasRef.current;
      const video = videoRef.current;

      if (bgCanvas) {
        if (bgCanvas.width !== width || bgCanvas.height !== height) {
          bgCanvas.width = width;
          bgCanvas.height = height;
        }
        const bgCtx = bgCanvas.getContext('2d');
        if (bgCtx) {
          if (backgroundType === 'webcam' && video && video.readyState >= 2) {
            bgCtx.save();
            bgCtx.translate(width, 0);
            bgCtx.scale(-1, 1);
            // Maintain aspect ratio cover
            const vidW = video.videoWidth || 1280;
            const vidH = video.videoHeight || 720;
            const hRatio = width / vidW;
            const vRatio = height / vidH;
            const ratio = Math.max(hRatio, vRatio);
            const centerShiftX = (width - vidW * ratio) / 2;
            const centerShiftY = (height - vidH * ratio) / 2;

            bgCtx.drawImage(
              video,
              0,
              0,
              vidW,
              vidH,
              centerShiftX,
              centerShiftY,
              vidW * ratio,
              vidH * ratio
            );
            bgCtx.restore();
          } else if (backgroundType === 'custom' && customImgRef.current) {
            const img = customImgRef.current;
            bgCtx.save();
            const hRatio = width / img.width;
            const vRatio = height / img.height;
            const ratio = Math.max(hRatio, vRatio);
            const cx = (width - img.width * ratio) / 2;
            const cy = (height - img.height * ratio) / 2;
            bgCtx.drawImage(img, 0, 0, img.width, img.height, cx, cy, img.width * ratio, img.height * ratio);
            bgCtx.restore();
          } else {
            drawScenicBackground(bgCtx, width, height, backgroundType);
          }
        }
      }

      // Render a real blurred copy above the sharp scene and erase it with the wipe mask.
      const blurCanvas = blurCanvasRef.current;
      const blurMaskCanvas = blurMaskCanvasRef.current;
      if (blurCanvas && blurMaskCanvas && started && bgCanvas) {
        if (blurCanvas.width !== width || blurCanvas.height !== height) {
          blurCanvas.width = width;
          blurCanvas.height = height;
        }
        const blurCtx = blurCanvas.getContext('2d');
        if (blurCtx) {
          blurCtx.clearRect(0, 0, width, height);
          blurCtx.save();
          blurCtx.filter = 'blur(18px)';
          blurCtx.drawImage(bgCanvas, 0, 0);
          blurCtx.restore();
          blurCtx.globalCompositeOperation = 'destination-in';
          blurCtx.drawImage(blurMaskCanvas, 0, 0);
          blurCtx.globalCompositeOperation = 'source-over';
        }
      }

      // 2. Process MediaPipe Hand Tracking
      const overlayCanvas = overlayCanvasRef.current;
      if (overlayCanvas) {
        if (overlayCanvas.width !== width || overlayCanvas.height !== height) {
          overlayCanvas.width = width;
          overlayCanvas.height = height;
        }
        const overlayCtx = overlayCanvas.getContext('2d');
        if (overlayCtx) {
          overlayCtx.clearRect(0, 0, width, height);

          let detectedHands: DetectedWipePoint[] = [];

          if (
            cameraEnabled &&
            video &&
            video.readyState >= 2 &&
            handLandmarkerRef.current &&
            video.currentTime !== lastVideoTimeRef.current
          ) {
            lastVideoTimeRef.current = video.currentTime;
            try {
              const startTimeMs = performance.now();
              const results = handLandmarkerRef.current.detectForVideo(video, startTimeMs);
              detectedHands = detectWipePointsFromHand(results, width, height, wipeTool);
            } catch (detectionErr) {
              // Video frame might be skipping or closing
            }
          }

          // Update hand count only after the video and tracker are genuinely ready.
          // This must not overwrite a real camera error while no stream exists.
          if (cameraEnabled && video && video.readyState >= 2 && handLandmarkerRef.current) {
            onStatusChange({
              cameraActive: true,
              cameraError: null,
              modelLoading: false,
              modelStatusText: 'Active',
              handsCount: detectedHands.length,
            });
          }

          // Process and draw each detected hand
          const activeHandIndices = new Set<number>();

          detectedHands.forEach((hand) => {
            activeHandIndices.add(hand.handIndex);
            const target = backgroundType === 'webcam' && video
              ? mapVideoPointToCanvas(hand.x, hand.y, video)
              : { x: (1 - hand.x) * width, y: hand.y * height };
            const targetX = target.x;
            const targetY = target.y;

            // Coordinate smoothing
            const prev = lastHandPosRef.current.get(hand.handIndex);
            let smoothX = targetX;
            let smoothY = targetY;

            if (prev) {
              smoothX = prev.x + (targetX - prev.x) * 0.75;
              smoothY = prev.y + (targetY - prev.y) * 0.75;
              if (started && hand.isFist) {
                performWipeStroke(prev.x, prev.y, smoothX, smoothY, hand.radius);
              }
            } else if (started && hand.isFist) {
              performWipeStroke(smoothX, smoothY, smoothX, smoothY, hand.radius);
            }

            lastHandPosRef.current.set(hand.handIndex, { x: smoothX, y: smoothY });

            // Visual feedback on overlay canvas
            // Wiper halo / indicator
            overlayCtx.save();
            overlayCtx.beginPath();
            overlayCtx.arc(smoothX, smoothY, hand.radius, 0, Math.PI * 2);
            overlayCtx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
            overlayCtx.lineWidth = 2;
            overlayCtx.setLineDash([4, 4]);
            overlayCtx.stroke();

            // Center glow
            const glow = overlayCtx.createRadialGradient(smoothX, smoothY, 2, smoothX, smoothY, hand.radius * 0.5);
            glow.addColorStop(0, 'rgba(56, 189, 248, 0.4)');
            glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
            overlayCtx.fillStyle = glow;
            overlayCtx.fill();

            // Draw hand skeleton if enabled
            if (showHandSkeleton && hand.landmarks.length > 0) {
              overlayCtx.setLineDash([]);
              overlayCtx.strokeStyle = 'rgba(14, 165, 233, 0.45)';
              overlayCtx.lineWidth = 1.5;

              // Finger bone sequences
              const fingerBones = [
                [0, 1, 2, 3, 4], // Thumb
                [0, 5, 6, 7, 8], // Index
                [0, 9, 10, 11, 12], // Middle
                [0, 13, 14, 15, 16], // Ring
                [0, 17, 18, 19, 20], // Pinky
                [5, 9, 13, 17], // Palm knuckles
              ];

              fingerBones.forEach((bones) => {
                overlayCtx.beginPath();
                bones.forEach((ptIdx, i) => {
                  const pt = hand.landmarks[ptIdx];
                  const mapped = backgroundType === 'webcam' && video
                    ? mapVideoPointToCanvas(pt.x, pt.y, video)
                    : { x: (1 - pt.x) * width, y: pt.y * height };
                  const px = mapped.x;
                  const py = mapped.y;
                  if (i === 0) overlayCtx.moveTo(px, py);
                  else overlayCtx.lineTo(px, py);
                });
                overlayCtx.stroke();
              });

              // Fingertip glowing dots
              [4, 8, 12, 16, 20].forEach((tipIdx) => {
                const pt = hand.landmarks[tipIdx];
                const mapped = backgroundType === 'webcam' && video
                  ? mapVideoPointToCanvas(pt.x, pt.y, video)
                  : { x: (1 - pt.x) * width, y: pt.y * height };
                const px = mapped.x;
                const py = mapped.y;
                overlayCtx.beginPath();
                overlayCtx.arc(px, py, 4, 0, Math.PI * 2);
                overlayCtx.fillStyle = tipIdx === 8 ? '#38bdf8' : '#e0f2fe';
                overlayCtx.fill();
              });
            }

            overlayCtx.restore();
          });

          // Remove hands that disappeared
          lastHandPosRef.current.forEach((_, key) => {
            if (!activeHandIndices.has(key)) {
              lastHandPosRef.current.delete(key);
            }
          });
        }
      }

      animId = requestAnimationFrame(renderLoop);
    };

    animId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animId);
  }, [
    dimensions,
    cameraEnabled,
    started,
    backgroundType,
    wipeTool,
    showHandSkeleton,
    onStatusChange,
    mapVideoPointToCanvas,
    performWipeStroke,
  ]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden select-none touch-none bg-slate-950 flex items-center justify-center"
    >
      {/* Hidden webcam video element */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className="hidden"
      />

      {/* Layer 1: Background Canvas (Clear view - webcam or scenic) */}
      <canvas
        ref={bgCanvasRef}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />

      <canvas
        ref={blurCanvasRef}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />

      <canvas ref={blurMaskCanvasRef} className="hidden" />

      {/* Layer 2: Foggy Frosted Glass Canvas (Wipe surface with destination-out) */}
      <canvas
        ref={fogCanvasRef}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />

      {/* Layer 3: Overlay Canvas for Hand Skeleton and Wiper Cursors */}
      <canvas
        ref={overlayCanvasRef}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />
    </div>
  );
};
