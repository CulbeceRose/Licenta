import cv2
import numpy as np
import mediapipe as mp
import os
import io
import json
from PIL import Image, ImageDraw, ImageFont
from flask import Blueprint, request, send_file
from mtcnn import MTCNN
import torch
import torch.nn as nn
from torchvision import transforms
from scipy.ndimage import distance_transform_edt
from skimage.filters import gaussian

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
editphoto = Blueprint('editphoto', __name__)

def backround_blur(input_foto):
    mp_selfie_segmentation = mp.solutions.selfie_segmentation
    segment = mp_selfie_segmentation.SelfieSegmentation(model_selection=0)

    image = cv2.imread(input_foto)
    rgb_image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
    small_rgb = cv2.resize(rgb_image, (256, 256))
    result = segment.process(small_rgb)

    mask = cv2.resize(result.segmentation_mask, (image.shape[1], image.shape[0]))
    blurred = cv2.GaussianBlur(image, (21, 21), 0)
    alpha = cv2.GaussianBlur(mask, (15, 15), 0)
    alpha = np.expand_dims(alpha, axis=2)

    alpha = (alpha - alpha.min()) / (alpha.max() - alpha.min())

    output = image * alpha + blurred * (1 - alpha)
    return output.astype(np.uint8)

def drowing(input_img):
    image = cv2.imread(input_img)
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    gray = cv2.medianBlur(gray, 5)
    edges = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY, 7, 2)
    return edges

def cartoonize_classic(img_path, save_output=False):
    img = cv2.imread(img_path)
    img = cv2.resize(img, (800, 800))

    color = img.copy()
    for _ in range(2):
        color = cv2.bilateralFilter(color, 9, 75, 75)

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    gray_blur = cv2.medianBlur(gray, 7)
    edges = cv2.adaptiveThreshold(gray_blur, 255, cv2.ADAPTIVE_THRESH_MEAN_C,
                                  cv2.THRESH_BINARY, 9, 2)
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
    edges = cv2.morphologyEx(edges, cv2.MORPH_OPEN, kernel)
    edges_colored = cv2.cvtColor(edges, cv2.COLOR_GRAY2BGR)
    cartoon = cv2.bitwise_and(color, edges_colored)

    if save_output:
        output_name = "cartoon_classic_" + os.path.basename(img_path)
        cv2.imwrite(output_name, cartoon)

    return cartoon

def pencil_sketch_effect(image_path):
    img = cv2.imread(image_path)
    grey_filter = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    invert = cv2.bitwise_not(grey_filter)
    blur = cv2.GaussianBlur(invert, (21, 21), 0)
    inverted_blur = cv2.bitwise_not(blur)
    sketch_filter = cv2.divide(grey_filter, inverted_blur, scale=256.0)
    gamma = 2.4
    dark_sketch = np.power(sketch_filter / 255.0, gamma) * 255
    return dark_sketch.astype(np.uint8)

