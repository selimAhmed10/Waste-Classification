import io
import pickle
import numpy as np
from PIL import Image
from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
import tensornetwork as tn
import warnings

# Suppress scikit-learn version warnings (optional)
warnings.filterwarnings("ignore", category=UserWarning)

# ========== MUST define the OTRFeatureExtractor class exactly as in training ==========
class OTRFeatureExtractor:
    def __init__(self, nodes):
        self.nodes = nodes
    def transform(self, X):
        # X shape: (n_samples, height, width, channels) -> (batch, 256, 256, 3)
        n_samples = X.shape[0]
        # Contract with nodes[1], nodes[2], nodes[3] as in training
        features = tn.ncon([X, self.nodes[1], self.nodes[2], self.nodes[3]],
                           [[-1, 1, 2, 3], [-2, 1, 4], [4, 2, 5], [5, 3, -3]])
        return features.reshape(n_samples, -1)
# ====================================================================================

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load models
with open("model.pkl", "rb") as f:
    model = pickle.load(f)
with open("scaler.pkl", "rb") as f:
    scaler = pickle.load(f)
with open("otr.pkl", "rb") as f:
    otr = pickle.load(f)
with open("class_names.pkl", "rb") as f:
    class_names = pickle.load(f)

print("✅ Backend ready")
print(f"Classes: {class_names}")

def preprocess_image(image_bytes: bytes) -> np.ndarray:
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img = img.resize((256, 256))
    img_array = np.array(img, dtype=np.float32)
    return np.expand_dims(img_array, axis=0)  # add batch dimension

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    img_batch = preprocess_image(await file.read())
    features = otr.transform(img_batch)
    features_scaled = scaler.transform(features)
    pred_idx = model.predict(features_scaled)[0]
    class_name = class_names[pred_idx]
    return {"prediction": int(pred_idx), "class": class_name}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)