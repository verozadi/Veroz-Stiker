import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { GeneratorForm } from './components/GeneratorForm';
import { StickerGrid } from './components/StickerGrid';
import { PacksManager } from './components/PacksManager';
import { StickerEditor } from './components/StickerEditor';
import { Sticker, Pack } from './constants';
import { v4 as uuidv4 } from 'uuid';
import { Layers, Image as ImageIcon, Sparkles, X, Edit } from 'lucide-react';

function App() {
  const [activeTab, setActiveTab] = useState<'generate' | 'gallery' | 'edit' | 'packs'>('generate');
  const [stickers, setStickers] = useState<Sticker[]>([]);
  const [packs, setPacks] = useState<Pack[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showPackSelector, setShowPackSelector] = useState<string | null>(null); // sticker ID to add

  // Fetch initial data
  useEffect(() => {
    fetchStickers();
    fetchPacks();
  }, []);

  const fetchStickers = async () => {
    try {
      const res = await fetch('/api/stickers');
      const data = await res.json();
      setStickers(data);
    } catch (error) {
      console.error('Failed to fetch stickers', error);
    }
  };

  const fetchPacks = async () => {
    try {
      const res = await fetch('/api/packs');
      const data = await res.json();
      setPacks(data);
    } catch (error) {
      console.error('Failed to fetch packs', error);
    }
  };

  const handleGenerate = async (formData: any) => {
    setIsGenerating(true);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      
      if (!res.ok) throw new Error('Generation failed');
      
      const { imageUrl } = await res.json();
      
      const newSticker: Sticker = {
        id: uuidv4(),
        prompt: formData.prompt,
        style: formData.style,
        imageUrl,
        name: formData.name,
        text: formData.text,
        emoji: formData.emoji,
        createdAt: Date.now(),
      };

      // Save to DB
      await fetch('/api/stickers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSticker),
      });

      setStickers(prev => [newSticker, ...prev]);
      setActiveTab('gallery');
    } catch (error) {
      console.error('Error:', error);
      alert('Gagal membuat stiker. Silakan coba lagi.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveEditedSticker = async (stickerData: any) => {
    const newSticker: Sticker = {
      id: uuidv4(),
      prompt: stickerData.prompt,
      style: stickerData.style,
      imageUrl: stickerData.imageUrl,
      name: stickerData.name,
      createdAt: stickerData.createdAt,
    };

    try {
      await fetch('/api/stickers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSticker),
      });
      setStickers(prev => [newSticker, ...prev]);
      setActiveTab('gallery');
    } catch (error) {
      console.error('Failed to save edited sticker', error);
    }
  };

  const handleDeleteSticker = async (id: string) => {
    if (!confirm('Apakah kamu yakin ingin menghapus stiker ini?')) return;
    try {
      await fetch(`/api/stickers/${id}`, { method: 'DELETE' });
      setStickers(prev => prev.filter(s => s.id !== id));
      // Also refresh packs as they might contain this sticker
      fetchPacks();
    } catch (error) {
      console.error('Failed to delete', error);
    }
  };

  const handleCreatePack = async (name: string, coverImageId?: string) => {
    const newPack: Pack = {
      id: uuidv4(),
      name,
      coverImageId,
      createdAt: Date.now(),
      itemCount: 0,
    };
    try {
      await fetch('/api/packs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPack),
      });
      setPacks(prev => [newPack, ...prev]);
    } catch (error) {
      console.error('Failed to create pack', error);
    }
  };

  const handleDeletePack = async (id: string) => {
    if (!confirm('Hapus pek ini? Stiker di dalamnya akan tetap ada di galerimu.')) return;
    try {
      await fetch(`/api/packs/${id}`, { method: 'DELETE' });
      setPacks(prev => prev.filter(p => p.id !== id));
    } catch (error) {
      console.error('Failed to delete pack', error);
    }
  };

  const handleAddToPack = async (packId: string, stickerId: string) => {
    try {
      await fetch(`/api/packs/${packId}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stickerIds: [stickerId] }),
      });
      setShowPackSelector(null);
      fetchPacks(); // Refresh to show new count/items
      alert('Berhasil ditambahkan ke pek!');
    } catch (error) {
      console.error('Failed to add to pack', error);
    }
  };

  const handleRemoveFromPack = async (packId: string, stickerId: string) => {
      try {
          await fetch(`/api/packs/${packId}/items/${stickerId}`, {
              method: 'DELETE'
          });
          fetchPacks();
      } catch (error) {
          console.error('Failed to remove from pack', error);
      }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-white selection:bg-purple-500/30">
      {/* Background Gradients */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-20 -left-20 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl" />
        <div className="absolute top-40 right-0 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-1/2 w-[800px] h-[600px] bg-pink-600/10 rounded-full blur-3xl -translate-x-1/2" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row items-center justify-between mb-12 gap-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
              <Sparkles className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                <span className="gradient-text">StickerGen</span> AI
              </h1>
              <p className="text-gray-400 text-sm">Buat stiker unik dalam hitungan detik</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex p-1 bg-white/5 rounded-xl border border-white/10 backdrop-blur-md">
            {[
              { id: 'generate', label: 'Buat', icon: Sparkles },
              { id: 'gallery', label: 'Galeri', icon: ImageIcon },
              { id: 'edit', label: 'Edit', icon: Edit },
              { id: 'packs', label: 'Koleksi', icon: Layers },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  activeTab === tab.id
                    ? 'bg-white/10 text-white shadow-sm'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>
        </header>

        {/* Content */}
        <main className="min-h-[600px]">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {activeTab === 'generate' && (
              <div className="flex flex-col items-center">
                <div className="text-center mb-8 max-w-2xl">
                  <h2 className="text-4xl font-bold mb-4">Ubah ide menjadi stiker</h2>
                  <p className="text-gray-400 text-lg">
                    Deskripsikan apa yang kamu inginkan, pilih gaya, dan biarkan AI kami mendesain stiker yang sempurna untukmu.
                  </p>
                </div>
                <GeneratorForm onGenerate={handleGenerate} isGenerating={isGenerating} />
              </div>
            )}

            {activeTab === 'gallery' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-white">Karya Kamu</h2>
                  <span className="text-gray-400 text-sm">{stickers.length} stiker</span>
                </div>
                <StickerGrid 
                  stickers={stickers} 
                  onDelete={handleDeleteSticker}
                  onAddToPack={(sticker) => setShowPackSelector(sticker.id)}
                />
              </div>
            )}

            {activeTab === 'edit' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-white">Editor Stiker</h2>
                  <p className="text-gray-400 text-sm">Hapus background & tambah emoji</p>
                </div>
                <StickerEditor 
                  stickers={stickers}
                  onSave={handleSaveEditedSticker}
                />
              </div>
            )}

            {activeTab === 'packs' && (
              <PacksManager 
                packs={packs} 
                stickers={stickers}
                onCreatePack={handleCreatePack}
                onDeletePack={handleDeletePack}
                onRemoveFromPack={handleRemoveFromPack}
              />
            )}
          </motion.div>
        </main>
      </div>

      {/* Pack Selector Modal */}
      {showPackSelector && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#1e293b] rounded-2xl p-6 w-full max-w-md border border-white/10 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-white">Tambah ke Pek</h3>
              <button onClick={() => setShowPackSelector(null)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {packs.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <p>Belum ada pek yang dibuat.</p>
                <button 
                  onClick={() => { setShowPackSelector(null); setActiveTab('packs'); }}
                  className="mt-4 text-purple-400 hover:text-purple-300 text-sm font-medium"
                >
                  Pergi ke Koleksi untuk membuatnya
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
                {packs.map(pack => (
                  <button
                    key={pack.id}
                    onClick={() => handleAddToPack(pack.id, showPackSelector)}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-left group"
                  >
                    <span className="font-medium text-gray-200 group-hover:text-white">{pack.name}</span>
                    <span className="text-xs text-gray-500">{pack.itemCount} item</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
