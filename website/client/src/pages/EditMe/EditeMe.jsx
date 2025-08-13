import React, { useState, useCallback } from "react";
import CropImage from "./CropImage";
import FilterPanel from "./FilterPanel";
import AjustPanel from "./AjustPanel";
import "./EditMe.css";

export default function EditeMe() {
  const [originalImageSrc, setOriginalImageSrc] = useState(null);
  const [currentImageSrc, setCurrentImageSrc] = useState(null);
  const [activeTab, setActiveTab] = useState("crop");

  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [hueDeg, setHueDeg] = useState(0);
  const [saturation, setSaturation] = useState(0);
  const [vibrance, setVibrance] = useState(0);
  const [sepia, setSepia] = useState(0);
  const [noise, setNoise] = useState(0);
  const [inkStrength, setInkStrength] = useState(0);
  const [blurRadius, setBlurRadius] = useState(0);
  const [sharpenRadius, setSharpenRadius] = useState(0);
  const [sharpenStrength, setSharpenStrength] = useState(0);
  const [vignetteSize, setVignetteSize] = useState(0.5);
  const [vignetteAmount, setVignetteAmount] = useState(0);
  const [invertColors, setInvertColors] = useState(false);
  const [zoomBlur, setZoomBlur] = useState(0);
  const [hexPixelate, setHexPixelate] = useState(0);
  const [dotScreen, setDotScreen] = useState(0);
  const [edgeWork, setEdgeWork] = useState(0);
  const [swirlAngle, setSwirlAngle] = useState(0);
  const [shadows, setShadows] = useState(0);
  const [highlights, setHighlights] = useState(0);
  const [clarity, setClarity] = useState(0);
  const [whites, setWhites] = useState(0);
  const [blacks, setBlacks] = useState(0);
  const [warmth, setWarmth] = useState(0);

  const resetAdjustmentStates = useCallback(() => {
    setBrightness(0);
    setContrast(0);
    setHueDeg(0);
    setSaturation(0);
    setVibrance(0);
    setSepia(0);
    setNoise(0);
    setInkStrength(0);
    setBlurRadius(0);
    setSharpenRadius(0);
    setSharpenStrength(0);
    setVignetteSize(0.5);
    setVignetteAmount(0);
    setInvertColors(false);
    setZoomBlur(0);
    setHexPixelate(0);
    setDotScreen(0);
    setEdgeWork(0);
    setSwirlAngle(0);
    setShadows(0);
    setHighlights(0);
    setClarity(0);
    setWhites(0);
    setBlacks(0);
    setWarmth(0);
  }, []);

  const handleImageUpload = useCallback(
    (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        const newImage = reader.result;
        setOriginalImageSrc(newImage);
        setCurrentImageSrc(newImage);
        resetAdjustmentStates();
        setActiveTab("crop");
      };
      reader.readAsDataURL(file);
    },
    [resetAdjustmentStates]
  );

  const handleCropApplied = useCallback(
    (croppedDataUrl) => {
      setOriginalImageSrc(croppedDataUrl);
      setCurrentImageSrc(croppedDataUrl);
      resetAdjustmentStates();
    },
    [resetAdjustmentStates]
  );
  const handleFilterApplied = useCallback((filteredDataUrl) => {
    setOriginalImageSrc(filteredDataUrl);
    setCurrentImageSrc(filteredDataUrl);
  }, []);

  const handleAdjustApplied = useCallback((adjustedDataUrl) => {
    setOriginalImageSrc(adjustedDataUrl);
    setCurrentImageSrc(adjustedDataUrl);
  }, []);

  const renderPanel = () => {
    switch (activeTab) {
      case "crop":
        return originalImageSrc ? (
          <CropImage
            imageSrc={originalImageSrc}
            onImageCropped={handleCropApplied}
          />
        ) : (
          <p className="editor-placeholder">
            Vă rugăm încărcați o imagine pentru a începe.
          </p>
        );
      case "filter":
        return currentImageSrc ? (
          <FilterPanel
            imageSrc={currentImageSrc}
            onFiltersApplied={handleFilterApplied}
          />
        ) : (
          <p className="editor-placeholder">
            Vă rugăm încărcați și (opțional) decupați o imagine.
          </p>
        );
      case "adjust":
        return currentImageSrc ? (
          <AjustPanel
            imageSrc={currentImageSrc}
            brightness={brightness}
            onChangeBrightness={setBrightness}
            contrast={contrast}
            onChangeContrast={setContrast}
            hueDeg={hueDeg}
            onChangeHue={setHueDeg}
            saturation={saturation}
            onChangeSaturation={setSaturation}
            vibrance={vibrance}
            onChangeVibrance={setVibrance}
            sepia={sepia}
            onChangeSepia={setSepia}
            noise={noise}
            onChangeNoise={setNoise}
            inkStrength={inkStrength}
            onChangeInkStrength={setInkStrength}
            blurRadius={blurRadius}
            onChangeBlurRadius={setBlurRadius}
            sharpenRadius={sharpenRadius}
            onChangeSharpenRadius={setSharpenRadius}
            sharpenStrength={sharpenStrength}
            onChangeSharpenStrength={setSharpenStrength}
            vignetteSize={vignetteSize}
            onChangeVignetteSize={setVignetteSize}
            vignetteAmount={vignetteAmount}
            onChangeVignetteAmount={setVignetteAmount}
            invertColors={invertColors}
            onChangeInvertColors={setInvertColors}
            zoomBlur={zoomBlur}
            onChangeZoomBlur={setZoomBlur}
            hexPixelate={hexPixelate}
            onChangeHexPixelate={setHexPixelate}
            dotScreen={dotScreen}
            onChangeDotScreen={setDotScreen}
            edgeWork={edgeWork}
            onChangeEdgeWork={setEdgeWork}
            swirlAngle={swirlAngle}
            onChangeSwirlAngle={setSwirlAngle}
            shadows={shadows}
            onChangeShadows={setShadows}
            highlights={highlights}
            onChangeHighlights={setHighlights}
            clarity={clarity}
            onChangeClarity={setClarity}
            whites={whites}
            onChangeWhites={setWhites}
            blacks={blacks}
            onChangeBlacks={setBlacks}
            warmth={warmth}
            onChangeWarmth={setWarmth}
            onAdjustmentsApplied={handleAdjustApplied}
          />
        ) : (
          <p className="editor-placeholder">
            Vă rugăm încărcați și (opțional) decupați o imagine.
          </p>
        );
      default:
        return null;
    }
  };

  return (
    <div className="editor-container">
      <div className="editor-header">
        <input
          type="file"
          id="imageUpload"
          accept="image/*"
          onChange={handleImageUpload}
        />
        <label htmlFor="imageUpload" className="upload-button">
          <div className="particles">
            <div className="particle"></div>
            <div className="particle"></div>
            <div className="particle"></div>
            <div className="particle"></div>
            <div className="particle"></div>
            <div className="particle"></div>
            <div className="particle"></div>
            <div className="particle"></div>
            <div className="particle"></div>
            <div className="particle"></div>
            <div className="particle"></div>
            <div className="particle"></div>
          </div>
          <div className="shutter">
            <div className="shutter-blade"></div>
            <div className="shutter-blade"></div>
            <div className="shutter-blade"></div>
            <div className="shutter-blade"></div>
          </div>
          <div className="ring"></div>
          <div className="ring"></div>
          <div className="icon">+</div>
          <div className="text">Adaugă poză</div>
        </label>
      </div>

      {originalImageSrc && (
        <>
          <div className="tab-bar">
            <button
              className={activeTab === "crop" ? "active" : ""}
              onClick={() => setActiveTab("crop")}
            >
              <span>D</span>
              <span>E</span>
              <span>C</span>
              <span>U</span>
              <span>P</span>
              <span>A</span>
              <span>R</span>
              <span>E</span>
            </button>
            <button
              className={activeTab === "filter" ? "active" : ""}
              disabled={!currentImageSrc}
              onClick={() => setActiveTab("filter")}
            >
              <span>F</span>
              <span>I</span>
              <span>L</span>
              <span>T</span>
              <span>R</span>
              <span>E</span>
            </button>
            <button
              className={activeTab === "adjust" ? "active" : ""}
              disabled={!currentImageSrc}
              onClick={() => setActiveTab("adjust")}
            >
              <span>A</span>
              <span>J</span>
              <span>U</span>
              <span>S</span>
              <span>T</span>
              <span>Ă</span>
              <span>R</span>
              <span>I</span>
            </button>
          </div>
          <div className="panel-display-area">{renderPanel()}</div>
        </>
      )}

      {!originalImageSrc && (
        <p className="editor-placeholder editor-placeholder-main">
          Pentru a începe, vă rugăm încărcați o imagine.
        </p>
      )}
    </div>
  );
}
