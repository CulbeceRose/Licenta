import React, { useRef, useEffect, useCallback, useState } from "react";
import "./AjustPanel.css";

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  let h,
    s,
    l = (max + min) / 2;
  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
      default:
        h = 0;
    }
    h /= 6;
  }
  return [h * 360, s, l];
}

function hslToRgb(h_deg, s, l) {
  let r_out, g_out, b_out;
  let h = h_deg / 360;
  if (s === 0) {
    r_out = g_out = b_out = l;
  } else {
    const hue2rgb_fn = (p, q, t_in) => {
      let t = t_in;
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q_val = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p_val = 2 * l - q_val;
    r_out = hue2rgb_fn(p_val, q_val, h + 1 / 3);
    g_out = hue2rgb_fn(p_val, q_val, h);
    b_out = hue2rgb_fn(p_val, q_val, h - 1 / 3);
  }
  return [
    Math.round(r_out * 255),
    Math.round(g_out * 255),
    Math.round(b_out * 255),
  ];
}

const defaultAdjustmentValues = {
  brightness: 0,
  contrast: 0,
  hueDeg: 0,
  saturation: 0,
  vibrance: 0,
  sepia: 0,
  noise: 0,
  blurRadius: 0,
  sharpenStrength: 0,
  vignetteSize: 0.5,
  vignetteAmount: 0,
  zoomBlur: 0,
  dotScreen: 0,
  hexPixelate: 0,
  swirlAngle: 0,
  shadows: 0,
  highlights: 0,
  clarity: 0,
  whites: 0,
  blacks: 0,
  warmth: 0,
};

export default function AjustPanel({
  imageSrc,
  onAdjustmentsApplied,
  brightness,
  onChangeBrightness,
  contrast,
  onChangeContrast,
  hueDeg,
  onChangeHue,
  saturation,
  onChangeSaturation,
  vibrance,
  onChangeVibrance,
  sepia,
  onChangeSepia,
  noise,
  onChangeNoise,
  blurRadius,
  onChangeBlurRadius,
  sharpenStrength,
  onChangeSharpenStrength,
  vignetteSize,
  onChangeVignetteSize,
  vignetteAmount,
  onChangeVignetteAmount,
  zoomBlur,
  onChangeZoomBlur,
  dotScreen,
  onChangeDotScreen,
  swirlAngle,
  onChangeSwirlAngle,
  shadows,
  onChangeShadows,
  highlights,
  onChangeHighlights,
  hexPixelate,
  onChangeHexPixelate,

  clarity,
  onChangeClarity,
  whites,
  onChangeWhites,
  blacks,
  onChangeBlacks,
  warmth,
  onChangeWarmth,
}) {
  const canvasRef = useRef(null);
  const imageObjectRef = useRef(null);

  const applyVignette = useCallback(
    (ctx) => {
      if (!canvasRef.current || vignetteAmount <= 0) return;
      const canvas = canvasRef.current;
      const { width, height } = canvas;
      if (width === 0 || height === 0) return;

      const R = Math.min(width, height) / 1.8;
      const innerRadiusFactor = Math.max(0.05, 0.2 + (1 - vignetteSize) * 0.75);
      const innerRadius = R * innerRadiusFactor;
      let outerRadius = R / Math.max(0.1, innerRadiusFactor * 0.7);
      if (innerRadius >= outerRadius)
        outerRadius = innerRadius + Math.max(1, width * 0.01);

      let gradient = ctx.createRadialGradient(
        width / 2,
        height / 2,
        innerRadius,
        width / 2,
        height / 2,
        outerRadius
      );
      gradient.addColorStop(0, `rgba(0,0,0,0)`);
      gradient.addColorStop(1, `rgba(0,0,0,${vignetteAmount})`);

      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
    },
    [vignetteSize, vignetteAmount]
  );

  const applyAdjustments = useCallback(() => {
    if (!canvasRef.current || !imageObjectRef.current) return;

    const ctx = canvasRef.current.getContext("2d");
    const canvas = canvasRef.current;
    const img = imageObjectRef.current;
    const w = img.width;
    const h = img.height;

    if (img.width === 0 || img.height === 0) return;

    if (canvas.width !== img.width || canvas.height !== img.height) {
      canvas.width = img.width;
      canvas.height = img.height;
    }

    ctx.filter = "none";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    let imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      let r = data[i],
        g = data[i + 1],
        b = data[i + 2];

      if (brightness !== 0) {
        const bVal = brightness * 100;
        r += bVal;
        g += bVal;
        b += bVal;
      }
      if (contrast !== 0) {
        const cFactor = 1.0 + contrast;
        r = (r / 255 - 0.5) * cFactor + 0.5;
        g = (g / 255 - 0.5) * cFactor + 0.5;
        b = (b / 255 - 0.5) * cFactor + 0.5;
        r *= 255;
        g *= 255;
        b *= 255;
      }
      if (saturation !== 0) {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        r = lum + (r - lum) * (1 + saturation);
        g = lum + (g - lum) * (1 + saturation);
        b = lum + (b - lum) * (1 + saturation);
      }
      if (vibrance !== 0) {
        const maxVal = Math.max(r, g, b);
        r += (maxVal - r) * vibrance;
        g += (maxVal - g) * vibrance;
        b += (maxVal - b) * vibrance;
      }
      if (sepia > 0) {
        const or_s = r,
          og_s = g,
          ob_s = b;
        const sr = or_s * 0.393 + og_s * 0.769 + ob_s * 0.189,
          sg = or_s * 0.349 + og_s * 0.686 + ob_s * 0.168,
          sb = or_s * 0.272 + og_s * 0.534 + ob_s * 0.131;
        r = sr * sepia + or_s * (1 - sepia);
        g = sg * sepia + og_s * (1 - sepia);
        b = sb * sepia + ob_s * (1 - sepia);
      }
      if (hueDeg !== 0) {
        let [h, s, l_hsl] = rgbToHsl(r, g, b);
        h = h + hueDeg;
        while (h < 0) h += 360;
        h %= 360;
        [r, g, b] = hslToRgb(h, s, l_hsl);
      }
      if (warmth !== 0) {
        const wv = warmth * 30;
        r += wv;
        b -= wv;
      }
      if (shadows !== 0 || highlights !== 0) {
        const lm = 0.299 * r + 0.587 * g + 0.114 * b;
        if (shadows !== 0 && lm < 85) {
          const sa = shadows * 40;
          r += sa;
          g += sa;
          b += sa;
        }
        if (highlights !== 0 && lm > 170) {
          const ha = highlights * 40;
          r += ha;
          g += ha;
          b += ha;
        }
      }
      if (whites !== 0 || blacks !== 0) {
        const lm2 = (r + g + b) / 3;
        if (whites !== 0 && lm2 > 200) {
          r += whites * 25;
          g += whites * 25;
          b += whites * 25;
        }
        if (blacks !== 0 && lm2 < 55) {
          r += blacks * 25;
          g += blacks * 25;
          b += blacks * 25;
        }
      }

      if (noise > 0) {
        const nv = (Math.random() - 0.5) * noise * 255 * 0.15;
        r += nv;
        g += nv;
        b += nv;
      }

      data[i] = Math.max(0, Math.min(255, r));
      data[i + 1] = Math.max(0, Math.min(255, g));
      data[i + 2] = Math.max(0, Math.min(255, b));
    }
    const dataSnapshotForConvolution = new Uint8ClampedArray(data);

    if (clarity > 0) {
      const blurRadiusForClarity = 5;
      const blurredData = new Uint8ClampedArray(data.length);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let rs = 0,
            gs = 0,
            bs = 0,
            c = 0;
          for (
            let ky = -blurRadiusForClarity;
            ky <= blurRadiusForClarity;
            ky++
          ) {
            for (
              let kx = -blurRadiusForClarity;
              kx <= blurRadiusForClarity;
              kx++
            ) {
              const scx = Math.min(w - 1, Math.max(0, x + kx));
              const scy = Math.min(h - 1, Math.max(0, y + ky));
              const pi = (scy * w + scx) * 4;
              rs += dataSnapshotForConvolution[pi];
              gs += dataSnapshotForConvolution[pi + 1];
              bs += dataSnapshotForConvolution[pi + 2];
              c++;
            }
          }
          const i = (y * w + x) * 4;
          blurredData[i] = rs / c;
          blurredData[i + 1] = gs / c;
          blurredData[i + 2] = bs / c;
        }
      }

      for (let i = 0; i < data.length; i += 4) {
        const detailR = dataSnapshotForConvolution[i] - blurredData[i];
        const detailG = dataSnapshotForConvolution[i + 1] - blurredData[i + 1];
        const detailB = dataSnapshotForConvolution[i + 2] - blurredData[i + 2];
        data[i] += detailR * clarity;
        data[i + 1] += detailG * clarity;
        data[i + 2] += detailB * clarity;
      }
    }
    //BLUR
    const blurKHS = Math.floor(blurRadius);
    if (blurKHS > 0) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let rs = 0,
            gs = 0,
            bs = 0,
            c = 0;
          for (let ky = -blurKHS; ky <= blurKHS; ky++) {
            for (let kx = -blurKHS; kx <= blurKHS; kx++) {
              const scx = Math.min(w - 1, Math.max(0, x + kx));
              const scy = Math.min(h - 1, Math.max(0, y + ky));
              const pi = (scy * w + scx) * 4;
              rs += dataSnapshotForConvolution[pi];
              gs += dataSnapshotForConvolution[pi + 1];
              bs += dataSnapshotForConvolution[pi + 2];
              c++;
            }
          }
          const i = (y * w + x) * 4;
          data[i] = rs / c;
          data[i + 1] = gs / c;
          data[i + 2] = bs / c;
        }
      }
    }
    if (sharpenStrength > 0) {
      const K = [0, -1, 0, -1, 5, -1, 0, -1, 0];
      const shd = new Uint8ClampedArray(data.length);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (y > 0 && y < h - 1 && x > 0 && x < w - 1) {
            let rs = 0,
              gs = 0,
              bs = 0;
            for (let ky = -1; ky <= 1; ky++) {
              for (let kx = -1; kx <= 1; kx++) {
                const scx = x + kx,
                  scy = y + ky;
                const si = (scy * w + scx) * 4,
                  wt = K[(ky + 1) * 3 + (kx + 1)];
                rs += dataSnapshotForConvolution[si] * wt;
                gs += dataSnapshotForConvolution[si + 1] * wt;
                bs += dataSnapshotForConvolution[si + 2] * wt;
              }
            }
            shd[i] = Math.max(0, Math.min(255, rs));
            shd[i + 1] = Math.max(0, Math.min(255, gs));
            shd[i + 2] = Math.max(0, Math.min(255, bs));
            shd[i + 3] = dataSnapshotForConvolution[i + 3];
          } else {
            shd[i] = dataSnapshotForConvolution[i];
            shd[i + 1] = dataSnapshotForConvolution[i + 1];
            shd[i + 2] = dataSnapshotForConvolution[i + 2];
            shd[i + 3] = dataSnapshotForConvolution[i + 3];
          }
        }
      }
      for (let i = 0; i < data.length; i += 4) {
        data[i] = data[i] * (1 - sharpenStrength) + shd[i] * sharpenStrength;
        data[i + 1] =
          data[i + 1] * (1 - sharpenStrength) + shd[i + 1] * sharpenStrength;
        data[i + 2] =
          data[i + 2] * (1 - sharpenStrength) + shd[i + 2] * sharpenStrength;
      }
    }

    if (swirlAngle !== 0) {
      const swirlData = new Uint8ClampedArray(data.length);
      const centerX = w / 2;
      const centerY = h / 2;
      const swirlRadius = Math.min(centerX, centerY);
      const angleRad = (swirlAngle * Math.PI) / 180;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const dx = x - centerX;
          const dy = y - centerY;
          const distance = Math.sqrt(dx * dx + dy * dy);
          const i = (y * w + x) * 4;
          if (distance < swirlRadius) {
            const percent = (swirlRadius - distance) / swirlRadius;
            const angle = Math.atan2(dy, dx) + percent * percent * angleRad;
            const srcX = Math.round(centerX + distance * Math.cos(angle));
            const srcY = Math.round(centerY + distance * Math.sin(angle));
            if (srcX >= 0 && srcX < w && srcY >= 0 && srcY < h) {
              const srcI = (srcY * w + srcX) * 4;
              swirlData[i] = dataSnapshotForConvolution[srcI];
              swirlData[i + 1] = dataSnapshotForConvolution[srcI + 1];
              swirlData[i + 2] = dataSnapshotForConvolution[srcI + 2];
              swirlData[i + 3] = dataSnapshotForConvolution[srcI + 3];
            } else {
              swirlData[i] = data[i];
              swirlData[i + 1] = data[i + 1];
              swirlData[i + 2] = data[i + 2];
              swirlData[i + 3] = data[i + 3];
            }
          } else {
            swirlData[i] = data[i];
            swirlData[i + 1] = data[i + 1];
            swirlData[i + 2] = data[i + 2];
            swirlData[i + 3] = data[i + 3];
          }
        }
      }
      data.set(swirlData);
    }

    if (zoomBlur > 0) {
      const zoomData = new Uint8ClampedArray(data.length);
      const centerX = w / 2;
      const centerY = h / 2;
      const strength = zoomBlur * 0.1;
      const samples = 20.0;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          let r = 0,
            g = 0,
            b = 0;
          const dx = x - centerX;
          const dy = y - centerY;

          for (let j = 0; j < 1; j += 1.0 / samples) {
            const sampleX = Math.round(x - dx * j * strength);
            const sampleY = Math.round(y - dy * j * strength);
            if (sampleX >= 0 && sampleX < w && sampleY >= 0 && sampleY < h) {
              const sampleI = (sampleY * w + sampleX) * 4;
              r += dataSnapshotForConvolution[sampleI];
              g += dataSnapshotForConvolution[sampleI + 1];
              b += dataSnapshotForConvolution[sampleI + 2];
            } else {
              r += dataSnapshotForConvolution[i];
              g += dataSnapshotForConvolution[i + 1];
              b += dataSnapshotForConvolution[i + 2];
            }
          }

          zoomData[i] = r / samples;
          zoomData[i + 1] = g / samples;
          zoomData[i + 2] = b / samples;
          zoomData[i + 3] = 255;
        }
      }
      data.set(zoomData);
    }

    if (dotScreen > 0) {
      const dotData = new Uint8ClampedArray(data);
      const size = dotScreen + 3;

      for (let y = 0; y < h; y += size) {
        for (let x = 0; x < w; x += size) {
          let sumBrightness = 0;
          let count = 0;
          for (let subY = 0; subY < size && y + subY < h; subY++) {
            for (let subX = 0; subX < size && x + subX < w; subX++) {
              const i = ((y + subY) * w + (x + subX)) * 4;
              const r = dataSnapshotForConvolution[i];
              const g = dataSnapshotForConvolution[i + 1];
              const b = dataSnapshotForConvolution[i + 2];
              sumBrightness += (r + g + b) / 3;
              count++;
            }
          }
          const avgBrightness = sumBrightness / count / 255;

          const radius = (size / 2) * (1.0 - avgBrightness);

          for (let subY = 0; subY < size && y + subY < h; subY++) {
            for (let subX = 0; subX < size && x + subX < w; subX++) {
              const dist = Math.sqrt(
                Math.pow(subX - size / 2, 2) + Math.pow(subY - size / 2, 2)
              );
              if (dist < radius) {
                const i = ((y + subY) * w + (x + subX)) * 4;
                dotData[i] = 0;
                dotData[i + 1] = 0;
                dotData[i + 2] = 0;
              }
            }
          }
        }
      }
      data.set(dotData);
    }
    if (hexPixelate > 2) {
      const hexData = new Uint8ClampedArray(data.length);
      const size = hexPixelate;
      const hex_h = size * Math.sqrt(3);
      const hex_w = size * 2;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const row = Math.floor(y / (hex_h / 2));
          const col = Math.floor((x - (row % 2) * size) / hex_w);
          let cx, cy;
          cy = row * (hex_h / 2);
          cx = col * hex_w + (row % 2) * size;
          const candidates = [
            { x: cx, y: cy },
            { x: cx + hex_w / 2, y: cy + hex_h / 2 },
            { x: cx + hex_w, y: cy },
            { x: cx + hex_w / 2, y: cy - hex_h / 2 },
          ];
          let closest = candidates[0];
          let minDist = Infinity;
          for (const p of candidates) {
            const dist = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
            if (dist < minDist) {
              minDist = dist;
              closest = p;
            }
          }
          const finalX = Math.round(closest.x);
          const finalY = Math.round(closest.y);
          if (finalX >= 0 && finalX < w && finalY >= 0 && finalY < h) {
            const i = (y * w + x) * 4;
            const srcI = (finalY * w + finalX) * 4;
            hexData[i] = dataSnapshotForConvolution[srcI];
            hexData[i + 1] = dataSnapshotForConvolution[srcI + 1];
            hexData[i + 2] = dataSnapshotForConvolution[srcI + 2];
            hexData[i + 3] = 255;
          }
        }
      }
      data.set(hexData);
    }

    ctx.putImageData(imageData, 0, 0);
    applyVignette(ctx);
  }, [
    brightness,
    contrast,
    hueDeg,
    saturation,
    vibrance,
    sepia,
    noise,
    blurRadius,
    sharpenStrength,
    vignetteSize,
    vignetteAmount,
    zoomBlur,
    hexPixelate,
    dotScreen,
    swirlAngle,
    shadows,
    highlights,
    clarity,
    whites,
    blacks,
    warmth,
    clarity,
    swirlAngle,
    hexPixelate,
    applyVignette,
  ]);

  useEffect(() => {
    if (!imageSrc) {
      imageObjectRef.current = null;
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      imageObjectRef.current = img;
      applyAdjustments();
    };

    img.onerror = () => {
      console.error("Failed to load image");
      imageObjectRef.current = null;
    };

    img.src = imageSrc;
  }, [imageSrc, applyAdjustments]);

  const handleResetAdjustment = (setterCallback, adjustmentKey) => {
    setterCallback(defaultAdjustmentValues[adjustmentKey]);
  };
  const [saveStatus, setSaveStatus] = useState("");

  const handleSavePhoto = async () => {
    if (canvasRef.current && imageObjectRef.current) {
      try {
        const dataUrl = canvasRef.current.toDataURL("image/png");

        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = "imagine-ajustata.png";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setSaveStatus("Se salvează...");
        const response = await fetch("save-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ imageData: dataUrl }),
        });

        if (!response.ok) {
          throw new Error(`Eroare HTTP! Status: ${response.status}`);
        }

        const responseData = await response.json();
        if (responseData.imagePath) {
          setSaveStatus("Salvare reușită! ID: " + responseData.id);
        } else {
          setSaveStatus("Eroare: Răspuns invalid de la server");
        }
      } catch (err) {
        setSaveStatus(`Eroare: ${err.message}`);
        console.error("Eroare salvare:", err);
      }
    }
  };

  const handleApplyToCurrentImage = () => {
    if (
      canvasRef.current &&
      imageObjectRef.current &&
      typeof onAdjustmentsApplied === "function"
    ) {
      const dataUrl = canvasRef.current.toDataURL("image/png");
      onAdjustmentsApplied(dataUrl);
    }
  };

  const renderSliderGroup = (
    label,
    value,
    setter,
    adjKey,
    min,
    max,
    step = 0.01,
    type = "range"
  ) => (
    <div className="slider-group-item">
      <div className="slider-label-value">
        <label htmlFor={`slider-${adjKey}`}>{label}:</label>
        <span>
          {typeof value === "boolean"
            ? value
              ? "Activat"
              : "Dezact."
            : value !== undefined && value !== null
            ? value.toFixed(2)
            : "0.00"}
        </span>
      </div>
      {type === "checkbox" ? (
        <input
          type="checkbox"
          id={`slider-${adjKey}`}
          className="styled-checkbox"
          checked={!!value}
          onChange={(e) => setter(e.target.checked)}
        />
      ) : (
        <input
          type="range"
          id={`slider-${adjKey}`}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => setter(parseFloat(e.target.value))}
        />
      )}
      <button
        className="reset-btn-inline"
        onClick={() => handleResetAdjustment(setter, adjKey)}
      >
        Reset
      </button>
    </div>
  );
  const handleApplyAdjustments = () => {
    if (
      canvasRef.current &&
      imageObjectRef.current &&
      typeof onAdjustmentsApplied === "function"
    ) {
      const dataUrl = canvasRef.current.toDataURL("image/png");
      onAdjustmentsApplied(dataUrl);
    }
  };

  return (
    <div className="panel-content adjustment-panel">
      <div className="canvas-container adjust-canvas-container">
        <canvas ref={canvasRef} className="preview-canvas" />
        {!imageSrc && (
          <div className="loading-overlay">Vă rugăm încărcați o imagine.</div>
        )}
      </div>

      {imageSrc && (
        <>
          <div className="sliders-container adjust-sliders-container">
            {renderSliderGroup(
              "Luminozitate",
              brightness,
              onChangeBrightness,
              "brightness",
              -1,
              1,
              0.01
            )}
            {renderSliderGroup(
              "Contrast",
              contrast,
              onChangeContrast,
              "contrast",
              -1,
              1,
              0.01
            )}
            {renderSliderGroup(
              "Nuanță",
              hueDeg,
              onChangeHue,
              "hueDeg",
              -180,
              180,
              1
            )}
            {renderSliderGroup(
              "Saturație",
              saturation,
              onChangeSaturation,
              "saturation",
              -1,
              1,
              0.01
            )}
            {renderSliderGroup(
              "Vibranță",
              vibrance,
              onChangeVibrance,
              "vibrance",
              -1,
              1,
              0.01
            )}
            {renderSliderGroup(
              "Sepia",
              sepia,
              onChangeSepia,
              "sepia",
              0,
              1,
              0.01
            )}
            {renderSliderGroup(
              "Zgomot",
              noise,
              onChangeNoise,
              "noise",
              0,
              1,
              0.01
            )}
            {renderSliderGroup(
              "Căldură",
              warmth,
              onChangeWarmth,
              "warmth",
              -1,
              1,
              0.01
            )}
            {renderSliderGroup(
              "Umbre",
              shadows,
              onChangeShadows,
              "shadows",
              -1,
              1,
              0.01
            )}
            {renderSliderGroup(
              "Lumini",
              highlights,
              onChangeHighlights,
              "highlights",
              -1,
              1,
              0.01
            )}
            {renderSliderGroup(
              "Albe",
              whites,
              onChangeWhites,
              "whites",
              -1,
              1,
              0.01
            )}
            {renderSliderGroup(
              "Negre",
              blacks,
              onChangeBlacks,
              "blacks",
              -1,
              1,
              0.01
            )}
            {renderSliderGroup(
              "Blur (simplu)",
              blurRadius,
              onChangeBlurRadius,
              "blurRadius",
              0,
              5,
              0.1
            )}
            {renderSliderGroup(
              "Sharpen (simplu)",
              sharpenStrength,
              onChangeSharpenStrength,
              "sharpenStrength",
              0,
              1,
              0.01
            )}
            {renderSliderGroup(
              "Vignette Mărime",
              vignetteSize,
              onChangeVignetteSize,
              "vignetteSize",
              0,
              1,
              0.01
            )}
            {renderSliderGroup(
              "Vignette Cant.",
              vignetteAmount,
              onChangeVignetteAmount,
              "vignetteAmount",
              0,
              1,
              0.01
            )}

            <p className="placeholder-note">Ajustări complexe</p>
            {renderSliderGroup(
              "Claritate (PH)",
              clarity,
              onChangeClarity,
              "clarity",
              0,
              1,
              0.01
            )}

            {renderSliderGroup(
              "Zoom Blur (PH)",
              zoomBlur,
              onChangeZoomBlur,
              "zoomBlur",
              0,
              1,
              0.01
            )}
            {renderSliderGroup(
              "Hex Pixelate (PH)",
              hexPixelate,
              onChangeHexPixelate,
              "hexPixelate",
              0,
              20,
              1
            )}
            {renderSliderGroup(
              "Dot Screen (PH)",
              dotScreen,
              onChangeDotScreen,
              "dotScreen",
              0,
              20,
              1
            )}

            {renderSliderGroup(
              "Swirl Angle (PH)",
              swirlAngle,
              onChangeSwirlAngle,
              "swirlAngle",
              -360,
              360,
              5
            )}
          </div>
          <div className="action-buttons-ajust">
            <button
              onClick={handleSavePhoto}
              className="action-btn save-photo-btn"
            >
              Descarcă Imaginea
            </button>
            {typeof onAdjustmentsApplied === "function" && (
              <button
                onClick={handleApplyAdjustments}
                className="action-btn apply-changes-btn"
              >
                Aplică Ajustările
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
