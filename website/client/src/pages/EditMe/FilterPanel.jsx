"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import "./FilterPanel.css";

const AVAILABLE_FILTERS = [
  { label: "Strălucire Blândă", value: "soft-glow" },
  { label: "Cinematic", value: "cinematic" },
  { label: "Ton Cald", value: "warm-tone" },
  { label: "Ton Rece", value: "cool-tone" },
  { label: "Alb-Negru", value: "black-white" },
  { label: "Mat", value: "matte" },
  { label: "Sepia", value: "sepia" },
  { label: "Contrast Ridicat", value: "high-contrast" },
  { label: "Culoare Vibrantă", value: "vibrant-color" },
  { label: "Film Granulat", value: "grainy-film" },
  { label: "Inversare Culori", value: "invert-colors" },
  { label: "Solarizare", value: "solarize" },
  { label: "Corecție Gamma", value: "gamma-correct" },
  { label: "Nuanțe de Gri", value: "luma-grayscale" },
  { label: "Luminozitate", value: "brightness" },
];

export default function FilterPanel({
  imageSrc,
  onFiltersApplied,
  onSavePhoto,
}) {
  const canvasRef = useRef(null);
  const originalImageBackupRef = useRef(null);
  const lastLoadedImageSrcForBackupRef = useRef(null);
  const [showOriginalOnLongPress, setShowOriginalOnLongPress] = useState(false);
  const longPressTimerRef = useRef(null);

  const initialIntensities = AVAILABLE_FILTERS.reduce((acc, filter) => {
    acc[filter.value] = 0;
    return acc;
  }, {});
  const [filterIntensities, setFilterIntensities] =
    useState(initialIntensities);

  useEffect(() => {
    if (imageSrc) {
      setFilterIntensities(
        AVAILABLE_FILTERS.reduce((acc, filter) => {
          acc[filter.value] = 0;
          return acc;
        }, {})
      );
    } else {
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext("2d");
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
      originalImageBackupRef.current = null;
      lastLoadedImageSrcForBackupRef.current = null;
    }
  }, [imageSrc]);

  useEffect(() => {
    if (!imageSrc || !canvasRef.current) {
      if (canvasRef.current && !imageSrc) {
        const ctx = canvasRef.current.getContext("2d");
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      canvas.width = img.width;
      canvas.height = img.height;

      ctx.drawImage(img, 0, 0);
      if (
        imageSrc !== lastLoadedImageSrcForBackupRef.current ||
        !originalImageBackupRef.current
      ) {
        originalImageBackupRef.current = ctx.getImageData(
          0,
          0,
          img.width,
          img.height
        );
        lastLoadedImageSrcForBackupRef.current = imageSrc;
      }

      if (showOriginalOnLongPress) {
      } else {
        if (originalImageBackupRef.current) {
          applyCurrentFilters(ctx);
        }
      }
    };
    img.src = imageSrc;

    return () => {
      clearTimeout(longPressTimerRef.current);
    };
  }, [imageSrc, filterIntensities, showOriginalOnLongPress]);

  const handlePressStart = () => {
    clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = setTimeout(() => {
      setShowOriginalOnLongPress(true);
    }, 200);
  };

  const handlePressEnd = () => {
    clearTimeout(longPressTimerRef.current);
    if (showOriginalOnLongPress) {
      setShowOriginalOnLongPress(false);
    }
  };

  const applyCurrentFilters = (ctx) => {
    if (!canvasRef.current || !originalImageBackupRef.current) return;

    const canvas = canvasRef.current;
    const workingImageData = new ImageData(
      new Uint8ClampedArray(originalImageBackupRef.current.data),
      originalImageBackupRef.current.width,
      originalImageBackupRef.current.height
    );
    const data = workingImageData.data;
    const pristineData = originalImageBackupRef.current.data;

    for (const filter of AVAILABLE_FILTERS) {
      const intensityValue = filterIntensities[filter.value];
      if (intensityValue === 0) continue;
      const intensity = intensityValue / 100;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        const rOrig = pristineData[i];
        const gOrig = pristineData[i + 1];
        const bOrig = pristineData[i + 2];

        switch (filter.value) {
          case "soft-glow":
            data[i] = Math.min(255, Math.max(0, r + 15 * intensity));
            data[i + 1] = Math.min(255, Math.max(0, g + 10 * intensity));
            data[i + 2] = Math.min(255, Math.max(0, b + 5 * intensity));
            break;
          case "cinematic":
            data[i] = Math.min(255, Math.max(0, r - 20 * intensity));
            data[i + 1] = Math.min(255, Math.max(0, g - 10 * intensity));
            data[i + 2] = Math.min(255, Math.max(0, b + 30 * intensity));
            break;
          case "warm-tone":
            data[i] = Math.min(255, Math.max(0, r + 30 * intensity));
            data[i + 2] = Math.min(255, Math.max(0, b - 20 * intensity));
            break;
          case "cool-tone":
            data[i] = Math.min(255, Math.max(0, r - 20 * intensity));
            data[i + 2] = Math.min(255, Math.max(0, b + 30 * intensity));
            break;
          case "black-white": {
            const avg = (rOrig + gOrig + bOrig) / 3;
            data[i] = Math.min(
              255,
              Math.max(0, r * (1 - intensity) + avg * intensity)
            );
            data[i + 1] = Math.min(
              255,
              Math.max(0, g * (1 - intensity) + avg * intensity)
            );
            data[i + 2] = Math.min(
              255,
              Math.max(0, b * (1 - intensity) + avg * intensity)
            );
            break;
          }
          case "matte": {
            data[i] = Math.min(
              255,
              Math.max(0, r * (1 - (1 - 0.9) * intensity))
            );
            data[i + 1] = Math.min(
              255,
              Math.max(0, g * (1 - (1 - 0.85) * intensity))
            );
            data[i + 2] = Math.min(
              255,
              Math.max(0, b * (1 - (1 - 0.8) * intensity))
            );
            break;
          }
          case "sepia": {
            const rSepia = rOrig * 0.393 + gOrig * 0.769 + bOrig * 0.189;
            const gSepia = rOrig * 0.349 + gOrig * 0.686 + bOrig * 0.168;
            const bSepia = rOrig * 0.272 + gOrig * 0.534 + bOrig * 0.131;
            data[i] = Math.min(
              255,
              Math.max(0, r * (1 - intensity) + rSepia * intensity)
            );
            data[i + 1] = Math.min(
              255,
              Math.max(0, g * (1 - intensity) + gSepia * intensity)
            );
            data[i + 2] = Math.min(
              255,
              Math.max(0, b * (1 - intensity) + bSepia * intensity)
            );
            break;
          }
          case "high-contrast": {
            const contrastFactor = 1 + (1.5 - 1) * intensity;
            data[i] = Math.min(
              255,
              Math.max(0, (r - 128) * contrastFactor + 128)
            );
            data[i + 1] = Math.min(
              255,
              Math.max(0, (g - 128) * contrastFactor + 128)
            );
            data[i + 2] = Math.min(
              255,
              Math.max(0, (b - 128) * contrastFactor + 128)
            );
            break;
          }
          case "vibrant-color": {
            const vibranceFactor = 1 + (1.2 - 1) * intensity;
            data[i] = Math.min(255, Math.max(0, r * vibranceFactor));
            data[i + 1] = Math.min(255, Math.max(0, g * vibranceFactor));
            data[i + 2] = Math.min(255, Math.max(0, b * vibranceFactor));
            break;
          }
          case "grainy-film": {
            const noiseAmount = 50 * intensity;
            const noise = (Math.random() - 0.5) * noiseAmount;
            data[i] = Math.min(255, Math.max(0, r + noise));
            data[i + 1] = Math.min(255, Math.max(0, g + noise));
            data[i + 2] = Math.min(255, Math.max(0, b + noise));
            break;
          }
          case "invert-colors": {
            const rInv = 255 - rOrig;
            const gInv = 255 - gOrig;
            const bInv = 255 - bOrig;
            data[i] = Math.min(
              255,
              Math.max(0, r * (1 - intensity) + rInv * intensity)
            );
            data[i + 1] = Math.min(
              255,
              Math.max(0, g * (1 - intensity) + gInv * intensity)
            );
            data[i + 2] = Math.min(
              255,
              Math.max(0, b * (1 - intensity) + bInv * intensity)
            );
            break;
          }
          case "solarize": {
            const threshold = 128;
            const rSol = rOrig > threshold ? 255 - rOrig : rOrig;
            const gSol = gOrig > threshold ? 255 - gOrig : gOrig;
            const bSol = bOrig > threshold ? 255 - bOrig : bOrig;
            data[i] = Math.min(
              255,
              Math.max(0, r * (1 - intensity) + rSol * intensity)
            );
            data[i + 1] = Math.min(
              255,
              Math.max(0, g * (1 - intensity) + gSol * intensity)
            );
            data[i + 2] = Math.min(
              255,
              Math.max(0, b * (1 - intensity) + bSol * intensity)
            );
            break;
          }
          case "gamma-correct": {
            let gamma = 1.0;
            if (intensity < 0.5) {
              gamma = 1.0 - (0.5 - intensity) * 1.2;
            } else {
              gamma = 1.0 + (intensity - 0.5) * 3.0;
            }
            gamma = Math.max(0.1, gamma);

            data[i] = Math.min(
              255,
              Math.max(0, 255 * Math.pow(r / 255, 1 / gamma))
            );
            data[i + 1] = Math.min(
              255,
              Math.max(0, 255 * Math.pow(g / 255, 1 / gamma))
            );
            data[i + 2] = Math.min(
              255,
              Math.max(0, 255 * Math.pow(b / 255, 1 / gamma))
            );
            break;
          }
          case "luma-grayscale": {
            const gray = 0.299 * rOrig + 0.587 * gOrig + 0.114 * bOrig;
            data[i] = Math.min(
              255,
              Math.max(0, r * (1 - intensity) + gray * intensity)
            );
            data[i + 1] = Math.min(
              255,
              Math.max(0, g * (1 - intensity) + gray * intensity)
            );
            data[i + 2] = Math.min(
              255,
              Math.max(0, b * (1 - intensity) + gray * intensity)
            );
            break;
          }
          case "brightness": {
            const value = (intensity - 0.5) * 150;
            data[i] = Math.min(255, Math.max(0, r + value));
            data[i + 1] = Math.min(255, Math.max(0, g + value));
            data[i + 2] = Math.min(255, Math.max(0, b + value));
            break;
          }
          default:
            break;
        }
      }
    }
    ctx.putImageData(workingImageData, 0, 0);
  };

  const handleIntensityChange = (filterValue, newIntensity) => {
    setFilterIntensities((prevIntensities) => ({
      ...prevIntensities,
      [filterValue]: Number.parseInt(newIntensity, 10),
    }));
  };

  const handleApplyFilters = useCallback(() => {
    if (canvasRef.current) {
      const dataUrl = canvasRef.current.toDataURL("image/jpeg", 0.92);
      if (onFiltersApplied) {
        onFiltersApplied(dataUrl);
      }
    }
  }, [onFiltersApplied]);

  const [saveStatus, setSaveStatus] = useState("");
  const handleSavePhoto = async () => {
    if (canvasRef.current) {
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

  return (
    <div className="filter-panel">
      <div className="filter-preview-container">
        <div
          className="filter-preview"
          onMouseDown={handlePressStart}
          onMouseUp={handlePressEnd}
          onMouseLeave={handlePressEnd}
          onTouchStart={handlePressStart}
          onTouchEnd={handlePressEnd}
          onTouchCancel={handlePressEnd}
        >
          <canvas ref={canvasRef} className="preview-canvas" />
        </div>

        {}
        <div className="filter-action-buttons">
          <button
            onClick={handleApplyFilters}
            className="filter-btn apply-filters-btn"
          >
            Aplică Filtrele
          </button>
          <button
            onClick={handleSavePhoto}
            className="filter-btn save-photo-btn"
          >
            Salvează Fotografia
          </button>
        </div>
      </div>

      <div className="filter-controls">
        {AVAILABLE_FILTERS.map((f) => (
          <div key={f.value} className="filter-control-item">
            <label htmlFor={`slider-${f.value}`}>{f.label}</label>
            <input
              type="range"
              id={`slider-${f.value}`}
              min="0"
              max="100"
              value={filterIntensities[f.value]}
              onChange={(e) => handleIntensityChange(f.value, e.target.value)}
            />
            <span>{filterIntensities[f.value]}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
