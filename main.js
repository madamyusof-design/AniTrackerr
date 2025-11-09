const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let mainWindow = null;
let watchlistWindow = null;

function createSearchWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  mainWindow.loadFile('search.html');

  mainWindow.on('closed', () => { mainWindow = null; });
}

function createDetailsWindow(animeId) {
  // show immediately so user sees a window with "Loading..." text
  const detailsWindow = new BrowserWindow({
    width: 600,
    height: 800,
    show: true,
    parent: BrowserWindow.getFocusedWindow() || mainWindow,
    modal: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  detailsWindow.loadFile('info.html');

  // Send ID as soon as renderer DOM is ready so fetch starts right away
  detailsWindow.webContents.once('dom-ready', () => {
    detailsWindow.webContents.send('anime-details-id', animeId);
  });

  detailsWindow.on('closed', () => {
    // nothing else to keep
  });

  return detailsWindow;
}

function createWatchlistWindow() {
  if (watchlistWindow) {
    if (watchlistWindow.isMinimized()) watchlistWindow.restore();
    watchlistWindow.focus();
    return;
  }

  watchlistWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  watchlistWindow.loadFile('watchlist.html');

  watchlistWindow.on('closed', () => { watchlistWindow = null; });
}

// IPC handlers
ipcMain.on('open-details-window', (event, animeId) => {
  createDetailsWindow(animeId);
});

ipcMain.on('open-watchlist-window', () => {
  createWatchlistWindow();
});

app.whenReady().then(createSearchWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createSearchWindow();
});
