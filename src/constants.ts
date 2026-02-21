export interface Sticker {
  id: string;
  prompt: string;
  style: string;
  imageUrl: string;
  name?: string;
  text?: string;
  emoji?: string;
  createdAt: number;
}

export interface Pack {
  id: string;
  name: string;
  coverImageId?: string;
  createdAt: number;
  itemCount: number;
  items?: Sticker[];
}

export const STICKER_STYLES = [
  { id: '2d-flat', name: '2D Datar', icon: '🎨', color: 'from-blue-400 to-cyan-300' },
  { id: '3d-render', name: 'Render 3D', icon: '🧊', color: 'from-purple-400 to-pink-300' },
  { id: 'animated', name: 'Animasi', icon: '🎬', color: 'from-orange-400 to-red-300' },
  { id: 'kawaii', name: 'Kawaii', icon: '😺', color: 'from-pink-300 to-rose-200' },
  { id: 'pixel-art', name: 'Pixel Art', icon: '👾', color: 'from-green-400 to-emerald-300' },
  { id: 'neon-glow', name: 'Neon', icon: '✨', color: 'from-fuchsia-500 to-purple-600' },
  { id: 'watercolor', name: 'Cat Air', icon: '🖌️', color: 'from-indigo-300 to-blue-200' },
  { id: 'comic', name: 'Komik', icon: '💥', color: 'from-yellow-400 to-orange-500' },
  { id: 'minimalist', name: 'Minimalis', icon: '⚪', color: 'from-gray-400 to-slate-300' },
  { id: 'retro', name: 'Retro', icon: '📺', color: 'from-amber-700 to-orange-600' },
  { id: 'holographic', name: 'Holografik', icon: '🌈', color: 'from-teal-300 to-purple-300' },
  { id: 'emoji', name: 'Emoji', icon: '😀', color: 'from-yellow-300 to-amber-400' },
];

export const SUGGESTION_PILLS = [
  "Kucing astronot lucu",
  "Robot cyberpunk",
  "Cangkir kopi vintage",
  "Potongan pizza bahagia",
  "Serigala neon",
  "Hati pixel art",
  "Bunga cat air",
  "Anjing keren berkacamata"
];
