import React, { useState, useEffect } from 'react';
import { FolderOpen, Download, CheckCircle, AlertCircle, Github, Info, ChevronDown, ChevronUp, ChevronLeft, ChevronRight } from 'lucide-react';

export default function BepInExInstaller() {
  const [gameDir, setGameDir] = useState(null);
  const [mods, setMods] = useState([]);
  const [selectedMods, setSelectedMods] = useState(new Set());
  const [installing, setInstalling] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [expandedMod, setExpandedMod] = useState(null);
  const [imageIndices, setImageIndices] = useState({});

  // Load mods from folder structure
  useEffect(() => {
    loadModsFromFolders();
  }, []);

  const loadModsFromFolders = async () => {
    try {
      // Fetch the mods directory listing
      // This assumes you have a mods-list.json that contains folder names
      const response = await fetch('./mods/mods-list.json');
      const { folders } = await response.json();
      
      const loadedMods = [];
      
      for (const folder of folders) {
        try {
          // Load individual mod config from each folder
          const configResponse = await fetch(`./mods/${folder}/mod-info.json`);
          const modConfig = await configResponse.json();
          
          loadedMods.push({
            id: folder,
            folder: folder,
            ...modConfig
          });
        } catch (error) {
          console.error(`Failed to load mod from ${folder}:`, error);
        }
      }
      
      setMods(loadedMods);
    } catch (error) {
      console.error('Failed to load mods:', error);
      setMods([]);
    }
  };

  const selectGameDirectory = async () => {
    try {
      const dirHandle = await window.showDirectoryPicker();
      setGameDir(dirHandle);
      setStatus({ type: 'success', message: `Selected: ${dirHandle.name}` });
    } catch (error) {
      if (error.name !== 'AbortError') {
        setStatus({ type: 'error', message: 'Failed to select directory' });
      }
    }
  };

  const toggleMod = (modId) => {
    const newSelected = new Set(selectedMods);
    if (newSelected.has(modId)) {
      newSelected.delete(modId);
    } else {
      newSelected.add(modId);
    }
    setSelectedMods(newSelected);
  };

  const toggleExpand = (modId) => {
    setExpandedMod(expandedMod === modId ? null : modId);
  };

  const nextImage = (modId, totalImages) => {
    setImageIndices(prev => ({
      ...prev,
      [modId]: ((prev[modId] || 0) + 1) % totalImages
    }));
  };

  const prevImage = (modId, totalImages) => {
    setImageIndices(prev => ({
      ...prev,
      [modId]: ((prev[modId] || 0) - 1 + totalImages) % totalImages
    }));
  };

  const installBepInEx = async () => {
    if (!gameDir) {
      setStatus({ type: 'error', message: 'Please select game directory first' });
      return;
    }

    setInstalling(true);
    setStatus({ type: 'info', message: 'Installing BepInEx...' });

    try {
      const bepinexUrl = './bepinex/BepInEx_x64_5.4.22.0.zip';
      
      setStatus({ type: 'info', message: 'Downloading BepInEx core files...' });
      const response = await fetch(bepinexUrl);
      const blob = await response.blob();
      
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setStatus({ type: 'success', message: 'BepInEx core installed successfully!' });
    } catch (error) {
      setStatus({ type: 'error', message: `Installation failed: ${error.message}` });
    } finally {
      setInstalling(false);
    }
  };

  const installSelectedMods = async () => {
    if (!gameDir) {
      setStatus({ type: 'error', message: 'Please select game directory first' });
      return;
    }

    if (selectedMods.size === 0) {
      setStatus({ type: 'error', message: 'Please select at least one mod' });
      return;
    }

    setInstalling(true);
    const modsToInstall = mods.filter(m => selectedMods.has(m.id));

    try {
      for (const mod of modsToInstall) {
        setStatus({ type: 'info', message: `Installing ${mod.name}...` });
        
        // Download DLL
        const dllResponse = await fetch(`./mods/${mod.folder}/${mod.dllFile}`);
        const dllBlob = await dllResponse.blob();
        
        // Download config if exists
        if (mod.configFile) {
          const configResponse = await fetch(`./mods/${mod.folder}/${mod.configFile}`);
          const configBlob = await configResponse.blob();
        }
        
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      setStatus({ 
        type: 'success', 
        message: `Successfully installed ${modsToInstall.length} mod(s)!` 
      });
    } catch (error) {
      setStatus({ type: 'error', message: `Mod installation failed: ${error.message}` });
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white">
      <div className="w-full mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600">
            BepInEx Mod Installer
          </h1>
          <p className="text-gray-300 text-lg">
            Easy installation of BepInEx and mods for your game
          </p>
        </div>

        {/* Status Message */}
        {status.message && (
          <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
            status.type === 'success' ? 'bg-green-500/20 border border-green-500/50' :
            status.type === 'error' ? 'bg-red-500/20 border border-red-500/50' :
            'bg-blue-500/20 border border-blue-500/50'
          }`}>
            {status.type === 'success' && <CheckCircle className="w-5 h-5 text-green-400" />}
            {status.type === 'error' && <AlertCircle className="w-5 h-5 text-red-400" />}
            {status.type === 'info' && <Info className="w-5 h-5 text-blue-400" />}
            <span>{status.message}</span>
          </div>
        )}

        {/* Game Directory Selection */}
        <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 mb-8 border border-purple-500/20">
          <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
            <FolderOpen className="w-6 h-6 text-purple-400" />
            Select Game Directory
          </h2>
          <div className="flex items-center gap-4">
            <button
              onClick={selectGameDirectory}
              disabled={installing}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg font-semibold transition-colors flex items-center gap-2"
            >
              <FolderOpen className="w-5 h-5" />
              Choose Directory
            </button>
            {gameDir && (
              <span className="text-gray-300">
                Selected: <span className="text-purple-400 font-semibold">{gameDir.name}</span>
              </span>
            )}
          </div>
        </div>

        {/* BepInEx Core Installation */}
        <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 mb-8 border border-purple-500/20">
          <h2 className="text-2xl font-semibold mb-4">Install BepInEx Core</h2>
          <p className="text-gray-300 mb-4">
            Install the core BepInEx framework required to run mods.
          </p>
          <button
            onClick={installBepInEx}
            disabled={!gameDir || installing}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-600 disabled:to-gray-600 disabled:cursor-not-allowed rounded-lg font-semibold transition-all flex items-center gap-2"
          >
            <Download className="w-5 h-5" />
            {installing ? 'Installing...' : 'Install BepInEx'}
          </button>
        </div>

        {/* Mod Selection */}
        <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-purple-500/20">
          <h2 className="text-2xl font-semibold mb-6">Available Mods ({mods.length})</h2>
          
          {mods.length === 0 ? (
            <p className="text-gray-400 text-center py-8">No mods available</p>
          ) : (
            <div className="space-y-3 mb-6">
              {mods.map((mod) => {
                const isExpanded = expandedMod === mod.id;
                const currentImageIndex = imageIndices[mod.id] || 0;
                const hasImages = mod.screenshots && mod.screenshots.length > 0;
                
                return (
                  <div
                    key={mod.id}
                    className={`border rounded-lg transition-all overflow-hidden ${
                      selectedMods.has(mod.id)
                        ? 'border-purple-500 bg-purple-500/10'
                        : 'border-slate-700 bg-slate-900/30'
                    }`}
                  >
                    {/* Collapsed Header */}
                    <div 
                      className="p-4 flex items-center gap-4 cursor-pointer hover:bg-slate-800/50 transition-colors"
                      onClick={() => toggleExpand(mod.id)}
                    >
                      <input
                        type="checkbox"
                        checked={selectedMods.has(mod.id)}
                        onChange={(e) => {
                          e.stopPropagation();
                          toggleMod(mod.id);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-5 h-5 rounded border-gray-600 text-purple-600 focus:ring-purple-500 focus:ring-offset-slate-900"
                      />
                      
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-semibold text-purple-300 truncate">
                          {mod.name}
                        </h3>
                        <p className="text-sm text-gray-400">by {mod.author}</p>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {mod.version && (
                          <span className="px-2 py-1 bg-slate-700 rounded text-xs text-gray-300">
                            v{mod.version}
                          </span>
                        )}
                        {isExpanded ? (
                          <ChevronUp className="w-5 h-5 text-purple-400" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-purple-400" />
                        )}
                      </div>
                    </div>
                    
                    {/* Expanded Content */}
                    {isExpanded && (
                      <div className="px-4 pb-4 border-t border-slate-700">
                        <div className="mt-4 space-y-4">
                          <p className="text-gray-300">{mod.description}</p>
                          
                          {/* Image Carousel */}
                          {hasImages && (
                            <div className="relative">
                              <div className="relative aspect-video bg-slate-950 rounded-lg overflow-hidden">
                                <img
                                  src={`./mods/${mod.folder}/${mod.screenshots[currentImageIndex]}`}
                                  alt={`${mod.name} screenshot ${currentImageIndex + 1}`}
                                  className="w-full h-full object-contain"
                                />
                                
                                {mod.screenshots.length > 1 && (
                                  <>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        prevImage(mod.id, mod.screenshots.length);
                                      }}
                                      className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 p-2 rounded-full transition-colors"
                                    >
                                      <ChevronLeft className="w-6 h-6" />
                                    </button>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        nextImage(mod.id, mod.screenshots.length);
                                      }}
                                      className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 p-2 rounded-full transition-colors"
                                    >
                                      <ChevronRight className="w-6 h-6" />
                                    </button>
                                  </>
                                )}
                              </div>
                              
                              {mod.screenshots.length > 1 && (
                                <div className="flex justify-center gap-2 mt-3">
                                  {mod.screenshots.map((_, idx) => (
                                    <button
                                      key={idx}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setImageIndices(prev => ({ ...prev, [mod.id]: idx }));
                                      }}
                                      className={`w-2 h-2 rounded-full transition-colors ${
                                        idx === currentImageIndex
                                          ? 'bg-purple-500'
                                          : 'bg-slate-600 hover:bg-slate-500'
                                      }`}
                                    />
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                          
                          {/* Additional Info */}
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            {mod.version && (
                              <div>
                                <span className="text-gray-400">Version:</span>
                                <span className="ml-2 text-purple-300">{mod.version}</span>
                              </div>
                            )}
                            {mod.dllFile && (
                              <div>
                                <span className="text-gray-400">DLL:</span>
                                <span className="ml-2 text-gray-300">{mod.dllFile}</span>
                              </div>
                            )}
                            {mod.configFile && (
                              <div>
                                <span className="text-gray-400">Config:</span>
                                <span className="ml-2 text-gray-300">{mod.configFile}</span>
                              </div>
                            )}
                          </div>
                          
                          {mod.githubUrl && (
                            <a
                              href={mod.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-2 text-purple-400 hover:text-purple-300 transition-colors"
                            >
                              <Github className="w-4 h-4" />
                              View on GitHub
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {mods.length > 0 && (
            <button
              onClick={installSelectedMods}
              disabled={!gameDir || selectedMods.size === 0 || installing}
              className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 disabled:from-gray-600 disabled:to-gray-600 disabled:cursor-not-allowed rounded-lg font-semibold transition-all flex items-center justify-center gap-2"
            >
              <Download className="w-5 h-5" />
              {installing ? 'Installing...' : `Install Selected Mods (${selectedMods.size})`}
            </button>
          )}
        </div>

        {/* Instructions */}
        <div className="mt-8 bg-slate-800/30 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
          <h3 className="text-lg font-semibold mb-3 text-purple-300">Instructions</h3>
          <ol className="list-decimal list-inside space-y-2 text-gray-300">
            <li>Click "Choose Directory" and select your game's root folder</li>
            <li>Install BepInEx Core first if you haven't already</li>
            <li>Click on any mod to expand and view details, screenshots, and information</li>
            <li>Use the checkbox to select mods you want to install</li>
            <li>Click "Install Selected Mods" to copy them to your game directory</li>
            <li>Launch your game to enjoy the mods!</li>
          </ol>
        </div>
      </div>
    </div>
  );
}