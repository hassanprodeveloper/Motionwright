// Adapted from Orca src/main/speech/{openai-transcription-client,stt-audio-resample}.ts (MIT, © 2026 Lovecast Inc.).

export function resampleToRate(
  samples: Float32Array,
  inputRate: number,
  outputRate: number,
): Float32Array {
  if (
    samples.length === 0 ||
    !Number.isFinite(inputRate) ||
    !Number.isFinite(outputRate) ||
    inputRate <= 0 ||
    outputRate <= 0 ||
    inputRate === outputRate
  ) {
    return samples
  }
  const outputLength = Math.max(1, Math.round((samples.length * outputRate) / inputRate))
  const output = new Float32Array(outputLength)
  const ratio = inputRate / outputRate
  for (let i = 0; i < outputLength; i += 1) {
    const source = i * ratio
    const left = Math.floor(source)
    const right = Math.min(left + 1, samples.length - 1)
    const weight = source - left
    output[i] = (samples[left] ?? 0) * (1 - weight) + (samples[right] ?? 0) * weight
  }
  return output
}

/** 16-bit mono PCM WAV of the chunks, in order. */
export function encodePcm16Wav(chunks: Float32Array[], sampleRate: number): Buffer {
  const dataBytes = chunks.reduce((sum, chunk) => sum + chunk.length, 0) * 2
  const buffer = Buffer.alloc(44 + dataBytes)
  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + dataBytes, 4)
  buffer.write('WAVE', 8)
  buffer.write('fmt ', 12)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(1, 22)
  buffer.writeUInt32LE(sampleRate, 24)
  buffer.writeUInt32LE(sampleRate * 2, 28)
  buffer.writeUInt16LE(2, 32)
  buffer.writeUInt16LE(16, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(dataBytes, 40)
  let offset = 44
  for (const samples of chunks) {
    for (const sample of samples) {
      const clamped = Math.max(-1, Math.min(1, sample))
      buffer.writeInt16LE(Math.round(clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff), offset)
      offset += 2
    }
  }
  return buffer
}
