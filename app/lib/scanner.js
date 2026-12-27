// Reads QR codes from the live camera or from a photo.
let decoder;
const loadDecoder = () =>
  (decoder ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'app/vendor/jsQR.js';
    script.onload = () => resolve(window.jsQR);
    script.onerror = reject;
    document.head.append(script);
  }));

const canvas = document.createElement('canvas');

async function decode(source, width, height) {
  const jsQR = await loadDecoder();
  const scale = Math.min(1, 900 / Math.max(width, height));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(pixels.data, canvas.width, canvas.height)?.data ?? null;
}

/**
 * Shows the camera in the video element and calls onText for every code seen,
 * until onText returns true or the returned function is called.
 * Rejects when there is no camera or the person said no.
 */
export function watchCamera(video, onText) {
  let running = true;
  let stream;
  const stop = () => {
    running = false;
    stream?.getTracks().forEach((track) => track.stop());
  };
  const ready = (async () => {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera');
    await loadDecoder();
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    if (!running) return stop();
    video.srcObject = stream;
    await video.play();
    const look = async () => {
      if (!running) return;
      if (video.videoWidth) {
        const text = await decode(video, video.videoWidth, video.videoHeight);
        if (running && text && onText(text)) return stop();
      }
      setTimeout(look, 140);
    };
    look();
  })();
  return { ready, stop };
}

/** The text of the QR code in an image file, or null. */
export async function readPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return await decode(image, image.naturalWidth, image.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}
