<div align="center">
  <img src="website/client/public/logo.png" alt="Photoswap Logo" width="240" />

  <h1>Photoswap — AI-Powered Photo Editing & Smart Album Organization Platform</h1>

  <p>
    <strong>Bachelor's Thesis Project</strong> · A full-stack web application combining <strong>Deep Learning</strong> (custom Hybrid CNN + Swin Transformer Super-Resolution), <strong>Computer Vision</strong> (face clustering, semantic segmentation, statistical color transfer), <strong>real-time client-side pixel-level Canvas editing</strong>, and <strong>collaborative album sharing</strong>.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white" alt="Python" />
    <img src="https://img.shields.io/badge/PyTorch-Hybrid%20SR-EE4C2C?logo=pytorch&logoColor=white" alt="PyTorch" />
    <img src="https://img.shields.io/badge/Flask-REST%20API-000000?logo=flask&logoColor=white" alt="Flask" />
    <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React" />
    <img src="https://img.shields.io/badge/OpenCV-Computer%20Vision-5C3EE8?logo=opencv&logoColor=white" alt="OpenCV" />
    <img src="https://img.shields.io/badge/InsightFace-DBSCAN%20Clustering-00A86B" alt="InsightFace" />
    <img src="https://img.shields.io/badge/SQLite-SQLAlchemy-003B57?logo=sqlite&logoColor=white" alt="SQLite" />
  </p>

  <p>
    <a href="https://youtu.be/Zfq-bH8ff9s">
      <img src="https://img.shields.io/badge/▶%20Watch%20Demo%20Video-YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="Watch Demo Video on YouTube" />
    </a>
  </p>
</div>

---

## Demo Video

