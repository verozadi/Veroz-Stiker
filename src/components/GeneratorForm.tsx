import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Upload, X, Wand2, Image as ImageIcon, Sparkles, Loader2, Smile } from 'lucide-react';
import EmojiPicker, { EmojiClickData, Theme } from 'emoji-picker-react';
import { STICKER_STYLES, SUGGESTION_PILLS } from '../constants';
import { cn } from '../lib/utils';

interface GeneratorFormProps {
  onGenerate: (data: any) => Promise<void>;
  isGenerating: boolean;
}

export function GeneratorForm({ onGenerate, isGenerating }: GeneratorFormProps) {
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState(STICKER_STYLES[0].id);
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [emojis, setEmojis] = useState<string[]>([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [transparent, setTransparent] = useState(true);
  const [referenceImage, setReferenceImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
        setShowEmojiPicker(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [emojiPickerRef]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setReferenceImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const onEmojiClick = (emojiData: EmojiClickData) => {
    setEmojis((prev) => [...prev, emojiData.emoji]);
  };

  const removeEmoji = (indexToRemove: number) => {
    setEmojis((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt && !referenceImage) return;
    
    onGenerate({
      prompt,
      style: selectedStyle,
      name,
      text,
      emoji: emojis.join(''),
      transparent,
      referenceImage
    });
  };

  return (
    <div className="glass-panel rounded-2xl p-6 w-full max-w-4xl mx-auto shadow-xl">
      <form onSubmit={handleSubmit} className="space-y-8">
        
        {/* Main Prompt Section */}
        <div className="space-y-4">
          <label className="block text-sm font-medium text-gray-300 uppercase tracking-wider">
            Deskripsikan Stiker Kamu
          </label>
          <div className="relative">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Contoh: Kucing lucu pakai topi astronot melayang di angkasa..."
              className="w-full h-32 bg-slate-900/50 border border-white/10 rounded-xl p-4 text-white placeholder-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all resize-none"
            />
            <div className="absolute bottom-3 right-3">
              <Sparkles className="w-5 h-5 text-purple-400 opacity-50" />
            </div>
          </div>
          
          {/* Suggestions */}
          <div className="flex flex-wrap gap-2">
            {SUGGESTION_PILLS.map((pill) => (
              <button
                key={pill}
                type="button"
                onClick={() => setPrompt(pill)}
                className="px-3 py-1 text-xs rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-colors text-gray-300"
              >
                {pill}
              </button>
            ))}
          </div>
        </div>

        {/* Style Selection */}
        <div className="space-y-4">
          <label className="block text-sm font-medium text-gray-300 uppercase tracking-wider">
            Pilih Gaya
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {STICKER_STYLES.map((style) => (
              <button
                key={style.id}
                type="button"
                onClick={() => setSelectedStyle(style.id)}
                className={cn(
                  "relative group p-3 rounded-xl border transition-all duration-200 flex flex-col items-center gap-2",
                  selectedStyle === style.id
                    ? "bg-white/10 border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.3)]"
                    : "bg-slate-900/30 border-white/5 hover:bg-white/5 hover:border-white/20"
                )}
              >
                <div className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center text-xl bg-gradient-to-br",
                  style.color
                )}>
                  {style.icon}
                </div>
                <span className="text-xs font-medium text-gray-300">{style.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Details & Upload Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Left: Details */}
          <div className="space-y-6">
            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-300 uppercase tracking-wider">
                Detail Stiker
              </label>
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama Stiker"
                  className="bg-slate-900/50 border border-white/10 rounded-lg p-3 text-sm text-white focus:ring-2 focus:ring-purple-500 outline-none"
                />
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Teks/Kata (Opsional)"
                  className="bg-slate-900/50 border border-white/10 rounded-lg p-3 text-sm text-white focus:ring-2 focus:ring-purple-500 outline-none"
                />
              </div>

              {/* Emoji Picker */}
              <div className="relative" ref={emojiPickerRef}>
                <div 
                  className="w-full bg-slate-900/50 border border-white/10 rounded-lg p-3 text-sm text-white focus-within:ring-2 focus-within:ring-purple-500 outline-none min-h-[46px] flex items-center gap-2 cursor-text"
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                >
                  {emojis.length === 0 && <span className="text-gray-500">Pilih Emoji (Opsional)</span>}
                  {emojis.map((e, i) => (
                    <span key={i} className="bg-white/10 px-1.5 py-0.5 rounded flex items-center gap-1">
                      {e}
                      <button 
                        type="button"
                        onClick={(ev) => { ev.stopPropagation(); removeEmoji(i); }}
                        className="hover:text-red-400"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  <Smile className="w-4 h-4 text-gray-400 ml-auto" />
                </div>
                
                {showEmojiPicker && (
                  <div className="absolute top-full left-0 mt-2 z-50 shadow-2xl rounded-xl overflow-hidden">
                    <EmojiPicker 
                      onEmojiClick={onEmojiClick}
                      theme={Theme.DARK}
                      searchDisabled={false}
                      width={320}
                      height={400}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Toggle */}
            <div className="flex items-center justify-between bg-slate-900/30 p-4 rounded-xl border border-white/5">
              <span className="text-sm font-medium text-gray-300">Latar Belakang Transparan</span>
              <button
                type="button"
                onClick={() => setTransparent(!transparent)}
                className={cn(
                  "w-12 h-6 rounded-full transition-colors relative",
                  transparent ? "bg-purple-500" : "bg-slate-700"
                )}
              >
                <div className={cn(
                  "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                  transparent ? "left-7" : "left-1"
                )} />
              </button>
            </div>
          </div>

          {/* Right: Image Upload */}
          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-300 uppercase tracking-wider">
              Gambar Referensi (Opsional)
            </label>
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-white/10 rounded-xl h-48 flex flex-col items-center justify-center cursor-pointer hover:border-purple-500/50 hover:bg-white/5 transition-all relative overflow-hidden group"
            >
              {referenceImage ? (
                <>
                  <img src={referenceImage} alt="Reference" className="w-full h-full object-cover opacity-60 group-hover:opacity-40 transition-opacity" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="bg-black/50 p-2 rounded-full backdrop-blur-sm">
                      <ImageIcon className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setReferenceImage(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="absolute top-2 right-2 p-1 bg-red-500/80 rounded-full hover:bg-red-500 transition-colors"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </>
              ) : (
                <div className="text-center p-4">
                  <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-3">
                    <Upload className="w-6 h-6 text-purple-400" />
                  </div>
                  <p className="text-sm text-gray-300 font-medium">Klik untuk unggah referensi</p>
                  <p className="text-xs text-gray-500 mt-1">JPG, PNG maks 5MB</p>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </div>
          </div>
        </div>

        {/* Generate Button */}
        <button
          type="submit"
          disabled={isGenerating || (!prompt && !referenceImage)}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-bold text-lg shadow-lg shadow-purple-500/25 transition-all transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-6 h-6 animate-spin" />
              Sedang Membuat Keajaiban...
            </>
          ) : (
            <>
              <Wand2 className="w-6 h-6" />
              Buat Stiker
            </>
          )}
        </button>
      </form>
    </div>
  );
}
