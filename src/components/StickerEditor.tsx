import React, { useState, useRef, useEffect } from 'react';
import { Rnd } from 'react-rnd';
import html2canvas from 'html2canvas';
import { Sticker } from '../constants';
import { Loader2, Save, Eraser, Smile, Upload, X, RotateCcw, Image as ImageIcon } from 'lucide-react';
import EmojiPicker, { EmojiClickData, Theme } from 'emoji-picker-react';
import { cn } from '../lib/utils';

interface StickerEditorProps {
  stickers: Sticker[];
  onSave: (sticker: any) => Promise<void>;
}

interface EditorElement {
  id: string;
  type: 'emoji';
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

export function StickerEditor({ stickers, onSave }: StickerEditorProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [elements, setElements] = useState<EditorElement[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setElements([]);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSelectFromGallery = (imageUrl: string) => {
    setSelectedImage(imageUrl);
    setElements([]);
    setShowGallery(false);
  };

  const handleRemoveBackground = async () => {
    if (!selectedImage) return;
    setIsProcessing(true);
    try {
      const res = await fetch('/api/edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: selectedImage,
          prompt: "Remove the background from this image and make it transparent. Keep the main subject intact and high quality."
        }),
      });

      if (!res.ok) throw new Error('Failed to remove background');
      
      const data = await res.json();
      setSelectedImage(data.imageUrl);
    } catch (error) {
      console.error('Error:', error);
      alert('Gagal menghapus background. Coba lagi.');
    } finally {
      setIsProcessing(false);
    }
  };

  const addEmoji = (emojiData: EmojiClickData) => {
    const newElement: EditorElement = {
      id: Date.now().toString(),
      type: 'emoji',
      content: emojiData.emoji,
      x: 100,
      y: 100,
      width: 64,
      height: 64,
      rotation: 0,
    };
    setElements([...elements, newElement]);
    setShowEmojiPicker(false);
  };

  const removeElement = (id: string) => {
    setElements(elements.filter(el => el.id !== id));
  };

  const handleSave = async () => {
    if (!editorRef.current || !selectedImage) return;
    setIsProcessing(true);

    try {
      // Use html2canvas to capture the editor area
      const canvas = await html2canvas(editorRef.current, {
        backgroundColor: null, // Transparent background
        scale: 2, // Higher quality
        useCORS: true, // Allow loading cross-origin images
        logging: false,
      });

      const finalImage = canvas.toDataURL('image/png');
      
      await onSave({
        prompt: 'Edited Sticker',
        style: 'custom',
        imageUrl: finalImage,
        name: `Edited Sticker ${new Date().toLocaleTimeString()}`,
        createdAt: Date.now(),
      });

      alert('Stiker berhasil disimpan!');
      // Reset or stay? Let's stay for now.
    } catch (error) {
      console.error('Save error:', error);
      alert('Gagal menyimpan stiker.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Toolbar */}
      <div className="glass-panel p-4 rounded-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-medium transition-colors"
          >
            <Upload className="w-4 h-4" />
            Unggah
          </button>
          <button
            onClick={() => setShowGallery(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-medium transition-colors"
          >
            <ImageIcon className="w-4 h-4" />
            Pilih dari Galeri
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRemoveBackground}
            disabled={!selectedImage || isProcessing}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
          >
            {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eraser className="w-4 h-4" />}
            Hapus Background
          </button>
          
          <div className="relative">
            <button
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              disabled={!selectedImage}
              className="flex items-center gap-2 px-4 py-2 bg-yellow-600/20 hover:bg-yellow-600/40 text-yellow-300 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
            >
              <Smile className="w-4 h-4" />
              Tambah Emoji
            </button>
            {showEmojiPicker && (
              <div className="absolute top-full right-0 mt-2 z-50">
                <EmojiPicker onEmojiClick={addEmoji} theme={Theme.DARK} />
              </div>
            )}
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={!selectedImage || isProcessing}
          className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white rounded-lg text-sm font-bold shadow-lg transition-all disabled:opacity-50"
        >
          {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Simpan
        </button>
      </div>

      {/* Editor Area */}
      <div className="relative w-full h-[600px] bg-[#1e293b] rounded-2xl border border-white/10 overflow-hidden flex items-center justify-center">
        {/* Checkerboard background for transparency */}
        <div className="absolute inset-0 opacity-20 pointer-events-none" 
             style={{ 
               backgroundImage: 'linear-gradient(45deg, #808080 25%, transparent 25%), linear-gradient(-45deg, #808080 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #808080 75%), linear-gradient(-45deg, transparent 75%, #808080 75%)',
               backgroundSize: '20px 20px',
               backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px'
             }} 
        />

        {selectedImage ? (
          <div 
            ref={editorRef}
            className="relative w-full h-full flex items-center justify-center"
          >
            <img 
              src={selectedImage} 
              alt="Work in progress" 
              className="max-w-full max-h-full object-contain pointer-events-none select-none"
              crossOrigin="anonymous"
            />
            
            {elements.map((el) => (
              <Rnd
                key={el.id}
                default={{
                  x: el.x,
                  y: el.y,
                  width: el.width,
                  height: el.height,
                }}
                bounds="parent"
                className="group border-2 border-transparent hover:border-purple-500/50 rounded-lg"
              >
                <div className="w-full h-full flex items-center justify-center text-4xl relative">
                  {el.content}
                  <button
                    onClick={() => removeElement(el.id)}
                    className="absolute -top-3 -right-3 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    onMouseDown={(e) => e.stopPropagation()} // Prevent drag start
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </Rnd>
            ))}
          </div>
        ) : (
          <div className="text-center text-gray-500">
            <ImageIcon className="w-16 h-16 mx-auto mb-4 opacity-20" />
            <p>Pilih gambar atau unggah untuk mulai mengedit</p>
          </div>
        )}
      </div>

      {/* Gallery Modal */}
      {showGallery && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-8">
          <div className="bg-[#1e293b] rounded-2xl p-6 w-full max-w-4xl border border-white/10 shadow-2xl max-h-[80vh] flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-white">Pilih dari Galeri</h3>
              <button onClick={() => setShowGallery(false)} className="text-gray-400 hover:text-white">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="grid grid-cols-4 md:grid-cols-5 gap-4 overflow-y-auto p-2">
              {stickers.map((sticker) => (
                <button
                  key={sticker.id}
                  onClick={() => handleSelectFromGallery(sticker.imageUrl)}
                  className="aspect-square rounded-xl bg-black/20 p-2 hover:bg-white/10 border border-transparent hover:border-purple-500 transition-all"
                >
                  <img src={sticker.imageUrl} alt={sticker.name} className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
