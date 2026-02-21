import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Folder, Plus, X, Download, Trash2, Image as ImageIcon } from 'lucide-react';
import { Pack, Sticker } from '../constants';
import JSZip from 'jszip';

interface PacksManagerProps {
  packs: Pack[];
  stickers: Sticker[];
  onCreatePack: (name: string, coverImageId?: string) => void;
  onDeletePack: (id: string) => void;
  onRemoveFromPack: (packId: string, stickerId: string) => void;
}

export function PacksManager({ packs, stickers, onCreatePack, onDeletePack, onRemoveFromPack }: PacksManagerProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [newPackName, setNewPackName] = useState('');
  const [selectedPack, setSelectedPack] = useState<Pack | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPackName.trim()) {
      onCreatePack(newPackName, undefined);
      setNewPackName('');
      setIsCreating(false);
    }
  };

  const handleDownloadPack = async (pack: Pack) => {
    if (!pack.items || pack.items.length === 0) return;

    const zip = new JSZip();
    const folder = zip.folder(pack.name) || zip;

    for (const item of pack.items) {
      try {
        const response = await fetch(item.imageUrl);
        const blob = await response.blob();
        const filename = `${item.name || 'sticker'}-${item.id}.png`;
        folder.file(filename, blob);
      } catch (err) {
        console.error("Failed to add file to zip", err);
      }
    }

    const content = await zip.generateAsync({ type: "blob" });
    const url = window.URL.createObjectURL(content);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pack.name}.zip`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">
          Pek Stiker
        </h2>
        <button
          onClick={() => setIsCreating(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Pek Baru
        </button>
      </div>

      {/* Create Pack Modal/Inline Form */}
      <AnimatePresence>
        {isCreating && (
          <motion.form
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            onSubmit={handleCreate}
            className="bg-white/5 p-4 rounded-xl border border-white/10 flex gap-4 items-center overflow-hidden"
          >
            <input
              type="text"
              value={newPackName}
              onChange={(e) => setNewPackName(e.target.value)}
              placeholder="Nama Pek (Contoh: Kucing Luar Angkasa)"
              className="flex-1 bg-black/20 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-purple-500 outline-none"
              autoFocus
            />
            <button
              type="submit"
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-white font-medium text-sm"
            >
              Buat
            </button>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="p-2 hover:bg-white/10 rounded-lg text-gray-400"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Packs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {packs.map((pack) => (
          <motion.div
            key={pack.id}
            layout
            className="glass-panel rounded-xl overflow-hidden group hover:border-purple-500/30 transition-all"
          >
            <div className="p-4 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Folder className="w-5 h-5 text-purple-400" />
                <h3 className="font-medium text-white">{pack.name}</h3>
              </div>
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => handleDownloadPack(pack)}
                  className="p-1.5 hover:bg-white/10 rounded-md text-gray-300"
                  title="Unduh Pek"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onDeletePack(pack.id)}
                  className="p-1.5 hover:bg-red-500/20 rounded-md text-red-400"
                  title="Hapus Pek"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            
            <div className="p-4 min-h-[120px]">
              {pack.items && pack.items.length > 0 ? (
                <div className="grid grid-cols-4 gap-2">
                  {pack.items.slice(0, 4).map((item) => (
                    <div key={item.id} className="aspect-square rounded-md bg-black/20 p-1 relative group/item">
                       <img src={item.imageUrl} alt="" className="w-full h-full object-contain" />
                       <button 
                         onClick={() => onRemoveFromPack(pack.id, item.id)}
                         className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover/item:opacity-100 transition-opacity"
                       >
                         <X className="w-3 h-3" />
                       </button>
                    </div>
                  ))}
                  {pack.items.length > 4 && (
                    <div className="aspect-square rounded-md bg-white/5 flex items-center justify-center text-xs text-gray-400">
                      +{pack.items.length - 4}
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-gray-500 text-sm">
                  <ImageIcon className="w-8 h-8 mb-2 opacity-20" />
                  Pek Kosong
                </div>
              )}
            </div>
            <div className="px-4 py-2 bg-black/20 text-xs text-gray-500 flex justify-between">
              <span>{pack.itemCount} stiker</span>
              <span>{new Date(pack.createdAt).toLocaleDateString('id-ID')}</span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
