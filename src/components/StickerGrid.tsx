import { useState } from 'react';
import { motion } from 'motion/react';
import { Download, Heart, Trash2, Plus, Eye, FolderPlus } from 'lucide-react';
import { Sticker } from '../constants';
import { cn } from '../lib/utils';
import JSZip from 'jszip';

interface StickerGridProps {
  stickers: Sticker[];
  onDelete: (id: string) => void;
  onAddToPack: (sticker: Sticker) => void;
}

export function StickerGrid({ stickers, onDelete, onAddToPack }: StickerGridProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const handleDownload = async (sticker: Sticker) => {
    try {
      const response = await fetch(sticker.imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${sticker.name || 'sticker'}-${sticker.id}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download failed:', error);
    }
  };

  if (stickers.length === 0) {
    return (
      <div className="text-center py-20 opacity-50">
        <div className="text-6xl mb-4">🎨</div>
        <h3 className="text-xl font-medium text-white">Belum ada stiker</h3>
        <p className="text-gray-400">Buat karya pertamamu di atas!</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
      {stickers.map((sticker) => (
        <motion.div
          key={sticker.id}
          layout
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="group relative aspect-square rounded-2xl bg-white/5 border border-white/10 overflow-hidden hover:border-purple-500/50 transition-all"
          onMouseEnter={() => setHoveredId(sticker.id)}
          onMouseLeave={() => setHoveredId(null)}
        >
          {/* Transparent Background Pattern */}
          <div className="absolute inset-0 opacity-20" 
               style={{ 
                 backgroundImage: 'linear-gradient(45deg, #808080 25%, transparent 25%), linear-gradient(-45deg, #808080 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #808080 75%), linear-gradient(-45deg, transparent 75%, #808080 75%)',
                 backgroundSize: '20px 20px',
                 backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px'
               }} 
          />
          
          <img 
            src={sticker.imageUrl} 
            alt={sticker.prompt} 
            className="w-full h-full object-contain p-4 relative z-10 transition-transform duration-300 group-hover:scale-110"
          />

          {/* Overlay Actions */}
          <div className={cn(
            "absolute inset-0 bg-black/60 backdrop-blur-sm z-20 flex flex-col items-center justify-center gap-3 transition-opacity duration-200",
            hoveredId === sticker.id ? "opacity-100" : "opacity-0"
          )}>
            <div className="flex gap-2">
              <button 
                onClick={() => handleDownload(sticker)}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                title="Unduh"
              >
                <Download className="w-5 h-5" />
              </button>
              <button 
                onClick={() => onAddToPack(sticker)}
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                title="Tambah ke Pek"
              >
                <FolderPlus className="w-5 h-5" />
              </button>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => onDelete(sticker.id)}
                className="p-2 rounded-full bg-red-500/20 hover:bg-red-500/40 text-red-400 transition-colors"
                title="Hapus"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
            {sticker.name && (
              <span className="absolute bottom-3 text-xs font-medium text-white/80 px-2 text-center">
                {sticker.name}
              </span>
            )}
          </div>
        </motion.div>
      ))}
    </div>
  );
}
