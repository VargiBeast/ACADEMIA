/** Procedural canvas textures. No external image downloads. */

function canvas(size) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return c;
}

function noise(ctx, size, alpha, color) {
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() * 255) | 0;
    img.data[i] = (img.data[i] + n * alpha) | 0;
    img.data[i + 1] = (img.data[i + 1] + n * alpha) | 0;
    img.data[i + 2] = (img.data[i + 2] + n * alpha) | 0;
  }
  ctx.putImageData(img, 0, 0);
  if (color) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, size, size);
  }
}

export function createTextureFactory(THREE) {
  function toTexture(c, repeatX = 1, repeatY = 1) {
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function grass() {
    const size = 256;
    const c = canvas(size);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#3f8a38";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? "#4ea344" : "#2f6e2c";
      ctx.fillRect(Math.random() * size, Math.random() * size, 2, 3);
    }
    return toTexture(c, 18, 18);
  }

  function dirt() {
    const size = 256;
    const c = canvas(size);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#8a6238";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? "#9a7044" : "#6f4c2a";
      ctx.beginPath();
      ctx.arc(Math.random() * size, Math.random() * size, Math.random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return toTexture(c, 10, 10);
  }

  function pitch(kind) {
    const w = 1024;
    const h = 672;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (kind === "dirt" || kind === "dirt-lined") {
      ctx.fillStyle = "#9a7040";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 4000; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? "#a87b48" : "#7d572e";
        ctx.fillRect(Math.random() * w, Math.random() * h, 3, 2);
      }
    } else {
      const stripe = kind === "pro" || kind === "stadium" || kind === "striped" ? 64 : 0;
      ctx.fillStyle = "#2f8a34";
      ctx.fillRect(0, 0, w, h);
      if (stripe) {
        for (let x = 0; x < w; x += stripe * 2) {
          ctx.fillStyle = "#348f38";
          ctx.fillRect(x, 0, stripe, h);
        }
      }
    }
    const line = kind === "dirt" ? "rgba(236,226,196,0.35)" : "#f4f1d8";
    ctx.strokeStyle = line;
    ctx.lineWidth = kind === "dirt" ? 4 : 6;
    ctx.strokeRect(36, 28, w - 72, h - 56);
    ctx.beginPath();
    ctx.moveTo(w / 2, 28);
    ctx.lineTo(w / 2, h - 28);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 70, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(36, h / 2 - 90, 110, 180);
    ctx.strokeRect(w - 146, h / 2 - 90, 110, 180);
    ctx.strokeRect(36, h / 2 - 46, 46, 92);
    ctx.strokeRect(w - 82, h / 2 - 46, 46, 92);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function wood() {
    const size = 256;
    const c = canvas(size);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#8b5a32";
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? "#7a4c28" : "#9a6840";
      ctx.fillRect(0, y, size, 6);
    }
    return toTexture(c, 2, 2);
  }

  function concrete() {
    const size = 256;
    const c = canvas(size);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#b7b3a8";
    ctx.fillRect(0, 0, size, size);
    noise(ctx, size, 0.08);
    return toTexture(c, 3, 3);
  }

  function glass() {
    const size = 128;
    const c = canvas(size);
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, "#9fd4e6");
    g.addColorStop(1, "#3d6d7a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.strokeRect(8, 8, size - 16, size - 16);
    return toTexture(c, 1, 1);
  }

  function water() {
    const size = 256;
    const c = canvas(size);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#2a7f9a";
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "rgba(190,240,255,0.35)";
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * size, Math.random() * size, 12 + Math.random() * 20, 0, Math.PI);
      ctx.stroke();
    }
    return toTexture(c, 2, 2);
  }

  return { grass, dirt, pitch, wood, concrete, glass, water };
}