> **Presentation & Live Walkthrough:** [Watch Photoswap Demo on YouTube](https://youtu.be/Zfq-bH8ff9s)

---

## Overview

**Photoswap** is a full-stack photo editing and intelligent media organization platform designed to cover the entire creative workflow — from zero-latency, pixel-level image adjustments directly in the browser, to server-side neural super-resolution and unsupervised face-based album grouping.

The application is built around **three core studios**:

1. **Client-Side Pixel Studio (`/edit-me`)** — Interactive HTML5 Canvas editor featuring precision cropping/rotation, 15 combinable real-time filters, and 20+ photometric adjustments, custom convolution kernels, and geometric distortions written from scratch in JavaScript.
2. **AI & Computer Vision Effects Studio (`/edit-photo`)** — Server-side processing pipeline supporting **multi-effect chaining** in a single request, including **2× Neural Super-Resolution**, semantic portrait bokeh, landmark-aware skin smoothing, and perceptual color transfer.
3. **Smart Batch Albums & Face Clustering (`/make-them-all`)** — Unsupervised facial recognition and clustering engine that automatically organizes bulk photo uploads by person and separates landscapes, supports **concurrent batch editing** or per-photo customization, and enables **collaborative album sharing** via unique codes.

---

## Key Technical Highlights

### 1. Custom Hybrid Super-Resolution Neural Network (CNN + Swin Transformer)

The `neural_enhance` pipeline in [`website/EditPhoto.py`](website/EditPhoto.py) runs a custom PyTorch architecture (**`HybridGenerator`**) trained up to **epoch 494** ([`website/checkpoint_epoch494.pth`](website/checkpoint_epoch494.pth)) for **2× Single-Image Super-Resolution**:

- **Local Feature Extraction (RCAB Backbone)**: 6 **Residual Channel Attention Blocks** (`RCAB`) combining 3×3 convolutions, `PReLU` activations, and Squeeze-and-Excitation style **`ChannelAttention`** (reduction ratio `16`), wrapped with a global residual skip connection (`mid_conv + residual`).
- **Long-Range Spatial Modeling (Swin Transformer)**: 4 **`SwinTransformerBlock`** layers performing **Window-Based Multi-Head Self-Attention** (`window_size=8`, `num_heads=4`), `LayerNorm`, residual connections, and `GELU`-activated MLPs.
- **Sub-Pixel Upscaling**: 2× spatial reconstruction via **`PixelShuffle(2)`** followed by a wide-receptive-field `Conv2d(64, 3, kernel_size=9)` layer and `tanh` output normalization.
- **Hardware & Inference Pipeline**: Automatic `CUDA` / `CPU` device selection with bicubic window-aligned preprocessing (`w - w % 8`, `h - h % 8`) to ensure artifact-free window partitioning.

### 2. Unsupervised Face Recognition & Album Clustering (InsightFace + DBSCAN)

The batch organization engine in [`website/EditAll.py`](website/EditAll.py) automatically groups large photo collections without requiring a predefined number of people:

- **Detection & Facial Embeddings**: Runs **InsightFace (`antelopev2`)** via ONNX Runtime (`CUDAExecutionProvider` with automatic `CPUExecutionProvider` fallback) to detect facial bounding boxes and extract high-dimensional identity embeddings.
- **Density-Based Cosine Clustering**: Clusters embeddings using **DBSCAN** (`metric='cosine'`, `eps=0.6`, `min_samples=2`, parallelized with `n_jobs=-1`).
- **Automatic Multi-Category Sorting**:
  - Groups recurring individuals into dedicated person albums (`Persoana 1`, `Persoana 2`, …).
  - Isolates singleton/outlier detections (`label == -1`) into an unidentified faces group.
  - Automatically separates photos containing no faces into a **`Peisaje` (Landscapes)** category.
- **Interactive Batch Studio**: Users can rename albums, move images across clusters, create custom albums on the fly, and apply any combination of AI/CV effects **concurrently across all photos** (`Promise.all`) or **individually per photo**.

### 3. Composable Computer Vision Pipeline & Effect Chaining

The `/apply-effect` endpoint in [`website/EditPhoto.py`](website/EditPhoto.py) supports **sequentially chaining multiple effects** in a single request, paired with an interactive press-and-hold **Before / After** comparison in the UI:

| Category | Feature | Technical Implementation |
| :--- | :--- | :--- |
| **Deep Learning** | **2× Neural Super-Resolution** | Custom `HybridGenerator` (6× RCAB + 4× Swin Transformer + `PixelShuffle(2)`) |
| **Semantic Segmentation** | **Portrait Bokeh / Background Blur** | **MediaPipe Selfie Segmentation** with normalized, Gaussian-feathered alpha matte compositing |
| **Facial Retouching** | **Landmark-Aware Skin Smoothing** | **MTCNN** face & 5-point landmark detection; constructs an elliptical face mask that **explicitly excludes eye rectangles and mouth circle** via keypoints before applying edge-preserving **Bilateral Filtering** |
| **Color Grading** | **Reinhard Color Transfer** | Transfers channel-wise mean ($\mu$) and standard deviation ($\sigma$) across `L`, `a`, `b` channels in **CIE LAB** perceptual color space from any user-uploaded reference image |
| **Adaptive Lighting** | **4 Photometric Profiles** (`High`, `Medium`, `Low`, `Very Low`) | 3-stage pipeline: **98th-percentile White Balance** → **CLAHE** applied exclusively on the `L` luminance channel in `LAB` space → `HSV` saturation tuning + Gamma / custom monotonic piecewise **Tone Curve** (`TONE_CURVE_FOARTE_MICA_V8`) for low-light recovery |
| **Artistic Stylization** | **Cartoon, Pencil Sketch, Edge Drawing, Oil Painting, ASCII Art** | Iterative Bilateral Filter + Adaptive Threshold + Morphological Opening; Color Dodge blending + gamma `2.4`; `YUV` luminance median blur + color quantization; custom-font **ASCII Art** rendering (`Inconsolata_Condensed-Bold.ttf`) |

### 4. Real-Time Client-Side Pixel-Level Engine (HTML5 Canvas)

The [`EditMe`](website/client/src/pages/EditMe/) module performs direct pixel manipulation on HTML5 Canvas `ImageData` (`Uint8ClampedArray`) for instant visual feedback without server round-trips:

- **20+ Custom Adjustments & Spatial Filters** ([`AjustPanel.jsx`](website/client/src/pages/EditMe/AjustPanel.jsx)):
  - *Color & Tone*: Brightness, Contrast, Hue Rotation (custom **`RGB ↔ HSL`** color-space conversion), Saturation, Vibrance, Sepia, Warmth, Shadows, Highlights, Whites, Blacks, Film Noise, and Radial Vignette.
  - *Custom Convolutions & Geometric Distortions*: **Clarity** (unsharp-mask local detail extraction), **Box Blur**, **Sharpen** (3×3 Laplacian kernel `[0,-1,0,-1,5,-1,0,-1,0]`), **Swirl Distortion** (polar-coordinate vortex mapping), **Zoom Blur** (20-sample radial motion blur), **Halftone Dot Screen** (luminance-driven circle rasterization), and **Hexagonal Pixelation** (hexagonal grid tessellation).
- **15 Combinable Filters (0–100% Intensity)** ([`FilterPanel.jsx`](website/client/src/pages/EditMe/FilterPanel.jsx)): *Soft Glow, Cinematic, Warm Tone, Cool Tone, Black & White, Matte, Sepia, High Contrast, Vibrant Color, Grainy Film, Invert Colors, Solarize, Gamma Correction, Luma Grayscale, Brightness* — plus **long-press Before/After preview**.
- **Precision Crop & Rotate** ([`CropImage.jsx`](website/client/src/pages/EditMe/CropImage.jsx)): Interactive `react-easy-crop` + `rc-slider` workspace with 1×–3× zoom, 90° rotation, Landscape/Portrait toggle, preset aspect ratios (`Free`, `1:1`, `4:3`, `16:9`, `3:2`, `Custom`), and **circular crop** support.

### 5. Accounts, Persistent Galleries & Collaborative Share Codes

- **Session-Based Authentication** ([`website/auth.py`](website/auth.py)): Managed via `Flask-Login` with **`PBKDF2-SHA256`** password hashing (`Werkzeug`), input validation, and full account lifecycle management (sign-up, login, logout, account deletion).
- **Personal Gallery** ([`MyProfile.jsx`](website/client/src/pages/MyProfile/MyProfile.jsx)): Save and download edited photos directly from any studio to a persistent user profile.
- **Unique 12-Character Album Share Codes** ([`website/FolderCode.py`](website/FolderCode.py)): Backed by a `Many-to-Many` SQLAlchemy association (`sharecode_folder`), allowing users to bundle one or more saved albums into a unique alphanumeric share code that other authenticated users can preview and **import directly into their batch editor**.

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend (React 19 · Port 3000)"]
        UI["Landing & Navigation"]
        EM["EditMe (HTML5 Canvas\nCrop · 15 Filters · 20+ Pixel Adjustments)"]
        EP["EditPhoto (Effect Chaining\n& Before/After Preview)"]
        MTA["MakeThemAll (Batch Albums\n& Share/Import)"]
        PROF["Auth & User Profile"]
    end

    subgraph Server["Backend (Flask REST API · Port 5000)"]
        BP_AUTH["auth.py\n(Flask-Login + PBKDF2)"]
        BP_EDIT["EditPhoto.py\n(/apply-effect)"]
        BP_FACE["EditAll.py\n(/upload-faces)"]
        BP_ALB["Album CRUD & Share Codes\n(Save/Select/Upload/Delete/FolderCode)"]
    end

    subgraph AI["AI & Computer Vision Engine"]
        SR["PyTorch HybridGenerator\n(RCAB + Swin Transformer · 2x SR)"]
        IF["InsightFace antelopev2\n+ DBSCAN Cosine Clustering"]
        CV["OpenCV · MediaPipe Selfie Seg\nMTCNN · LAB Reinhard · CLAHE"]
    end

    subgraph Storage["Persistence Layer"]
        DB[("SQLite + SQLAlchemy\nUser · ImagesEdited\nSavedFolder · SavedImage · ShareCode")]
        FS["Static Media Storage\n(website/static/uploads)"]
    end

    EM -->|Save edited image| BP_ALB
    EP -->|FormData + Effect Chain| BP_EDIT
    MTA -->|Multi-image Upload| BP_FACE
    MTA -->|Concurrent Batch Effects| BP_EDIT
    MTA -->|Albums & Share Codes| BP_ALB
    PROF -->|Auth / Gallery| BP_AUTH

    BP_EDIT --> SR
    BP_EDIT --> CV
    BP_FACE --> IF
    BP_AUTH --> DB
    BP_ALB --> DB
    BP_ALB --> FS
```

---

## Database Schema

Managed via `Flask-SQLAlchemy` on `SQLite` ([`website/models.py`](website/models.py)):

- **`User`**: Stores user credentials (`id`, `email`, `password` PBKDF2-SHA256 hash, `first_name`) with a `1:N` relationship to edited images.
- **`ImagesEdited`**: Individual edited photos saved from any studio (`image_path`, `date_created`, `user_id`).
- **`SavedFolder`**: Persistent photo albums saved from the clustering studio (`name`, `date_created`, `user_id`) with cascading orphan deletion (`cascade="all, delete-orphan"`).
- **`SavedImage`**: Individual photos belonging to a `SavedFolder` (`image_path`, `date_added`, `folder_id`).
- **`ShareCode`** + **`sharecode_folder`** (`Many-to-Many`): Unique 12-character alphanumeric share codes linked to one or more albums.

---

## Project Structure

```text
Licenta/
├── main.py                              # Flask application entry point
├── requirements.txt                     # Python backend & AI/CV dependencies
├── .gitignore                           # Git ignore rules (venvs, caches, local DB, uploads)
├── README.md
└── website/
    ├── __init__.py                      # App factory, Blueprint registration, SQLAlchemy, CORS, Flask-Login
    ├── models.py                        # ORM models (User, ImagesEdited, SavedFolder, SavedImage, ShareCode)
    ├── auth.py                          # Authentication (/login, /sign-up, /logout, /current_user, /delete-account)
    ├── EditPhoto.py                     # CV pipeline & HybridGenerator Super-Resolution (/apply-effect)
    ├── EditAll.py                       # InsightFace antelopev2 + DBSCAN clustering (/upload-faces)
    ├── images.py                        # Save & retrieve edited gallery images (/save-image, /get-images)
    ├── SaveFolder.py                    # Persist grouped albums (/save-folder)
    ├── SelectFolder.py                  # List user albums (/get-saved-albums)
    ├── SelectPhotoes.py                 # Fetch photos inside an album (/get-folder-images/<id>)
    ├── UploadPhotoes.py                 # Append a new photo to an existing album (/upload-photo-to-folder/<id>)
    ├── FolderCode.py                    # Share code generation & retrieval (/generate-share-code, /get-albums-by-code/<code>)
    ├── DeleteAlbum.py                   # Ownership-checked album deletion (/delete-album/<id>)
    ├── checkpoint_epoch494.pth          # Pre-trained HybridGenerator checkpoint (epoch 494)
    ├── Inconsolata_Condensed-Bold.ttf   # Monospaced font used for ASCII Art rendering
    └── client/                          # React 19 Frontend
        ├── package.json
        ├── public/                      # Brand logo, static assets, index.html
        └── src/
            ├── App.jsx                  # React Router v7 routes
            ├── UserContext.jsx          # Global authentication session context
            ├── components/              # Header, Hero, Under
            └── pages/
                ├── EditMe/              # EditeMe, CropImage, FilterPanel, AjustPanel (HTML5 Canvas engine)
                ├── EditPhoto/           # AI/CV effects studio + color transfer + Before/After
                ├── MakeThemAll/         # Face clustering, batch editing, album manager & share codes
                ├── Contact/             # Login / Sign Up page
                └── MyProfile/           # User profile & saved images gallery
```

---

## REST API Reference

| Module | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/sign-up`, `/login`, `/logout` | Account registration, session login, and logout |
| **Auth** | `GET` / `DELETE` | `/current_user`, `/delete-account` | Check active session and delete account |
| **AI & CV Engine** | `POST` | `/apply-effect` | Sequentially applies one or more effects (including 2× SR and Reinhard Color Transfer) |
| **Face Clustering** | `POST` | `/upload-faces` | Extracts faces (InsightFace), clusters identities (DBSCAN), and isolates landscapes |
| **User Gallery** | `POST` / `GET` | `/save-image`, `/get-images` | Persist edited Base64 images to disk + DB and retrieve user gallery |
| **Albums** | `POST` / `GET` / `DELETE` | `/save-folder`, `/get-saved-albums`, `/get-folder-images/<id>`, `/upload-photo-to-folder/<id>`, `/delete-album/<id>` | Full album and album-photo CRUD operations |
| **Sharing** | `POST` / `GET` | `/generate-share-code`, `/get-albums-by-code/<code>` | Generate a unique 12-char share code and fetch shared albums |

---

## Tech Stack

- **Frontend**: React 19, React Router v7, Axios, HTML5 Canvas 2D API, `react-easy-crop`, `rc-slider`, CSS3.
- **Backend**: Python, Flask (modular Blueprints), Flask-SQLAlchemy, Flask-Login, Flask-CORS, Werkzeug (`pbkdf2:sha256`).
- **Deep Learning & AI**: PyTorch (`nn.Module`, `MultiheadAttention`, `PixelShuffle`), InsightFace (`antelopev2`, ONNX Runtime), MediaPipe (`SelfieSegmentation`), MTCNN.
- **Computer Vision & Scientific Stack**: OpenCV (`cv2`), NumPy, SciPy, scikit-learn (`DBSCAN`), scikit-image, Pillow (PIL).
- **Database**: SQLite.

---

## Getting Started

### Prerequisites
- **Python 3.10+** (CUDA-capable GPU optional for accelerated PyTorch Super-Resolution and InsightFace inference; automatically falls back to CPU)
- **Node.js 18+** & **npm**

### 1. Backend Setup (Flask)

```bash
# From the repository root (Licenta/)
python -m venv venv

# Activate the virtual environment
# Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# macOS / Linux:
# source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# Start the Flask API server (runs on http://localhost:5000)
python main.py
```

> **Note:** On the first run, InsightFace will automatically download the `antelopev2` model pack into `.insightface/` at the project root. For GPU acceleration, install the CUDA-enabled builds of `torch` and `onnxruntime-gpu`.

### 2. Frontend Setup (React)

```bash
cd website/client
npm install
npm start
```

The React application will open at **`http://localhost:3000`** and automatically proxy API requests to the Flask server at `http://localhost:5000`.
