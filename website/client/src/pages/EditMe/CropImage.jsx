"use client";

import { useState, useCallback, useEffect } from "react";
import Cropper from "react-easy-crop";
import Slider from "rc-slider";
import "rc-slider/assets/index.css";
import "./CropImage.css";

function createImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.setAttribute("crossorigin", "anonymous");
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

async function getCroppedImg(imageSrc, pixelCrop, rotation = 0) {
  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  const rad = (rotation * Math.PI) / 180;
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(rad);
  ctx.translate(-canvas.width / 2, -canvas.height / 2);

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );

  return canvas.toDataURL("image/jpeg");
}

async function getRotatedImage(imageSrc, rotation = 0) {
  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  const rad = (rotation * Math.PI) / 180;
  const sin = Math.abs(Math.sin(rad));
  const cos = Math.abs(Math.cos(rad));
  canvas.width = image.width * cos + image.height * sin;
  canvas.height = image.width * sin + image.height * cos;

  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(rad);
  ctx.drawImage(image, -image.width / 2, -image.height / 2);

  return canvas.toDataURL("image/jpeg");
}

export default function CropImage({ imageSrc, onImageCropped, onSaveImage }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [croppedImage, setCroppedImage] = useState(null);
  const [preset, setPreset] = useState("free");
  const [customW, setCustomW] = useState(1);
  const [customH, setCustomH] = useState(1);
  const [orientation, setOrientation] = useState("landscape");
  const [isCircleCrop, setIsCircleCrop] = useState(false);

  useEffect(() => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
    setCroppedAreaPixels(null);
    setCroppedImage(null);
    setPreset("free");
    setCustomW(1);
    setCustomH(1);
    setOrientation("landscape");
    setIsCircleCrop(false);
  }, [imageSrc]);

  const onCropCompleteLocal = useCallback((_, pixels) => {
    setCroppedAreaPixels(pixels);
  }, []);

  const applyRotation = useCallback(async () => {
    if (rotation === 0) return;
    const rotatedDataUrl = await getRotatedImage(imageSrc, rotation);
    setCroppedImage(rotatedDataUrl);
    if (onImageCropped) onImageCropped(rotatedDataUrl);
  }, [imageSrc, rotation, onImageCropped]);

  const applyCrop = useCallback(async () => {
    if (!croppedAreaPixels) return;
    const dataUrl = await getCroppedImg(imageSrc, croppedAreaPixels, rotation);
    setCroppedImage(dataUrl);
    if (onImageCropped) onImageCropped(dataUrl);
  }, [imageSrc, croppedAreaPixels, rotation, onImageCropped]);

  const handleSaveImage = useCallback(() => {
    if (croppedImage) {
      if (onSaveImage) {
        onSaveImage(croppedImage);
      } else {
        const link = document.createElement("a");
        link.href = croppedImage;
        link.download = `cropped-image-${
          isCircleCrop ? "circle" : "rectangle"
        }.jpg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } else if (croppedAreaPixels) {
      applyCrop().then((dataUrl) => {
        if (onSaveImage) {
          onSaveImage(dataUrl);
        }
      });
    } else {
      if (onSaveImage) {
        onSaveImage(imageSrc);
      } else {
        const link = document.createElement("a");
        link.href = imageSrc;
        link.download = "original-image.jpg";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    }
  }, [
    croppedImage,
    croppedAreaPixels,
    imageSrc,
    isCircleCrop,
    onSaveImage,
    applyCrop,
  ]);

  const rotateLeft = () => setRotation((r) => r - 90);
  const rotateRight = () => setRotation((r) => r + 90);

  const handleOrientationChange = (e) => {
    const newOrientation = e.target.value;
    setOrientation(newOrientation);

    if (preset === "custom") {
      setCustomW(customH);
      setCustomH(customW);
    }
  };

  const handlePresetChange = (e) => {
    const newPreset = e.target.value;
    setPreset(newPreset);
    if (newPreset !== "1") {
      setIsCircleCrop(false);
    }
  };

  const computedAspect = () => {
    if (preset === "free") return undefined;
    if (preset === "custom") {
      return orientation === "landscape"
        ? customW / customH
        : customH / customW;
    }

    const ratio = Number.parseFloat(preset);
    return orientation === "landscape" ? ratio : 1 / ratio;
  };

  const aspectOptions = [
    { value: "free", label: "Free (drag & resize liber)" },
    { value: "1", label: "1:1 (Pătrat/Cerc)" },
    {
      value: "4/3",
      label: orientation === "landscape" ? "4:3 (Landscape)" : "3:4 (Portrait)",
    },
    {
      value: "3/4",
      label: orientation === "landscape" ? "3:4 (Portrait)" : "4:3 (Landscape)",
    },
    {
      value: "16/9",
      label:
        orientation === "landscape" ? "16:9 (Widescreen)" : "9:16 (Vertical)",
    },
    {
      value: "9/16",
      label:
        orientation === "landscape" ? "9:16 (Vertical)" : "16:9 (Widescreen)",
    },
    {
      value: "3/2",
      label: orientation === "landscape" ? "3:2 (Classic)" : "2:3 (Portrait)",
    },
    {
      value: "2/3",
      label: orientation === "landscape" ? "2:3 (Portrait)" : "3:2 (Classic)",
    },
    { value: "custom", label: "Custom" },
  ];

  return (
    <div className="crop-app">
      <div className="controls-top">
        <div className="controls-left">
          <div className="orientation-control">
            <label>Orientare:</label>
            <select value={orientation} onChange={handleOrientationChange}>
              <option value="landscape">Landscape (orizontal)</option>
              <option value="portrait">Portrait (vertical)</option>
            </select>
          </div>

          <div className="aspect-control">
            <label>Raport de aspect:</label>
            <select value={preset} onChange={handlePresetChange}>
              {aspectOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {preset === "1" && (
            <div className="circle-toggle">
              <label>
                <input
                  type="checkbox"
                  checked={isCircleCrop}
                  onChange={() => setIsCircleCrop(!isCircleCrop)}
                />
                Crop rotund
              </label>
            </div>
          )}

          {preset === "custom" && (
            <div className="custom-controls">
              <div className="size-input">
                <label>Lățime:</label>
                <input
                  type="number"
                  min="1"
                  step="0.1"
                  value={customW}
                  onChange={(e) =>
                    setCustomW(Number.parseFloat(e.target.value) || 1)
                  }
                />
              </div>
              <div className="size-input">
                <label>Înălțime:</label>
                <input
                  type="number"
                  min="1"
                  step="0.1"
                  value={customH}
                  onChange={(e) =>
                    setCustomH(Number.parseFloat(e.target.value) || 1)
                  }
                />
              </div>
            </div>
          )}
        </div>

        {}
        <button onClick={handleSaveImage} className="save-button">
          Salvează Imaginea
        </button>
      </div>

      <div className="crop-container">
        <Cropper
          image={imageSrc}
          crop={crop}
          zoom={zoom}
          rotation={rotation}
          aspect={computedAspect()}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onRotationChange={setRotation}
          onCropComplete={onCropCompleteLocal}
          showGrid={true}
          cropShape={isCircleCrop ? "round" : "rect"}
        />
      </div>

      <div className="controls-bottom">
        <div className="slider-group">
          <label>Zoom</label>
          <Slider
            min={1}
            max={3}
            step={0.1}
            value={zoom}
            onChange={setZoom}
            trackStyle={{ height: 8 }}
            handleStyle={{
              width: 16,
              height: 16,
              marginTop: -4,
            }}
          />
        </div>

        <div className="slider-group">
          <label>Rotate</label>
          <div className="rotate-buttons">
            <button className="rotate-btn" onClick={rotateLeft}>
              ↺ 90°
            </button>
            <button className="rotate-btn" onClick={rotateRight}>
              ↻ 90°
            </button>
          </div>
          <button className="btn" onClick={applyRotation}>
            Aplică Rotirea
          </button>
        </div>

        <button className="btn" onClick={applyCrop}>
          Aplică Crop
        </button>
      </div>

      {croppedImage && (
        <div className="result">
          <h3>Rezultat:</h3>
          <img
            src={croppedImage || "/placeholder.svg"}
            alt="Cropped"
            style={{
              borderRadius: isCircleCrop ? "50%" : "0",
            }}
          />
          <a
            href={croppedImage}
            download={`edited-image-${
              isCircleCrop ? "circle" : "rectangle"
            }.jpg`}
            className="btn"
          >
            Descarcă
          </a>
        </div>
      )}
    </div>
  );
}
