import { FilesetResolver, HandLandmarker, HandLandmarkerResult } from '@mediapipe/tasks-vision';

export interface DetectedWipePoint {
  x: number; // 0 to 1 (raw MediaPipe coordinate)
  y: number; // 0 to 1
  radius: number; // brush radius in px
  handIndex: number;
  type: 'finger' | 'palm' | 'multi';
  confidence: number;
  isFist: boolean;
  landmarks: Array<{ x: number; y: number; z: number }>;
}

let handLandmarker: HandLandmarker | null = null;
let isLoadingModel = false;

export async function initHandLandmarker(onProgress?: (msg: string) => void): Promise<HandLandmarker> {
  if (handLandmarker) return handLandmarker;
  if (isLoadingModel) {
    // Wait for in-progress load
    while (isLoadingModel) {
      await new Promise(r => setTimeout(r, 100));
    }
    if (handLandmarker) return handLandmarker;
  }

  isLoadingModel = true;
  try {
    onProgress?.('Loading vision engine...');
    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
    );

    onProgress?.('Loading hand tracking model...');
    // Try GPU delegate first, fallback to CPU if unavailable
    try {
      handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    } catch (gpuError) {
      console.warn('GPU delegate failed, falling back to CPU:', gpuError);
      handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
      });
    }

    onProgress?.('Ready');
    return handLandmarker;
  } finally {
    isLoadingModel = false;
  }
}

/**
 * Process a video frame and extract wiping points
 */
export function detectWipePointsFromHand(
  result: HandLandmarkerResult,
  canvasWidth: number,
  canvasHeight: number,
  toolType: 'finger' | 'palm' | 'sponge' | 'squeegee' = 'finger'
): DetectedWipePoint[] {
  if (!result.landmarks || result.landmarks.length === 0) {
    return [];
  }

  const wipePoints: DetectedWipePoint[] = [];

  result.landmarks.forEach((landmarks, handIdx) => {
    // MediaPipe landmarks:
    // 0: Wrist
    // 4: Thumb tip
    // 8: Index tip
    // 12: Middle tip
    // 16: Ring tip
    // 20: Pinky tip
    // 9: Middle MCP (knuckle / center of palm)

    const indexTip = landmarks[8];
    const middleTip = landmarks[12];
    const ringTip = landmarks[16];
    const pinkyTip = landmarks[20];
    const thumbTip = landmarks[4];
    const wrist = landmarks[0];
    const palmCenter = landmarks[9];

    // Compute hand span to determine hand closeness / size
    const dx = indexTip.x - wrist.x;
    const dy = indexTip.y - wrist.y;
    const handSize = Math.sqrt(dx * dx + dy * dy);

    // Check if hand is open or pointing
    // Distance of fingertips to palm
    const distToPalm = (pt: typeof indexTip) => {
      const px = pt.x - palmCenter.x;
      const py = pt.y - palmCenter.y;
      return Math.sqrt(px * px + py * py);
    };

    const indexExtended = distToPalm(indexTip) > handSize * 0.4;
    const middleExtended = distToPalm(middleTip) > handSize * 0.4;
    const ringExtended = distToPalm(ringTip) > handSize * 0.4;
    const pinkyExtended = distToPalm(pinkyTip) > handSize * 0.4;

    const openFingersCount = [indexExtended, middleExtended, ringExtended, pinkyExtended].filter(Boolean).length;
    const isFist = openFingersCount <= 1;

    let targetRadius = 35;
    let wipeX = indexTip.x;
    let wipeY = indexTip.y;
    let type: 'finger' | 'palm' | 'multi' = 'finger';

    if (toolType === 'palm' || (toolType === 'finger' && openFingersCount >= 3)) {
      // Wiping with whole palm or open hand
      wipeX = palmCenter.x;
      wipeY = palmCenter.y;
      targetRadius = Math.max(42, handSize * canvasWidth * 0.24);
      type = 'palm';
    } else if (toolType === 'sponge') {
      wipeX = palmCenter.x;
      wipeY = palmCenter.y;
      targetRadius = 52;
      type = 'palm';
    } else if (toolType === 'squeegee') {
      wipeX = indexTip.x;
      wipeY = indexTip.y;
      targetRadius = 60;
      type = 'finger';
    } else {
      // Precision finger
      wipeX = indexTip.x;
      wipeY = indexTip.y;
      targetRadius = Math.max(12, handSize * canvasWidth * 0.05);
      type = 'finger';
    }

    if (isFist) {
      wipeX = palmCenter.x;
      wipeY = palmCenter.y;
      targetRadius = Math.max(24, handSize * canvasWidth * 0.11);
      type = 'palm';
    }

    // Keep raw landmarks; the renderer applies the background-specific orientation.
    const canvasLandmarks = landmarks.map(lm => ({
      x: lm.x,
      y: lm.y,
      z: lm.z,
    }));

    wipePoints.push({
      x: wipeX,
      y: wipeY,
      radius: targetRadius,
      handIndex: handIdx,
      type,
      confidence: 0.9,
      isFist,
      landmarks: canvasLandmarks,
    });
  });

  return wipePoints;
}
