const { app, BrowserWindow } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

let mainWindow;
let backendProcess = null;

const BACKEND_SCRIPT = path.join(__dirname, '..', 'backend', 'main.py');

function startBackend() {
    if (!fs.existsSync(BACKEND_SCRIPT)) {
        console.warn('Backend not found:', BACKEND_SCRIPT);
        return;
    }
    console.log('Starting backend...');
    backendProcess = spawn('python', [BACKEND_SCRIPT], { stdio: 'pipe' });
    backendProcess.stdout.on('data', (d) => console.log(`[backend] ${d}`));
    backendProcess.stderr.on('data', (d) => console.error(`[backend error] ${d}`));
}

function stopBackend() {
    if (backendProcess && !backendProcess.killed) backendProcess.kill();
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 850,
        height: 750,
        webPreferences: { nodeIntegration: false, contextIsolation: true }
    });
    mainWindow.loadFile(path.join(__dirname, '..', 'frontend', 'index.html'));
    mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(() => {
    startBackend();
    createWindow();
    app.on('activate', () => { if (mainWindow === null) createWindow(); });
});

app.on('window-all-closed', () => {
    stopBackend();
    if (process.platform !== 'darwin') app.quit();
});
app.on('will-quit', stopBackend);