const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('launcher', {
  do: (name, ...args) => ipcRenderer.invoke('do', name, ...args),
  on: (channel, f) => { if (channel === 'state' || channel === 'popup') ipcRenderer.on(channel, (_, value) => f(value)); },
});
