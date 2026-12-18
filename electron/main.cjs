const { app, BrowserWindow, shell } = require('electron');
const path = require('path');

const PROD_URL = 'https://ortakduellodersfront-production.up.railway.app';

let splashWindow;
let mainWindow;

function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 360,
    height: 360,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    resizable: false,
    center: true,
    skipTaskbar: false,
    icon: path.join(__dirname, '../public/icon.ico')
  });

  splashWindow.loadFile(path.join(__dirname, 'splash.html'));
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    show: false,
    title: 'Lumen',
    backgroundColor: '#0b0d12',
    icon: path.join(__dirname, '../public/icon.ico'),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // Web uygulamasını doğrudan canlı Railway üzerinden aç (file:// kaynaklı boş ekran & path sorunlarını sıfırlar)
  mainWindow.loadURL(PROD_URL).catch(() => {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  const startTime = Date.now();
  const minSplashMs = 2400;

  mainWindow.once('ready-to-show', () => {
    const elapsed = Date.now() - startTime;
    const wait = Math.max(0, minSplashMs - elapsed);

    setTimeout(() => {
      if (splashWindow && !splashWindow.isDestroyed()) {
        splashWindow.close();
        splashWindow = null;
      }
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.show();
        mainWindow.focus();
      }
    }, wait);
  });
}

app.whenReady().then(() => {
  createSplashWindow();
  createMainWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createSplashWindow();
    createMainWindow();
  }
});
