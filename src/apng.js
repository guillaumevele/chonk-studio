// Encodeur APNG minimal (PNG animé) — extension de l'encodeur PNG.
// Structure : SIG + IHDR + acTL + (fcTL + IDAT) + (fcTL + fdAT)* + IEND

import { deflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function ihdrChunk(largeur, hauteur) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(largeur, 0);
  ihdr.writeUInt32BE(hauteur, 4);
  ihdr[8] = 8;  // 8 bits
  ihdr[9] = 6;  // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return chunk('IHDR', ihdr);
}

function actlChunk(nbFrames, nbBoucles = 0) {
  const data = Buffer.alloc(8);
  data.writeUInt32BE(nbFrames, 0);
  data.writeUInt32BE(nbBoucles, 4); // 0 = boucle infinie
  return chunk('acTL', data);
}

function fctlChunk(seq, largeur, hauteur, delayNum, delayDen, disposeOp = 1, blendOp = 0) {
  const data = Buffer.alloc(26);
  data.writeUInt32BE(seq, 0);
  data.writeUInt32BE(largeur, 4);
  data.writeUInt32BE(hauteur, 8);
  data.writeUInt32BE(0, 12); // x_offset
  data.writeUInt32BE(0, 16); // y_offset
  data.writeUInt16BE(delayNum, 20);
  data.writeUInt16BE(delayDen, 22);
  data[24] = disposeOp; // 0=none, 1=background, 2=previous
  data[25] = blendOp;   // 0=source, 1=over
  return chunk('fcTL', data);
}

function imageData(largeur, hauteur, rgba) {
  const stride = largeur * 4;
  const raw = Buffer.alloc((stride + 1) * hauteur);
  for (let y = 0; y < hauteur; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(rgba.buffer, y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  return deflateSync(raw, { level: 9 });
}

/**
 * Encode une animation APNG.
 * @param {number} largeur - largeur d'une frame
 * @param {number} hauteur - hauteur d'une frame
 * @param {Uint8Array[]} frames - tableau de buffers RGBA, un par frame
 * @param {number[]} delaisMs - durée de chaque frame en millisecondes
 * @param {number} boucles - nombre de boucles (0 = infini)
 * @returns {Buffer} le fichier APNG
 */
export function encoderAPNG(largeur, hauteur, frames, delaisMs, boucles = 0) {
  const parties = [SIGNATURE, ihdrChunk(largeur, hauteur), actlChunk(frames.length, boucles)];

  for (let i = 0; i < frames.length; i++) {
    const seq = i === 0 ? 0 : i * 2 - 1; // IDAT has no sequence number.
    // Délai : convertit ms en fraction (delayNum/delayDen)
    const delayDen = 1000;
    const delayNum = Math.round(delaisMs[i] ?? 100);
    parties.push(fctlChunk(seq, largeur, hauteur, delayNum, delayDen, 1, 0));
    const data = imageData(largeur, hauteur, frames[i]);
    if (i === 0) {
      parties.push(chunk('IDAT', data));
    } else {
      // fdAT : 4 octets de numéro de séquence + données compressées
      const seqBuf = Buffer.alloc(4);
      seqBuf.writeUInt32BE(seq + 1, 0);
      parties.push(chunk('fdAT', Buffer.concat([seqBuf, data])));
    }
  }

  parties.push(chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(parties);
}

/**
 * Assemble une planche de sprites (sprite sheet) horizontale à partir de frames RGBA.
 * @param {number} frameLargeur
 * @param {number} frameHauteur
 * @param {Uint8Array[]} frames
 * @returns {{largeur: number, hauteur: number, rgba: Uint8Array}}
 */
export function assemblerPlanche(frameLargeur, frameHauteur, frames) {
  const nbFrames = frames.length;
  const W = frameLargeur * nbFrames;
  const H = frameHauteur;
  const rgba = new Uint8Array(W * H * 4);

  for (let f = 0; f < nbFrames; f++) {
    const frame = frames[f];
    for (let y = 0; y < frameHauteur; y++) {
      for (let x = 0; x < frameLargeur; x++) {
        const srcIdx = (y * frameLargeur + x) * 4;
        const dstIdx = (y * W + f * frameLargeur + x) * 4;
        rgba[dstIdx] = frame[srcIdx];
        rgba[dstIdx + 1] = frame[srcIdx + 1];
        rgba[dstIdx + 2] = frame[srcIdx + 2];
        rgba[dstIdx + 3] = frame[srcIdx + 3];
      }
    }
  }
  return { largeur: W, hauteur: H, rgba };
}
