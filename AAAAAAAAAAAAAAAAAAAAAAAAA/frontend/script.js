const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const cameraBtn = document.getElementById('camera-btn');
const uploadBtn = document.getElementById('upload-btn');
const fileInput = document.getElementById('file-input');
const uploadedImg = document.getElementById('uploaded-img');
const placeholder = document.getElementById('placeholder');
const resultDiv = document.getElementById('result');

const BACKEND_URL = 'http://localhost:8000/predict';
let stream = null;
let cameraActive = false;

async function sendToBackend(blob) {
    resultDiv.innerHTML = '<p>⏳ Processing...</p>';
    const formData = new FormData();
    formData.append('file', blob, 'waste.jpg');
    try {
        const res = await fetch(BACKEND_URL, { method: 'POST', body: formData });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        resultDiv.innerHTML = `<p>✅ Predicted Waste: <strong style="font-size:2rem;">${data.class}</strong></p>`;
    } catch (err) {
        resultDiv.innerHTML = `<p class="error">❌ Backend error: ${err.message}<br>Is the backend running?</p>`;
    }
}

async function startCamera() {
    if (cameraActive) return;
    try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = stream;
        video.style.display = 'block';
        uploadedImg.style.display = 'none';
        placeholder.style.display = 'none';
        cameraActive = true;
        cameraBtn.textContent = '📸 Capture Photo';
        cameraBtn.onclick = captureFromCamera;
    } catch (err) {
        resultDiv.innerHTML = `<p class="error">Camera error: ${err.message}</p>`;
    }
}

function stopCamera() {
    if (stream) stream.getTracks().forEach(track => track.stop());
    video.style.display = 'none';
    cameraActive = false;
    cameraBtn.textContent = '📷 Take Photo';
    cameraBtn.onclick = startCamera;
}

async function captureFromCamera() {
    if (!cameraActive || !video.videoWidth) {
        resultDiv.innerHTML = '<p class="error">Camera not ready.</p>';
        return;
    }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    canvas.toBlob(blob => {
        if (blob) {
            sendToBackend(blob);
            const url = URL.createObjectURL(blob);
            uploadedImg.src = url;
            uploadedImg.style.display = 'block';
            video.style.display = 'none';
            placeholder.style.display = 'none';
        }
        stopCamera();
    }, 'image/jpeg', 0.9);
}

uploadBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
        uploadedImg.src = ev.target.result;
        uploadedImg.style.display = 'block';
        video.style.display = 'none';
        placeholder.style.display = 'none';
        if (cameraActive) stopCamera();
    };
    reader.readAsDataURL(file);
    sendToBackend(file);
});

stopCamera();