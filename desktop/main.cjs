const { app, BrowserWindow, shell } = require('electron');

const startUrl = process.env.SPORTPRO_APP_URL || 'https://sportpro-universe.vercel.app/';
const appOrigin = new URL(startUrl).origin;

app.setName('SPORTPRO UNIVERSE');
app.setAppUserModelId('com.sportpro.universe.desktop');

function parseUrl(rawUrl) {
  try {
    return new URL(rawUrl);
  } catch {
    return null;
  }
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 360,
    minHeight: 620,
    show: false,
    backgroundColor: '#020617',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  window.once('ready-to-show', () => window.show());
  window.webContents.setWindowOpenHandler(({ url }) => {
    const target = parseUrl(url);
    if (target?.origin === appOrigin) return { action: 'allow' };
    if (target && ['https:', 'http:'].includes(target.protocol)) void shell.openExternal(target.href);
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    const target = parseUrl(url);
    if (target?.origin === appOrigin) return;
    event.preventDefault();
    if (target && ['https:', 'http:'].includes(target.protocol)) void shell.openExternal(target.href);
  });
  window.webContents.session.setPermissionRequestHandler((webContents, permission, callback) => {
    const current = parseUrl(webContents.getURL());
    const allowed = current?.origin === appOrigin && ['media', 'notifications', 'geolocation'].includes(permission);
    callback(Boolean(allowed));
  });

  void window.loadURL(startUrl);
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
