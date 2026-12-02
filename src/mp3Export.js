import * as lamejs from "@breezystack/lamejs";

function floatTo16BitPcm(float32Array) {
  const pcm = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, float32Array[i]));
    pcm[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return pcm;
}

export async function convertBlobToMp3(blob, kbps = 128) {
  if (!blob || blob.size === 0) {
    throw new Error("Recorded audio is empty.");
  }

  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const decodeCtx = new AudioCtx();

  try {
    const audioBuffer = await decodeCtx.decodeAudioData(arrayBuffer);
    const channels = audioBuffer.numberOfChannels >= 2 ? 2 : 1;
    const sampleRate = audioBuffer.sampleRate;

    const leftPcm = floatTo16BitPcm(audioBuffer.getChannelData(0));
    const rightPcm =
      channels === 2 ? floatTo16BitPcm(audioBuffer.getChannelData(1)) : null;

    const Encoder = lamejs.Mp3Encoder || lamejs.default?.Mp3Encoder;
    if (!Encoder) {
      throw new Error("MP3 encoder unavailable.");
    }

    const encoder = new Encoder(channels, sampleRate, kbps);
    const mp3Chunks = [];
    const blockSize = 1152;

    for (let i = 0; i < leftPcm.length; i += blockSize) {
      const leftChunk = leftPcm.subarray(i, i + blockSize);
      let encoded;
      if (channels === 2 && rightPcm) {
        const rightChunk = rightPcm.subarray(i, i + blockSize);
        encoded = encoder.encodeBuffer(leftChunk, rightChunk);
      } else {
        encoded = encoder.encodeBuffer(leftChunk);
      }
      if (encoded && encoded.length > 0) {
        mp3Chunks.push(new Uint8Array(encoded));
      }
    }

    const flushed = encoder.flush();
    if (flushed && flushed.length > 0) {
      mp3Chunks.push(new Uint8Array(flushed));
    }

    return new Blob(mp3Chunks, { type: "audio/mp3" });
  } finally {
    await decodeCtx.close().catch(() => {});
  }
}

export async function downloadTakeAsMp3(blob, fileBaseName = "take") {
  const mp3Blob = await convertBlobToMp3(blob, 128);
  const safeName =
    fileBaseName
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "") || "take";

  const url = URL.createObjectURL(mp3Blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeName}.mp3`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}