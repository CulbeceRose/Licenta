import React, { useState, useRef } from "react";
import "./EditPhoto.css";
import axios from "axios";

const effectsList = [
  { id: "blur_background", label: "Blur Fundal" },
  { id: "cartoon", label: "Cartoon Clasic" },
  { id: "sketch", label: "Sketch (Creion)" },
  { id: "drowing", label: "Contur Drowing" },
  { id: "ascii", label: "ASCII Art" },
  { id: "oil_painting", label: "Pictură în Ulei" },
  { id: "smooth_skin", label: "Netezire Față" },
  { id: "apply_brightness_high", label: "Luminozitate Ridicată" },
  { id: "apply_brightness_medium", label: "Luminozitate Medie" },
  { id: "apply_brightness_low", label: "Luminozitate Scăzută" },
  { id: "apply_brightness_very_low", label: "Lumin. Foarte Scăzută" },
  { id: "reinhard_color_transfer", label: "Transfer culoare" },
  { id: "neural_enhance", label: "Mareste rezolutia" },
];

function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const reader = new window.FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

const EditPhoto = () => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [originalURL, setOriginalURL] = useState(null);
  const [preview, setPreview] = useState(null);
  const [selectedEffects, setSelectedEffects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const [targetImage, setTargetImage] = useState(null);
  const [targetImageName, setTargetImageName] = useState("");
  const targetInputRef = useRef(null);
  const downloadRef = useRef(null);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setOriginalURL(url);
      setSelectedImage(file);
      setPreview(url);
    }
  };

  const handleTargetImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setTargetImage(file);
      setTargetImageName(file.name);
    }
  };

  const toggleEffect = (effectId) => {
    setSelectedEffects((prev) =>
      prev.includes(effectId)
        ? prev.filter((id) => id !== effectId)
        : [...prev, effectId]
    );
  };

  const handleSubmit = async () => {
    if (!selectedImage || selectedEffects.length === 0) {
      alert("Selectează o imagine și cel puțin un efect!");
      return;
    }

    if (selectedEffects.includes("reinhard_color_transfer") && !targetImage) {
      alert("Selectează și imaginea target pentru transferul de culoare!");
      return;
    }

    const formData = new FormData();
    formData.append("image", selectedImage);
    formData.append("effect", JSON.stringify(selectedEffects));
    if (selectedEffects.includes("reinhard_color_transfer")) {
      formData.append("target_image", targetImage);
    }

    try {
      setLoading(true);
      const res = await axios.post(
        "http://localhost:5000/apply-effect",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
          responseType: "blob",
        }
      );

      const url = URL.createObjectURL(res.data);
      setPreview(url);
      if (downloadRef.current) {
        downloadRef.current.href = url;
        downloadRef.current.download = "editata.jpg";
      }
    } catch (error) {
      console.error(error);
      alert("Eroare la procesare!");
    } finally {
      setLoading(false);
    }
  };

  const handleSavePhoto = async () => {
    if (!preview) {
      alert("Nu există imagine de salvat!");
      return;
    }
    setSaveStatus("Se salvează...");

    try {
      const response = await fetch(preview);
      const blob = await response.blob();
      const dataUrl = await blobToDataURL(blob);

      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = "imagine-ajustata.png";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      const saveResponse = await fetch("save-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ imageData: dataUrl }),
      });

      if (!saveResponse.ok) {
        throw new Error(`Eroare HTTP! Status: ${saveResponse.status}`);
      }

      const responseData = await saveResponse.json();
      if (responseData.imagePath || responseData.id) {
        setSaveStatus("Imaginea a fost salvată cu succes în baza de date!");
      } else {
        setSaveStatus("Eroare: Răspuns invalid de la server");
      }
    } catch (err) {
      setSaveStatus("Eroare la salvare: " + err.message);
      console.error("Eroare salvare:", err);
    }
  };

  return (
    <div className="editme-wrapper">
      <div className="editme-upload">
        <div className="particles">
          <div className="particle"></div>
          <div className="particle"></div>
          <div className="particle"></div>
          <div className="particle"></div>
          <div className="particle"></div>
          <div className="particle"></div>
          <div className="particle"></div>
          <div className="particle"></div>
        </div>
        <div className="ring"></div>
        <div className="ring"></div>
        <div className="upload-text">Încarcă imagine</div>
        <input type="file" accept="image/*" onChange={handleImageChange} />
      </div>

      {}
      {selectedEffects.includes("reinhard_color_transfer") && (
        <div
          className="reference-upload-btn"
          style={{
            marginTop: 16,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
          }}
        >
          <button
            type="button"
            onClick={() => targetInputRef.current.click()}
            style={{
              background: "#1976d2",
              color: "#fff",
              border: "none",
              padding: "8px 16px",
              borderRadius: "4px",
              cursor: "pointer",
              minWidth: 220,
            }}
          >
            Încarcă imagine de referință pentru transfer culoare
          </button>
          <input
            type="file"
            accept="image/*"
            ref={targetInputRef}
            onChange={handleTargetImageChange}
            style={{ display: "none" }}
          />
          {targetImageName && (
            <div
              style={{
                fontSize: 13,
                color: "var(--blue)",
                marginTop: 4,
                textAlign: "center",
                wordBreak: "break-all",
              }}
            >
              Selectat: {targetImageName}
            </div>
          )}
        </div>
      )}

      {preview && (
        <div className="editme-preview">
          <img
            src={preview}
            alt="Preview"
            onMouseDown={(e) => {
              e.currentTarget.src = originalURL;
            }}
            onMouseUp={(e) => {
              e.currentTarget.src = preview;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.src = preview;
            }}
          />
        </div>
      )}

      <div className="editme-options" style={{ flexDirection: "column" }}>
        <div className="editme-checkboxes">
          {effectsList.map((effect) => (
            <label key={effect.id} className="editme-checkbox">
              <input
                type="checkbox"
                value={effect.id}
                checked={selectedEffects.includes(effect.id)}
                onChange={() => toggleEffect(effect.id)}
              />
              {effect.label}
            </label>
          ))}
        </div>

        <div style={{ marginTop: 20, display: "flex", gap: 10 }}>
          <button onClick={handleSubmit} disabled={loading}>
            {loading ? "Se procesează..." : "Aplică efectele"}
          </button>
          {preview && (
            <button
              style={{ backgroundColor: "#2e7d32" }}
              onClick={handleSavePhoto}
            >
              Salvează imaginea în baza de date
            </button>
          )}
        </div>
        {saveStatus && (
          <div style={{ marginTop: 10, color: "#1976d2" }}>{saveStatus}</div>
        )}
      </div>
    </div>
  );
};

export default EditPhoto;
