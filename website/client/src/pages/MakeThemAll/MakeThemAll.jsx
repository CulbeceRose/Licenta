import { useState, useRef, useEffect } from "react";
import axios from "axios";
import "./MakeThemAll.css";

const EFFECT_OPTIONS = [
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
const MakeThemAll = () => {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [groupedFaces, setGroupedFaces] = useState({});
  const [folderNames, setFolderNames] = useState({});
  const [editingFolder, setEditingFolder] = useState(null);
  const [newAlbumName, setNewAlbumName] = useState("");
  const [albumToCreate, setAlbumToCreate] = useState(null);
  const [loading, setLoading] = useState(false);

  const [selectedEffects, setSelectedEffects] = useState([]);
  const [processedFaces, setProcessedFaces] = useState({});
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const [photoEffects, setPhotoEffects] = useState({});
  const [photoDropdowns, setPhotoDropdowns] = useState({});
  const [photoProcessing, setPhotoProcessing] = useState({});

  const [showAlbumsPopup, setShowAlbumsPopup] = useState(false);
  const [savedAlbums, setSavedAlbums] = useState([]);
  const [openFolders, setOpenFolders] = useState({});
  const [folderPhotos, setFolderPhotos] = useState({});
  const [selectedToShare, setSelectedToShare] = useState([]);
  const [shareCode, setShareCode] = useState("");
  const [sharedAlbums, setSharedAlbums] = useState([]);
  const [codeToImport, setCodeToImport] = useState("");
  const [selectedToImport, setSelectedToImport] = useState([]);
  const [selectedForImport, setSelectedForImport] = useState([]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        !event.target.closest(".photo-effects-dropdown") &&
        !event.target.closest(".photo-effects-button")
      ) {
        setPhotoDropdowns({});
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (selectedEffects.length > 0) {
      const newPhotoEffects = {};
      Object.keys(groupedFaces).forEach((groupName) => {
        groupedFaces[groupName].forEach((_, faceIdx) => {
          const key = `${groupName}_${faceIdx}`;
          newPhotoEffects[key] = [...selectedEffects];
        });
      });
      setPhotoEffects(newPhotoEffects);
    }
  }, [selectedEffects, groupedFaces]);

  const handleFileChange = (e) => {
    setSelectedFiles(e.target.files);
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      alert("Te rog să selectezi cel puțin o imagine.");
      return;
    }

    const formData = new FormData();
    for (let i = 0; i < selectedFiles.length; i++) {
      formData.append("images", selectedFiles[i]);
    }

    try {
      setLoading(true);
      const response = await axios.post(
        "http://localhost:5000/upload-faces",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );

      if (response.data && response.data.data) {
        setGroupedFaces(response.data.data);
        const initialNames = {};
        Object.keys(response.data.data).forEach((groupName) => {
          initialNames[groupName] = groupName;
        });
        setFolderNames(initialNames);
        setProcessedFaces({});
        setPhotoEffects({});
      }
    } catch (error) {
      console.error("Eroare la upload:", error);
      alert("A apărut o eroare la încărcarea imaginilor.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (base64, filename) => {
    const link = document.createElement("a");
    link.href = `data:image/jpeg;base64,${base64}`;
    link.download = filename;
    link.click();

    try {
      const response = await fetch("save-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ imageData: `data:image/jpeg;base64,${base64}` }),
      });

      if (!response.ok) {
        throw new Error(`Eroare HTTP! Status: ${response.status}`);
      }

      const responseData = await response.json();
      return responseData;
    } catch (err) {
      console.error("Eroare la salvarea în baza de date:", err);
      throw err;
    }
  };

  const handleDownloadAll = (faces, groupName) => {
    faces.forEach((face, i) => {
      const img = face.full || face.crop;
      const link = document.createElement("a");
      link.href = `data:image/jpeg;base64,${img}`;
      link.download = `${folderNames[groupName].replace(
        /\s/g,
        "_"
      )}_face_${i}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    });
  };

  const handleFolderNameChange = (groupName, newName) => {
    setFolderNames((prev) => ({ ...prev, [groupName]: newName }));
  };

  const createNewAlbum = (name) => {
    if (!groupedFaces[name]) {
      setGroupedFaces((prev) => ({ ...prev, [name]: [] }));
      setFolderNames((prev) => ({ ...prev, [name]: name }));
    }
  };

  const moveFace = (face, fromGroup, toGroup) => {
    setGroupedFaces((prev) => {
      const updated = { ...prev };
      updated[fromGroup] = updated[fromGroup].filter((img) => img !== face);
      if (!updated[toGroup]) updated[toGroup] = [];
      updated[toGroup].push({ full: face.full });
      return updated;
    });
  };

  const toggleEffect = (effectId) => {
    setSelectedEffects((prev) =>
      prev.includes(effectId)
        ? prev.filter((id) => id !== effectId)
        : [...prev, effectId]
    );
  };

  const removeEffect = (effectId) => {
    setSelectedEffects((prev) => prev.filter((id) => id !== effectId));
  };

  const toggleDropdown = () => {
    setIsDropdownOpen(!isDropdownOpen);
  };

  const togglePhotoDropdown = (groupName, faceIdx) => {
    const key = `${groupName}_${faceIdx}`;
    setPhotoDropdowns((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const closePhotoDropdown = (groupName, faceIdx) => {
    const key = `${groupName}_${faceIdx}`;
    setPhotoDropdowns((prev) => ({
      ...prev,
      [key]: false,
    }));
  };

  const togglePhotoEffect = async (groupName, faceIdx, effectId) => {
    const key = `${groupName}_${faceIdx}`;

    const currentEffects = photoEffects[key] || [];
    const newEffects = currentEffects.includes(effectId)
      ? currentEffects.filter((id) => id !== effectId)
      : [...currentEffects, effectId];

    setPhotoEffects((prev) => ({
      ...prev,
      [key]: newEffects,
    }));

    await applyPhotoEffectsImmediate(groupName, faceIdx, newEffects);
  };

  const applyPhotoEffectsImmediate = async (groupName, faceIdx, effects) => {
    if (effects.length === 0) {
      setProcessedFaces((prev) => {
        if (!prev[groupName]) return prev;
        const updatedGroup = { ...prev[groupName] };
        delete updatedGroup[faceIdx];
        return { ...prev, [groupName]: updatedGroup };
      });
      return;
    }

    try {
      const face = groupedFaces[groupName][faceIdx];
      const base64Data = face.full || face.crop;
      const byteString = atob(base64Data);
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
      }
      const blob = new Blob([ab], { type: "image/jpeg" });

      const formData = new FormData();
      formData.append("image", blob, `face_${groupName}_${faceIdx}.jpg`);
      formData.append("effect", JSON.stringify(effects));

      const response = await axios.post(
        "http://localhost:5000/apply-effect",
        formData,
        {
          responseType: "blob",
        }
      );

      const processedBase64 = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result.split(",")[1]);
        reader.readAsDataURL(response.data);
      });

      setProcessedFaces((prev) => ({
        ...prev,
        [groupName]: {
          ...prev[groupName],
          [faceIdx]: processedBase64,
        },
      }));
    } catch (error) {
      console.error("Error applying effects to photo:", error);
    }
  };

  const applyPhotoEffects = async (groupName, faceIdx) => {
    const key = `${groupName}_${faceIdx}`;
    const selectedPhotoEffects = photoEffects[key] || [];

    if (selectedPhotoEffects.length === 0) {
      setProcessedFaces((prev) => {
        if (!prev[groupName]) return prev;
        const updatedGroup = { ...prev[groupName] };
        delete updatedGroup[faceIdx];
        return { ...prev, [groupName]: updatedGroup };
      });
      closePhotoDropdown(groupName, faceIdx);
      return;
    }

    setPhotoProcessing((prev) => ({ ...prev, [key]: true }));

    try {
      const face = groupedFaces[groupName][faceIdx];
      const base64Data = face.full || face.crop;
      const byteString = atob(base64Data);
      const ab = new ArrayBuffer(byteString.length);
      const ia = new Uint8Array(ab);
      for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
      }
      const blob = new Blob([ab], { type: "image/jpeg" });

      const formData = new FormData();
      formData.append("image", blob, `face_${groupName}_${faceIdx}.jpg`);
      formData.append("effect", JSON.stringify(selectedPhotoEffects));

      const response = await axios.post(
        "http://localhost:5000/apply-effect",
        formData,
        {
          responseType: "blob",
        }
      );

      const processedBase64 = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result.split(",")[1]);
        reader.readAsDataURL(response.data);
      });

      setProcessedFaces((prev) => ({
        ...prev,
        [groupName]: {
          ...prev[groupName],
          [faceIdx]: processedBase64,
        },
      }));

      closePhotoDropdown(groupName, faceIdx);
    } catch (error) {
      console.error("Error applying effects to photo:", error);
      alert("Error applying effects to photo.");
    } finally {
      setPhotoProcessing((prev) => ({ ...prev, [key]: false }));
    }
  };

  const getPhotoEffectsText = (groupName, faceIdx) => {
    const key = `${groupName}_${faceIdx}`;
    const effects = photoEffects[key] || [];
    return effects.length;
  };
  const handleDeleteAlbum = async (albumId) => {
    if (!window.confirm("Sigur vrei să ștergi acest album?")) return;
    try {
      const response = await fetch(`/delete-album/${albumId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await response.json();
      if (data.success) {
        setSavedAlbums((prev) => prev.filter((a) => a.id !== albumId));
        setFolderPhotos((prev) => {
          const newPhotos = { ...prev };
          delete newPhotos[albumId];
          return newPhotos;
        });
        alert("Album șters cu succes!");
      } else {
        alert(data.error || "Eroare la ștergerea albumului!");
      }
    } catch (err) {
      alert("Eroare la ștergerea albumului!");
    }
  };

  const handleApplyEffectsToAll = async () => {
    if (!selectedEffects.length) {
      setProcessedFaces({});
      return;
    }
    setLoading(true);
    const newProcessed = {};
    for (const [groupName, faces] of Object.entries(groupedFaces)) {
      newProcessed[groupName] = await Promise.all(
        faces.map(async (face, idx) => {
          const base64Data = face.full || face.crop;
          const byteString = atob(base64Data);
          const ab = new ArrayBuffer(byteString.length);
          const ia = new Uint8Array(ab);
          for (let i = 0; i < byteString.length; i++) {
            ia[i] = byteString.charCodeAt(i);
          }
          const blob = new Blob([ab], { type: "image/jpeg" });

          const formData = new FormData();
          formData.append("image", blob, `face_${groupName}_${idx}.jpg`);
          formData.append("effect", JSON.stringify(selectedEffects));

          const response = await axios.post(
            "http://localhost:5000/apply-effect",
            formData,
            {
              responseType: "blob",
            }
          );
          return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result.split(",")[1]);
            reader.readAsDataURL(response.data);
          });
        })
      );
    }
    setProcessedFaces(newProcessed);
    setLoading(false);
  };

  const getSelectedEffectsText = () => {
    if (selectedEffects.length === 0) return "Selectează efectele";
    if (selectedEffects.length === 1) {
      const effect = EFFECT_OPTIONS.find((e) => e.id === selectedEffects[0]);
      return effect ? effect.label : "1 effect selected";
    }
    return `${selectedEffects.length} effects selected`;
  };

  const saveFolder = async (groupName) => {
    const faces = groupedFaces[groupName] || [];
    const images = faces.map((face, idx) =>
      processedFaces[groupName] && processedFaces[groupName][idx]
        ? `data:image/jpeg;base64,${processedFaces[groupName][idx]}`
        : `data:image/jpeg;base64,${face.full || face.crop}`
    );
    const folderName = folderNames[groupName];

    try {
      const response = await fetch("/save-folder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ folderName, images }),
      });
      const data = await response.json();
      if (data.success) {
        alert("Folder salvat cu succes!");
      } else {
        alert("Eroare la salvare folder!");
      }
    } catch (err) {
      alert("Eroare la salvare folder!");
    }
  };

  const fetchSavedAlbums = async () => {
    try {
      const response = await fetch("/get-saved-albums", {
        method: "GET",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      if (!response.ok) {
        throw new Error("Nu s-au putut prelua albumele");
      }
      const data = await response.json();
      setSavedAlbums(data.albums || []);
    } catch (err) {
      setSavedAlbums([]);
      alert("Eroare la încărcarea albumelor salvate!");
    }
  };

  const toggleFolder = async (folderId) => {
    setOpenFolders((prev) => ({
      ...prev,
      [folderId]: !prev[folderId],
    }));

    if (!openFolders[folderId]) {
      try {
        const response = await fetch(`/get-folder-images/${folderId}`, {
          method: "GET",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
        });
        if (!response.ok) {
          throw new Error("Nu s-au putut prelua pozele din folder");
        }
        const data = await response.json();
        setFolderPhotos((prev) => ({
          ...prev,
          [folderId]: data.photos || [],
        }));
      } catch (err) {
        setFolderPhotos((prev) => ({
          ...prev,
          [folderId]: [],
        }));
        alert("Eroare la încărcarea pozelor din folder!");
      }
    }
  };

  const createShareCodeFolder = async (foldersID) => {
    if (foldersID.length === 0) {
      alert("Trebuie selectat cel putin un album.");
      return;
    }
    let code = "";
    try {
      const response = await fetch("/generate-share-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ folderIds: foldersID }),
      });
      if (response.ok) {
        const data = await response.json();
        code = data.shareCode || "";
      } else {
        throw new Error("Eroare la generarea codului!");
      }
    } catch (error) {
      alert("Codul nu a putut fi!");
    } finally {
      setShareCode(code);
    }
  };

  const getAlbumByCode = async (code) => {
    if (!code) {
      alert("Introdu un cod de partajare valid.");
      return;
    }
    try {
      const response = await fetch(`/get-albums-by-code/${code}`, {
        method: "GET",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      if (response.ok) {
        const data = await response.json();
        setSharedAlbums(data.albums || []);
        setSelectedToImport([]);
      } else {
        throw new Error("Nu s-au putut prelua albumele cu acest cod!");
      }
    } catch (err) {
      setSharedAlbums([]);
      alert("Eroare la incarcarea albumelor cu codul dat!");
    }
  };

  const importAlbumForEditing = async (idAlbum) => {
    const idsArray = Array.isArray(idAlbum) ? idAlbum : [idAlbum];
    let photos = Array.isArray;
    for (const folderId of idsArray) {
      try {
        const response = await fetch(`/get-folder-images/${folderId}`, {
          credentials: "include",
        });
        if (response.ok) {
          const data = await response.json();
          photos = data.photos || [];
        } else {
          throw new Error("Nu s-au putut prelua pozele din album");
        }

        const importedFaces = await Promise.all(
          photos.map(async (photo) => {
            let base64data;
            if (photo.image_path.startsWith("data:image")) {
              base64data = photo.image_path.split(",")[1];
            } else {
              const res = await fetch(photo.image_path);
              const blob = await res.blob();
              base64data = await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result.split(",")[1]);
                reader.readAsDataURL(blob);
              });
            }
            return { full: base64data };
          })
        );

        setGroupedFaces((prev) => ({
          ...prev,
          [`Album importat #${folderId}`]: importedFaces,
        }));

        setFolderNames((prev) => ({
          ...prev,
          [`Album importat #${folderId}`]: `Album importat #${folderId}`,
        }));

        setShowAlbumsPopup(false);
        alert("Albumul a fost importat pentru editare!");
      } catch (err) {
        alert("Eroare la importul albumului!");
      }
    }
  };

  const handleUploadPhoto = async (albumId, file) => {
    const formData = new FormData();
    formData.append("image", file);
    formData.append("albumId", albumId);

    try {
      const response = await fetch(`/upload-photo-to-folder/${albumId}`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      if (!response.ok) {
        throw new Error("Nu s-a putut încărca poza");
      }
      const data = await response.json();

      setFolderPhotos((prev) => ({
        ...prev,
        [albumId]: [
          ...(prev[albumId] || []),
          data.photo || { image_path: data.image_path, id: Date.now() },
        ],
      }));
    } catch (err) {
      alert("Eroare la încărcarea pozei!");
    }
  };

  return (
    <div className="makethemall-wrapper">
      <h1 className="makethemall-title">Editează-le pe toate</h1>

      {}
      <button
        className="albums-popup-button"
        onClick={() => {
          setShowAlbumsPopup(true);
          fetchSavedAlbums();
        }}
      >
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M3 6h18v2H3V6m0 5h18v2H3v-2m0 5h18v2H3v-2Z" />
        </svg>
      </button>

      {}
      {showAlbumsPopup && (
        <div className="albums-popup-overlay">
          <div className="albums-popup">
            {}
            <div className="albums-popup-header">
              <h2>Albumele Salvate</h2>
              <button
                className="albums-popup-close"
                onClick={() => setShowAlbumsPopup(false)}
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                </svg>
              </button>
            </div>

            {}
            <div className="albums-popup-content">
              <div className="albums-grid">
                {}
                <div className="share-section">
                  <h3>
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92S19.61 16.08 18 16.08z" />
                    </svg>
                    Partajează Albume
                  </h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      createShareCodeFolder(selectedToShare);
                    }}
                  >
                    <div className="share-albums-list">
                      {savedAlbums.map((album) => (
                        <div key={album.id} className="share-album-item">
                          <input
                            type="checkbox"
                            checked={selectedToShare.includes(album.id)}
                            onChange={(e) => {
                              setSelectedToShare((val) =>
                                e.target.checked
                                  ? [...val, album.id]
                                  : val.filter((id) => id !== album.id)
                              );
                            }}
                          />
                          <span>{album.name}</span>
                        </div>
                      ))}
                    </div>
                    <button type="submit" className="share-button">
                      Generează Cod de Partajare
                    </button>
                  </form>
                  {shareCode && (
                    <div className="share-code">
                      <p>Codul tău de partajare:</p>
                      <div className="share-code-display">{shareCode}</div>
                    </div>
                  )}
                </div>

                {}
                <div className="import-section">
                  <h3>
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" />
                    </svg>
                    Importă Albume
                  </h3>
                  <form
                    className="import-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      getAlbumByCode(codeToImport);
                    }}
                  >
                    <input
                      type="text"
                      placeholder="Introdu codul de partajare"
                      value={codeToImport}
                      onChange={(e) => setCodeToImport(e.target.value)}
                      className="import-input"
                    />
                    <button type="submit" className="import-button">
                      Importă Albume
                    </button>
                  </form>

                  {}
                  {sharedAlbums.length > 0 && (
                    <div className="shared-albums">
                      <h4>Albume primite:</h4>
                      {sharedAlbums.map((album) => (
                        <div key={album.id} className="shared-album-item">
                          <input
                            type="checkbox"
                            checked={selectedToImport.includes(album.id)}
                            onChange={(e) => {
                              setSelectedToImport((prev) =>
                                e.target.checked
                                  ? [...prev, album.id]
                                  : prev.filter((id) => id !== album.id)
                              );
                            }}
                          />
                          <span className="shared-album-name">
                            {album.name}
                          </span>
                          <div className="shared-album-photos">
                            {album.photos && album.photos.length > 0 ? (
                              album.photos.map((photo) => (
                                <img
                                  key={photo.id}
                                  src={`http://localhost:5000${photo.image_path}`}
                                  alt=""
                                  style={{ width: 100, margin: 4 }}
                                />
                              ))
                            ) : (
                              <span style={{ color: "#888" }}>
                                Nicio poză în acest album
                              </span>
                            )}
                          </div>
                        </div>
                      ))}

                      {selectedToImport.length > 0 && (
                        <button
                          onClick={() => {
                            importAlbumForEditing(selectedToImport);
                            setSelectedToImport([]);
                            setSharedAlbums([]);
                            setCodeToImport("");
                          }}
                          className="import-album-button"
                          style={{ width: "100%", marginTop: "12px" }}
                        >
                          Importă {selectedToImport.length} album
                          {selectedToImport.length !== 1 ? "e" : ""} selectat
                          {selectedToImport.length !== 1 ? "e" : ""}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {}
              <div className="albums-list-section">
                <div className="albums-list-header">
                  <h3>Albumele Tale</h3>
                  {selectedForImport.length > 0 && (
                    <button
                      onClick={() => {
                        importAlbumForEditing(selectedForImport);
                        setSelectedForImport([]);
                      }}
                      className="bulk-import-button"
                    >
                      Importă {selectedForImport.length} album
                      {selectedForImport.length !== 1 ? "e" : ""} selectat
                      {selectedForImport.length !== 1 ? "e" : ""}
                    </button>
                  )}
                </div>
                {savedAlbums.length === 0 ? (
                  <div className="empty-albums">
                    <p>Niciun album salvat încă</p>
                  </div>
                ) : (
                  <div className="albums-list">
                    {savedAlbums.map((album) => (
                      <div key={album.id} className="album-card">
                        <div
                          className="album-header"
                          onClick={() => toggleFolder(album.id)}
                        >
                          <div className="album-header-left">
                            <input
                              type="checkbox"
                              checked={selectedForImport.includes(album.id)}
                              onChange={(e) => {
                                e.stopPropagation();
                                setSelectedForImport((prev) =>
                                  e.target.checked
                                    ? [...prev, album.id]
                                    : prev.filter((id) => id !== album.id)
                                );
                              }}
                              onClick={(e) => e.stopPropagation()}
                              className="album-select-checkbox"
                            />
                            <h4 className="album-name">{album.name}</h4>
                          </div>
                          <div className="album-actions">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                importAlbumForEditing([album.id]);
                              }}
                              className="album-import-button"
                            >
                              Importă Individual
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteAlbum(album.id);
                              }}
                              className="album-delete-button"
                              style={{ marginLeft: 8, color: "red" }}
                            >
                              Șterge
                            </button>
                            <span className="album-toggle">
                              {openFolders[album.id] ? "▼" : "▶"}
                            </span>
                          </div>
                        </div>

                        {openFolders[album.id] && (
                          <div className="album-content">
                            <div className="album-photos">
                              {folderPhotos[album.id] &&
                                folderPhotos[album.id].length === 0 && (
                                  <div
                                    style={{
                                      gridColumn: "1 / -1",
                                      textAlign: "center",
                                      color: "#999",
                                      padding: "20px",
                                    }}
                                  >
                                    Nicio poză în acest album
                                  </div>
                                )}
                              {folderPhotos[album.id] &&
                                folderPhotos[album.id]?.map((photo) =>
                                  photo?.image_path ? (
                                    <div key={photo.id} className="album-photo">
                                      <img
                                        src={`http://localhost:5000${photo.image_path}`}
                                        alt=""
                                        style={{ width: 100, margin: 4 }}
                                      />
                                      <div className="album-photo-date">
                                        {photo.date_added
                                          ? new Date(
                                              photo.date_added
                                            ).toLocaleDateString()
                                          : ""}
                                      </div>
                                    </div>
                                  ) : null
                                )}
                            </div>

                            <div className="album-upload">
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                  if (e.target.files && e.target.files[0]) {
                                    handleUploadPhoto(
                                      album.id,
                                      e.target.files[0]
                                    );
                                    e.target.value = "";
                                  }
                                }}
                                id={`upload-${album.id}`}
                              />
                              <label htmlFor={`upload-${album.id}`}>
                                <svg
                                  className="album-upload-icon"
                                  viewBox="0 0 24 24"
                                  fill="currentColor"
                                  width="24"
                                  height="24"
                                >
                                  <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" />
                                </svg>
                                <span className="album-upload-text">
                                  Adaugă poză nouă
                                </span>
                              </label>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {}
      <div className="makethemall-control-bar">
        {}
        <div className="upload-controls">
          <label htmlFor="file-upload" className="makethemall-upload-label">
            Selectează Fișiere
          </label>
          <input
            id="file-upload"
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileChange}
          />
          <button onClick={handleUpload} className="upload-button">
            Upload
          </button>
        </div>

        {}
        <div className="effects-controls">
          <div className="effects-select-container" ref={dropdownRef}>
            <div
              className={`effects-select ${isDropdownOpen ? "open" : ""}`}
              onClick={toggleDropdown}
            >
              {getSelectedEffectsText()}
            </div>
            <div className={`effects-dropdown ${isDropdownOpen ? "open" : ""}`}>
              {EFFECT_OPTIONS.map((effect) => (
                <div
                  key={effect.id}
                  className={`effects-dropdown-item ${
                    selectedEffects.includes(effect.id) ? "selected" : ""
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleEffect(effect.id);
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selectedEffects.includes(effect.id)}
                    onChange={() => toggleEffect(effect.id)}
                    onClick={(e) => e.stopPropagation()}
                  />
                  <label>{effect.label}</label>
                </div>
              ))}
            </div>
          </div>

          {selectedEffects.length > 0 && (
            <div className="selected-effects-display">
              {selectedEffects.map((effectId) => {
                const effect = EFFECT_OPTIONS.find((e) => e.id === effectId);
                return (
                  <div key={effectId} className="selected-effect-tag">
                    {effect ? effect.label : effectId}
                    <button
                      className="remove-effect"
                      onClick={() => removeEffect(effectId)}
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {}
        <button
          onClick={handleApplyEffectsToAll}
          disabled={!Object.keys(groupedFaces).length}
          className="makethemall-applyall"
        >
          Aplică efectele selectate pe toate pozele
        </button>
      </div>

      {loading && (
        <div className="makethemall-loading">Se procesează imaginile...</div>
      )}

      {!loading && Object.keys(groupedFaces).length > 0 && (
        <div className="makethemall-groups">
          {Object.entries(groupedFaces).map(([groupName, faces], idx) => (
            <div key={idx} className="makethemall-group">
              <div className="makethemall-folderheader">
                {editingFolder === groupName ? (
                  <>
                    <input
                      type="text"
                      value={folderNames[groupName] || groupName}
                      onChange={(e) =>
                        handleFolderNameChange(groupName, e.target.value)
                      }
                      className="makethemall-foldername"
                    />
                    <button onClick={() => setEditingFolder(null)}>✅</button>
                  </>
                ) : (
                  <>
                    <h2>{folderNames[groupName]}</h2>
                    <button onClick={() => setEditingFolder(groupName)}>
                      ✏️
                    </button>
                  </>
                )}
              </div>
              <button
                onClick={() => handleDownloadAll(faces, groupName)}
                className="makethemall-downloadall"
              >
                Download All
              </button>
              <button onClick={() => saveFolder(groupName)}>
                Salvează acest folder
              </button>

              <div className="makethemall-images">
                {faces.map((face, faceIdx) => {
                  const photoKey = `${groupName}_${faceIdx}`;
                  const hasSelectedEffects =
                    (photoEffects[photoKey] || []).length > 0;
                  const isDropdownOpen = photoDropdowns[photoKey] || false;
                  const isProcessing = photoProcessing[photoKey] || false;

                  return (
                    <div key={faceIdx} className="makethemall-card">
                      {}
                      <div className="photo-controls">
                        {}
                        <div
                          className={`photo-effects-indicator ${
                            hasSelectedEffects ? "visible" : ""
                          }`}
                        >
                          {hasSelectedEffects
                            ? `${getPhotoEffectsText(
                                groupName,
                                faceIdx
                              )} effect${
                                getPhotoEffectsText(groupName, faceIdx) !== 1
                                  ? "s"
                                  : ""
                              }`
                            : ""}
                        </div>

                        {}
                        <div style={{ position: "relative" }}>
                          <button
                            className="photo-effects-button"
                            onClick={(e) => {
                              e.stopPropagation();
                              togglePhotoDropdown(groupName, faceIdx);
                            }}
                          />

                          {}
                          {isDropdownOpen && (
                            <div className="photo-effects-dropdown open">
                              <div className="photo-effects-dropdown-header">
                                <span>Selectează efectele</span>
                                <button
                                  className="photo-effects-dropdown-close"
                                  onClick={() =>
                                    closePhotoDropdown(groupName, faceIdx)
                                  }
                                >
                                  ×
                                </button>
                              </div>

                              <div className="photo-effects-dropdown-content">
                                {EFFECT_OPTIONS.map((effect) => {
                                  const isSelected = (
                                    photoEffects[photoKey] || []
                                  ).includes(effect.id);
                                  return (
                                    <div
                                      key={effect.id}
                                      className={`photo-effects-dropdown-item ${
                                        isSelected ? "selected" : ""
                                      }`}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        togglePhotoEffect(
                                          groupName,
                                          faceIdx,
                                          effect.id
                                        );
                                      }}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={(e) => {
                                          e.stopPropagation();
                                          togglePhotoEffect(
                                            groupName,
                                            faceIdx,
                                            effect.id
                                          );
                                        }}
                                        onClick={(e) => e.stopPropagation()}
                                      />
                                      <label
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        {effect.label}
                                      </label>
                                    </div>
                                  );
                                })}
                              </div>

                              <button
                                className="photo-effects-apply"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  applyPhotoEffects(groupName, faceIdx);
                                }}
                                disabled={isProcessing}
                              >
                                Close & Apply
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {}
                      {isProcessing && <div className="photo-processing"></div>}

                      {}
                      <img
                        src={
                          processedFaces[groupName] &&
                          processedFaces[groupName][faceIdx]
                            ? `data:image/jpeg;base64,${processedFaces[groupName][faceIdx]}`
                            : `data:image/jpeg;base64,${face.crop || face.full}`
                        }
                        alt="Face"
                        className="makethemall-image"
                      />

                      <div className="makethemall-move">
                        <select
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === "new") {
                              setAlbumToCreate(face);
                              setNewAlbumName("");
                            } else if (val) {
                              moveFace(face, groupName, val);
                            }
                          }}
                        >
                          <option value="">Mută în...</option>
                          {Object.keys(groupedFaces)
                            .filter((g) => g !== groupName)
                            .map((g, i) => (
                              <option key={i} value={g}>
                                {folderNames[g]}
                              </option>
                            ))}
                          <option value="new">➕ Creează album nou</option>
                        </select>

                        {albumToCreate === face && (
                          <div style={{ marginTop: "8px" }}>
                            <input
                              type="text"
                              placeholder="Nume nou album..."
                              value={newAlbumName}
                              onChange={(e) => setNewAlbumName(e.target.value)}
                              className="makethemall-newalbum-input"
                            />
                            <button
                              onClick={() => {
                                if (newAlbumName.trim() !== "") {
                                  createNewAlbum(newAlbumName.trim());
                                  moveFace(
                                    face,
                                    groupName,
                                    newAlbumName.trim()
                                  );
                                  setNewAlbumName("");
                                  setAlbumToCreate(null);
                                }
                              }}
                              className="makethemall-newalbum-button"
                            >
                              Creează și Mută
                            </button>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() =>
                          handleDownload(
                            processedFaces[groupName] &&
                              processedFaces[groupName][faceIdx]
                              ? processedFaces[groupName][faceIdx]
                              : face.full || face.crop,
                            `${folderNames[groupName].replace(
                              /\s/g,
                              "_"
                            )}_face_${faceIdx}.jpg`
                          )
                        }
                        className="makethemall-download"
                      >
                        Download
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MakeThemAll;