def ascii_to_image(image_path, new_width=100, font_path=None, output_image="ascii_image.png"):
    if font_path is None:
        font_path = os.path.join(BASE_DIR, "Inconsolata_Condensed-Bold.ttf")
    ASCII_CHARS = ["@", "#", "S", "%", "?", "*", "+", ";", ":", ",", "."]

    image = Image.open(image_path)
    original_width, original_height = image.size

    font_size = 10
    try:
        font = ImageFont.truetype(font_path, font_size)
    except:
        font = ImageFont.load_default()

    bbox = font.getbbox("A")
    char_width = bbox[2] - bbox[0]
    char_height = bbox[3] - bbox[1]

    new_width = original_width // char_width
    new_height = original_height // char_height

    resized_image = image.resize((new_width, new_height))
    gray_image = resized_image.convert("L")
    pixels = gray_image.getdata()

    ascii_str = "".join([ASCII_CHARS[pixel // 25] for pixel in pixels])
    ascii_img = "\n".join(ascii_str[i:i+new_width] for i in range(0, len(ascii_str), new_width))

    result_img = Image.new("RGB", (original_width, original_height), color="white")
    draw = ImageDraw.Draw(result_img)
    draw.multiline_text((0, 0), ascii_img, fill="black", font=font, spacing=0)

    result_img.save(output_image)
    result_img_cv = cv2.cvtColor(np.array(result_img), cv2.COLOR_RGB2BGR)
    return result_img_cv

def oil_painting_realistic(image_path, size=7, quantization=24):
    img = cv2.imread(image_path)
    img = cv2.resize(img, (img.shape[1], img.shape[0]))

    img_yuv = cv2.cvtColor(img, cv2.COLOR_BGR2YUV)
    img_yuv[:, :, 0] = cv2.medianBlur(img_yuv[:, :, 0], size)

    img_yuv = (img_yuv // (256 // quantization)) * (256 // quantization)
    result = cv2.cvtColor(img_yuv, cv2.COLOR_YUV2BGR)

    return result

def smooth_skin_mtcnn(image_path):
    img = cv2.imread(image_path)
    h, w, _ = img.shape

    detector = MTCNN()
    results = detector.detect_faces(img)

    mask = np.zeros((h, w), dtype=np.uint8)

    for res in results:
        x, y, width, height = res['box']
        x, y = max(0, x), max(0, y)
        x2, y2 = min(w, x + width), min(h, y + height)

        center = (x + width // 2, y + height // 2)
        axes = (width // 2, height // 2)
        cv2.ellipse(mask, center, axes, angle=0, startAngle=0, endAngle=360, color=255, thickness=-1)

        keypoints = res['keypoints']
        left_eye = keypoints['left_eye']
        right_eye = keypoints['right_eye']
        mouth_left = keypoints['mouth_left']
        mouth_right = keypoints['mouth_right']

        eye_box_height = int(height * 0.12)   
        eye_box_width = int(width * 0.25)    

        def exclude_eye(eye):
            top_left = (eye[0] - eye_box_width // 2, eye[1] - eye_box_height // 2)
            bottom_right = (eye[0] + eye_box_width // 2, eye[1] + eye_box_height // 2)
            cv2.rectangle(mask, top_left, bottom_right, 0, -1)

        exclude_eye(left_eye)
        exclude_eye(right_eye)

        mouth_center = ((mouth_left[0] + mouth_right[0]) // 2, (mouth_left[1] + mouth_right[1]) // 2)
        mouth_radius = int(width * 0.12)
        cv2.circle(mask, mouth_center, mouth_radius, 0, -1)

    soft_blur = cv2.bilateralFilter(img, d=9, sigmaColor=50, sigmaSpace=50)

    mask_inv = cv2.bitwise_not(mask)
    only_skin = cv2.bitwise_and(soft_blur, soft_blur, mask=mask)
    non_skin = cv2.bitwise_and(img, img, mask=mask_inv)
    result = cv2.add(only_skin, non_skin)
    
    return result



def apply_simple_white_balance(image_bgr, percentile_to_consider=98.0, brightness_target=0.95):

    img_float = image_bgr.astype(np.float32) / 255.0
    balanced_channels = []
    for i in range(3): 
        channel = img_float[:, :, i]
        p_high = np.percentile(channel, percentile_to_consider)
        if p_high <= 1e-5:
            scale_factor = 1.0
        else:
            scale_factor = brightness_target / p_high
        
        balanced_channel = np.clip(channel * scale_factor, 0, 1.0)
        balanced_channels.append(balanced_channel)
        
    img_balanced_float = cv2.merge(balanced_channels)
    img_balanced_uint8 = (img_balanced_float * 255).astype(np.uint8)
    return img_balanced_uint8

def apply_clahe_lab(image_bgr, clip_limit=2.0, tile_grid_size=(8, 8)):

    lab_image = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2LAB)
    l_channel, a_channel, b_channel = cv2.split(lab_image)
    
    clahe_obj = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=tile_grid_size) 
    clahe_l_channel = clahe_obj.apply(l_channel) 
    
    merged_lab_image = cv2.merge((clahe_l_channel, a_channel, b_channel))
    clahe_bgr_image = cv2.cvtColor(merged_lab_image, cv2.COLOR_LAB2BGR)
    return clahe_bgr_image

def fine_tune_colors_hsv(image_bgr, saturation_scale=1.2, gamma=1.0, tone_curve_points_v=None):

    hsv_image = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2HSV)
    h, s, v = cv2.split(hsv_image)
    
    s_float = s.astype(np.float32) / 255.0
    s_adjusted_float = np.clip(s_float * saturation_scale, 0, 1.0)
    s_adjusted = (s_adjusted_float * 255).astype(np.uint8)
    
    v_float = v.astype(np.float32) / 255.0
    
    if tone_curve_points_v:
        xp, fp = tone_curve_points_v
        sort_indices = np.argsort(xp)
        xp_sorted = xp[sort_indices]
        fp_sorted = fp[sort_indices]
        unique_xp, unique_indices = np.unique(xp_sorted, return_index=True)
        v_adjusted_float = np.interp(v_float, unique_xp, fp_sorted[unique_indices])
    elif gamma > 0: 
        v_adjusted_float = np.power(v_float, gamma) 
    else: 
        v_adjusted_float = v_float

    v_adjusted_float_clipped = np.clip(v_adjusted_float, 0, 1.0)
    v_adjusted = (v_adjusted_float_clipped * 255).astype(np.uint8)
        
    adjusted_hsv_image = cv2.merge((h, s_adjusted, v_adjusted))
    final_bgr_image = cv2.cvtColor(adjusted_hsv_image, cv2.COLOR_HSV2BGR)
    return final_bgr_image

WB_PERCENTILE_COMUN = 98.0
SAT_SCALE_COMUN = 1.1
SAT_SCALE_DARK = 1.0
CLAHE_TILE_NORMAL = (8, 8)
CLAHE_CLIP_NORMAL = 2.0
CLAHE_CLIP_SOFT = 1.5

XP_V_DETAILED = np.array([0.0,  0.1,   0.2,   0.3,   0.4,   0.5,   0.6,   0.7,   0.8,   0.9,   1.0])

GAMMA_SHADOW_REF_V8 = 1.40
FP_V_FOARTE_MICA_V8_LIST = [
    0.0**GAMMA_SHADOW_REF_V8, 0.1**GAMMA_SHADOW_REF_V8, 0.2**GAMMA_SHADOW_REF_V8, 
    0.3**GAMMA_SHADOW_REF_V8, 0.4**GAMMA_SHADOW_REF_V8, 
    0.42, 0.47, 0.52, 0.56, 0.60, 0.63                    
]
FP_V_FOARTE_MICA_V8 = np.array(FP_V_FOARTE_MICA_V8_LIST)
for i in range(1, len(FP_V_FOARTE_MICA_V8)):
    if FP_V_FOARTE_MICA_V8[i] < FP_V_FOARTE_MICA_V8[i-1]:
        FP_V_FOARTE_MICA_V8[i] = FP_V_FOARTE_MICA_V8[i-1] + 0.001 
TONE_CURVE_FOARTE_MICA_V8 = (XP_V_DETAILED, FP_V_FOARTE_MICA_V8)


def apply_brightness_medium(image_bgr):
    wb_target = 0.92
    img_wb = apply_simple_white_balance(image_bgr, WB_PERCENTILE_COMUN, wb_target)
    img_clahe = apply_clahe_lab(img_wb, CLAHE_CLIP_NORMAL, CLAHE_TILE_NORMAL)
    img_final = fine_tune_colors_hsv(img_clahe, SAT_SCALE_COMUN, gamma=1.0)
    return img_final

def apply_brightness_low(image_bgr):
    wb_target = 0.90
    img_wb = apply_simple_white_balance(image_bgr, WB_PERCENTILE_COMUN, wb_target)
    img_clahe = apply_clahe_lab(img_wb, CLAHE_CLIP_SOFT, CLAHE_TILE_NORMAL) 
    img_final = fine_tune_colors_hsv(img_clahe, SAT_SCALE_DARK, gamma=1.20)
    return img_final

def apply_brightness_very_low(image_bgr):
    wb_target = 0.88
    img_wb = apply_simple_white_balance(image_bgr, WB_PERCENTILE_COMUN, wb_target)
    img_clahe = apply_clahe_lab(img_wb, CLAHE_CLIP_SOFT, CLAHE_TILE_NORMAL) 
    img_final = fine_tune_colors_hsv(img_clahe, SAT_SCALE_DARK, gamma=1.0, tone_curve_points_v=TONE_CURVE_FOARTE_MICA_V8)
    return img_final

def apply_brightness_high(image_bgr):
    wb_target = 0.95
    img_wb = apply_simple_white_balance(image_bgr, WB_PERCENTILE_COMUN, wb_target)
    img_clahe = apply_clahe_lab(img_wb, CLAHE_CLIP_NORMAL, CLAHE_TILE_NORMAL)
    img_final = fine_tune_colors_hsv(img_clahe, SAT_SCALE_COMUN, gamma=0.85)
    return img_final

def reinhard_color_transfer(source_bgr_img, template_img_path=None):

    if template_img_path is None:
        template_img_path = os.path.join(BASE_DIR, "client", "public", "login.png")
    template_bgr_img = cv2.imread(template_img_path)
    try:
        template_bgr_img = cv2.imread(template_img_path)
        if template_bgr_img is None:
            print(f"Eroare: Nu s-a putut încărca imaginea template de la: {template_img_path}")
            return source_bgr_img 
    except Exception as e:
        print(f"Eroare la citirea imaginii template: {e}")
        return source_bgr_img

    source_lab = cv2.cvtColor(source_bgr_img, cv2.COLOR_BGR2LAB).astype(np.float32)
    template_lab = cv2.cvtColor(template_bgr_img, cv2.COLOR_BGR2LAB).astype(np.float32)

    s_l, s_a, s_b = cv2.split(source_lab)
    t_l, t_a, t_b = cv2.split(template_lab)

    s_l_mean, s_l_std = cv2.meanStdDev(s_l)[0][0], cv2.meanStdDev(s_l)[1][0]
    s_a_mean, s_a_std = cv2.meanStdDev(s_a)[0][0], cv2.meanStdDev(s_a)[1][0]
    s_b_mean, s_b_std = cv2.meanStdDev(s_b)[0][0], cv2.meanStdDev(s_b)[1][0]

    t_l_mean, t_l_std = cv2.meanStdDev(t_l)[0][0], cv2.meanStdDev(t_l)[1][0]
    t_a_mean, t_a_std = cv2.meanStdDev(t_a)[0][0], cv2.meanStdDev(t_a)[1][0]
    t_b_mean, t_b_std = cv2.meanStdDev(t_b)[0][0], cv2.meanStdDev(t_b)[1][0]

    l_centered = s_l - s_l_mean
    a_centered = s_a - s_a_mean
    b_centered = s_b - s_b_mean

    epsilon = 1e-7 
    l_scaled = l_centered * (t_l_std / (s_l_std + epsilon))
    a_scaled = a_centered * (t_a_std / (s_a_std + epsilon))
    b_scaled = b_centered * (t_b_std / (s_b_std + epsilon))

    l_transfer = l_scaled + t_l_mean
    a_transfer = a_scaled + t_a_mean
    b_transfer = b_scaled + t_b_mean

    l_transfer = np.clip(l_transfer, 0, 255)
    a_transfer = np.clip(a_transfer, 0, 255)
    b_transfer = np.clip(b_transfer, 0, 255)

    transfer_lab = cv2.merge((l_transfer.astype(np.uint8), 
                              a_transfer.astype(np.uint8), 
                              b_transfer.astype(np.uint8)))
    
    transfer_bgr = cv2.cvtColor(transfer_lab, cv2.COLOR_LAB2BGR)
    return transfer_bgr

class ChannelAttention(nn.Module):
    def __init__(self, channel, reduction=16):
        super().__init__()
        self.avg_pool = nn.AdaptiveAvgPool2d(1)
        self.fc = nn.Sequential(
            nn.Linear(channel, channel // reduction),
            nn.ReLU(inplace=True),
            nn.Linear(channel // reduction, channel),
            nn.Sigmoid()
        )

    def forward(self, x):
        b, c, _, _ = x.size()
        y = self.avg_pool(x).view(b, c)
        y = self.fc(y).view(b, c, 1, 1)
        return x * y

class RCAB(nn.Module):
    def __init__(self, channels):
        super().__init__()
        self.conv1 = nn.Conv2d(channels, channels, 3, padding=1)
        self.prelu = nn.PReLU()
        self.conv2 = nn.Conv2d(channels, channels, 3, padding=1)
        self.ca = ChannelAttention(channels)
    
    def forward(self, x):
        residual = x
        x = self.prelu(self.conv1(x))
        x = self.conv2(x)
        x = self.ca(x)
        return x + residual

class SwinTransformerBlock(nn.Module):
    def __init__(self, dim, num_heads=4, window_size=8):
        super().__init__()
        self.window_size = window_size
        self.num_heads = num_heads
        self.dim = dim
        self.attn = nn.MultiheadAttention(dim, num_heads, batch_first=True)
        self.norm1 = nn.LayerNorm(dim)
        self.norm2 = nn.LayerNorm(dim)
        self.mlp = nn.Sequential(
            nn.Linear(dim, dim * 4),
            nn.GELU(),
            nn.Linear(dim * 4, dim)
        )

    def window_partition(self, x):
        B, C, H, W = x.shape
        x = x.permute(0, 2, 3, 1)
        x = x.view(B, H // self.window_size, self.window_size, W // self.window_size, self.window_size, C)
        windows = x.permute(0, 1, 3, 2, 4, 5).contiguous().view(-1, self.window_size * self.window_size, C)
        return windows

    def window_reverse(self, windows, H, W):
        B = int(windows.shape[0] / (H * W / self.window_size / self.window_size))
        x = windows.view(B, H // self.window_size, W // self.window_size, self.window_size, self.window_size, -1)
        x = x.permute(0, 1, 3, 2, 4, 5).contiguous().view(B, H, W, -1)
        x = x.permute(0, 3, 1, 2)
        return x

    def forward(self, x):
        B, C, H, W = x.shape
        residual_1 = x
        x_norm = self.norm1(x.permute(0, 2, 3, 1).view(B, H * W, C)).view(B, H, W, C).permute(0, 3, 1, 2)
        windows = self.window_partition(x_norm)
        attn_windows, _ = self.attn(windows, windows, windows)
        x_attn = self.window_reverse(attn_windows, H, W)
        x = residual_1 + x_attn
        residual_2 = x
        x_norm2 = self.norm2(x.permute(0, 2, 3, 1).view(B, H * W, C)).view(B, H, W, C).permute(0, 3, 1, 2)
        x_mlp_input = x_norm2.permute(0, 2, 3, 1).view(B, H * W, C)
        x_mlp = self.mlp(x_mlp_input)
        x_mlp = x_mlp.view(B, H, W, C).permute(0, 3, 1, 2)
        x = residual_2 + x_mlp
        return x
    
class HybridGenerator(nn.Module):
    def __init__(self):
        super().__init__()
        self.conv1 = nn.Conv2d(3, 64, 9, padding=4)
        self.prelu = nn.PReLU()
        self.rcab_blocks = nn.Sequential(*[RCAB(64) for _ in range(6)])
        self.mid_conv = nn.Conv2d(64, 64, 3, padding=1)
        self.swin_blocks = nn.Sequential(*[
            SwinTransformerBlock(64, num_heads=4, window_size=8)
            for _ in range(4)
        ])
        self.upscale = nn.Sequential(
            nn.Conv2d(64, 256, 3, padding=1),
            nn.PixelShuffle(2),
            nn.PReLU()
        )
        self.final_conv = nn.Conv2d(64, 3, 9, padding=4)

    def forward(self, x):
        x = self.prelu(self.conv1(x))
        residual = x
        x = self.rcab_blocks(x)
        x = self.mid_conv(x) + residual
        x = self.swin_blocks(x)
        x = self.upscale(x)
        return torch.tanh(self.final_conv(x))

def denormalize(tensor):
    return (tensor.clamp(-1, 1) + 1) / 2

def preprocess_image(image_path, window_size=8):

    image = Image.open(image_path).convert('RGB')
    w, h = image.size
    
    new_w = w - (w % window_size)
    new_h = h - (h % window_size)
    
    if new_w == 0 or new_h == 0:
        print(f"    -> Imaginea '{os.path.basename(image_path)}' este prea mică ({w}x{h}) pentru procesare.")
        return None

    image = image.resize((new_w, new_h), Image.Resampling.BICUBIC)
    
    transform = transforms.Compose([
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5])
    ])
    
    return transform(image).unsqueeze(0)

def enhance_image(model, lr_tensor, device):
    model.eval()
    with torch.no_grad():
        lr_tensor = lr_tensor.to(device)
        sr_tensor = model(lr_tensor)
    return denormalize(sr_tensor.squeeze(0).cpu())

def run_enhancement_for_single_image(input_image_path):
    model_path = os.path.join(BASE_DIR, "checkpoint_epoch494.pth")

    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"Folosind dispozitivul: {device}")

    model = HybridGenerator().to(device)
    if not os.path.exists(model_path):
        print(f"EROARE: Fișierul modelului nu a fost găsit la calea: '{model_path}'")
        return
        
    try:
        checkpoint = torch.load(model_path, map_location=device)
        model.load_state_dict(checkpoint['generator'])      
        print("Modelul a fost încărcat cu succes.")
    except Exception as e:
        print(f"Eroare la încărcarea modelului: {e}")
        return

    lr_tensor = preprocess_image(input_image_path)

    if lr_tensor is not None:
        sr_tensor = enhance_image(model, lr_tensor, device)
        
        output_image = transforms.ToPILImage()(sr_tensor)
        output_image = cv2.cvtColor(np.array(output_image), cv2.COLOR_RGB2BGR)
        return output_image

@editphoto.route('/apply-effect', methods=['POST'])
def apply_effect():
    file = request.files['image']
    effects = json.loads(request.form['effect'])
    filename = os.path.join("temp", file.filename)
    os.makedirs("temp", exist_ok=True)
    file.save(filename)

    img = cv2.imread(filename)
    temp_path = filename

    target_img_path = None
    if 'target_image' in request.files:
        target_file = request.files['target_image']
        target_img_path = os.path.join("temp", "target_" + target_file.filename)
        target_file.save(target_img_path)
    img = cv2.imread(filename)
    temp_path = filename

    for effect in effects:
        if effect == "blur_background":
            img = backround_blur(temp_path)
        elif effect == "cartoon":
            img = cartoonize_classic(temp_path)
        elif effect == "sketch":
            img = pencil_sketch_effect(temp_path)
        elif effect == "drowing":
            img = drowing(temp_path)
        elif effect == "ascii":
            img = ascii_to_image(temp_path)
        elif effect == "oil_painting":
            img = oil_painting_realistic(temp_path)
        elif effect == "smooth_skin":
            img = smooth_skin_mtcnn(temp_path)
        elif effect == "apply_brightness_medium":
            img = apply_brightness_medium(img)
        elif effect == "apply_brightness_low":
            img = apply_brightness_low(img)
        elif effect == "apply_brightness_very_low": 
            img = apply_brightness_very_low(img) 
        elif effect == "apply_brightness_high":
            img = apply_brightness_high(img)
        elif effect == "reinhard_color_transfer":
            if target_img_path:
                img = reinhard_color_transfer(img, template_img_path=target_img_path)
            else:
                img = reinhard_color_transfer(img)
        elif effect == "neural_enhance":
            img = run_enhancement_for_single_image(temp_path)

        cv2.imwrite(temp_path, img)

    _, buffer = cv2.imencode('.jpg', img)
    return send_file(io.BytesIO(buffer), mimetype='image/jpeg')


