/**
 * Zero-build HLS helper built on locally vendored vendor/hls/hls.min.js
 * (Apache-2.0) with native Safari HLS fallback.
 *
 * Supports:
 *  1. attachLiveVideo(videoEl, streamUrl, onError) -> { stop() }
 *  2. grabStreamFrame(streamUrl, timeoutMs) -> Promise<string> (JPEG dataURL)
 *     Starts the stream, captures 1 decoded frame to <canvas>, and immediately
 *     destroys the stream so no continuous bandwidth is consumed.
 */

export function canPlayHls() {
  if (typeof window === "undefined") return false;
  if (window.Hls && typeof window.Hls.isSupported === "function" && window.Hls.isSupported()) {
    return true;
  }
  const v = document.createElement("video");
  return Boolean(v.canPlayType && v.canPlayType("application/vnd.apple.mpegurl"));
}

export function attachLiveVideo(videoEl, streamUrl, { onReady, onError } = {}) {
  let hls = null;
  let stopped = false;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (hls) {
      try {
        hls.destroy();
      } catch {}
      hls = null;
    }
    try {
      videoEl.pause();
      videoEl.removeAttribute("src");
      videoEl.load();
    } catch {}
  };

  videoEl.muted = true;
  videoEl.playsInline = true;
  videoEl.crossOrigin = "anonymous";

  if (window.Hls && window.Hls.isSupported()) {
    hls = new window.Hls({
      enableWorker: true,
      lowLatencyMode: false,
      backBufferLength: 8,
      maxBufferLength: 12,
      maxMaxBufferLength: 18,
      liveSyncDurationCount: 2,
    });
    hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
      if (stopped) return;
      videoEl.play().catch(() => {});
      if (onReady) onReady();
    });
    hls.on(window.Hls.Events.ERROR, (_evt, data) => {
      if (data?.fatal && !stopped) {
        stop();
        if (onError) onError(new Error(data.details || "HLS fatal error"));
      }
    });
    hls.loadSource(streamUrl);
    hls.attachMedia(videoEl);
  } else if (videoEl.canPlayType("application/vnd.apple.mpegurl")) {
    videoEl.src = streamUrl;
    const handleLoaded = () => {
      if (stopped) return;
      videoEl.play().catch(() => {});
      if (onReady) onReady();
    };
    const handleErr = () => {
      if (stopped) return;
      stop();
      if (onError) onError(new Error("Native HLS playback error"));
    };
    videoEl.addEventListener("loadedmetadata", handleLoaded, { once: true });
    videoEl.addEventListener("error", handleErr, { once: true });
  } else {
    if (onError) onError(new Error("HLS not supported in this browser"));
  }

  return { stop };
}

/**
 * Connects to an HLS stream, waits for the first decoded video frame,
 * captures it onto an offscreen <canvas>, and immediately tears down the stream.
 */
export function grabStreamFrame(streamUrl, timeoutMs = 12000) {
  return new Promise((resolve, reject) => {
    if (!canPlayHls()) {
      reject(new Error("HLS playback not supported"));
      return;
    }

    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = "anonymous";
    video.style.position = "fixed";
    video.style.left = "-9999px";
    video.style.width = "16px";
    video.style.height = "16px";
    video.style.opacity = "0";
    video.style.pointerEvents = "none";
    document.body.appendChild(video);

    let done = false;
    let handle = null;

    const cleanup = () => {
      clearTimeout(timer);
      if (handle) handle.stop();
      video.remove();
    };

    const fail = (err) => {
      if (done) return;
      done = true;
      cleanup();
      reject(err);
    };

    const capture = () => {
      if (done) return;
      if (!video.videoWidth || !video.videoHeight) return;
      done = true;
      try {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
        cleanup();
        resolve(dataUrl);
      } catch (err) {
        cleanup();
        reject(err);
      }
    };

    const timer = setTimeout(() => fail(new Error("Timed out grabbing HLS frame")), timeoutMs);

    video.addEventListener("loadeddata", () => {
      // Wait one paint frame so the decoder outputs a non-black frame
      requestAnimationFrame(() => {
        if (video.videoWidth > 0) capture();
      });
    });
    video.addEventListener("timeupdate", () => {
      if (video.currentTime > 0 && video.videoWidth > 0) capture();
    });

    handle = attachLiveVideo(video, streamUrl, {
      onError: (err) => fail(err),
    });
  });
}
