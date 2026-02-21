import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import { GoogleGenAI } from '@google/genai';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Initialize Database
const db = new Database('stickers.db');
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS stickers (
    id TEXT PRIMARY KEY,
    prompt TEXT,
    style TEXT,
    imageUrl TEXT,
    name TEXT,
    text TEXT,
    emoji TEXT,
    createdAt INTEGER
  );

  CREATE TABLE IF NOT EXISTS packs (
    id TEXT PRIMARY KEY,
    name TEXT,
    coverImageId TEXT,
    createdAt INTEGER
  );

  CREATE TABLE IF NOT EXISTS pack_items (
    packId TEXT,
    stickerId TEXT,
    displayOrder INTEGER,
    PRIMARY KEY (packId, stickerId),
    FOREIGN KEY(packId) REFERENCES packs(id) ON DELETE CASCADE,
    FOREIGN KEY(stickerId) REFERENCES stickers(id) ON DELETE CASCADE
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API Routes
  
  // Get all stickers
  app.get('/api/stickers', (req, res) => {
    try {
      const stickers = db.prepare('SELECT * FROM stickers ORDER BY createdAt DESC').all();
      res.json(stickers);
    } catch (error) {
      console.error('Error fetching stickers:', error);
      res.status(500).json({ error: 'Failed to fetch stickers' });
    }
  });

  // Save a sticker
  app.post('/api/stickers', (req, res) => {
    try {
      const { id, prompt, style, imageUrl, name, text, emoji, createdAt } = req.body;
      const stmt = db.prepare('INSERT INTO stickers (id, prompt, style, imageUrl, name, text, emoji, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
      stmt.run(id, prompt, style, imageUrl, name, text, emoji, createdAt);
      res.json({ success: true });
    } catch (error) {
      console.error('Error saving sticker:', error);
      res.status(500).json({ error: 'Failed to save sticker' });
    }
  });

  // Delete a sticker
  app.delete('/api/stickers/:id', (req, res) => {
    try {
      const { id } = req.params;
      db.prepare('DELETE FROM stickers WHERE id = ?').run(id);
      res.json({ success: true });
    } catch (error) {
      console.error('Error deleting sticker:', error);
      res.status(500).json({ error: 'Failed to delete sticker' });
    }
  });

  // Generate Sticker using Gemini
  app.post('/api/generate', async (req, res) => {
    try {
      const { prompt, style, referenceImage, transparent } = req.body;
      
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: 'GEMINI_API_KEY not set' });
      }

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      // Construct the prompt
      let fullPrompt = `Generate a high-quality sticker in ${style} style. ${prompt}.`;
      if (transparent) {
        fullPrompt += ' The background must be solid white or transparent for easy cutting.';
      }
      fullPrompt += ' Ensure the subject is centered with a clear outline typical of stickers.';

      const model = 'gemini-2.5-flash-image'; // Using the recommended image model
      
      const parts: any[] = [];
      
      if (referenceImage) {
        // referenceImage is expected to be a base64 string (data:image/...)
        const base64Data = referenceImage.split(',')[1];
        const mimeType = referenceImage.split(';')[0].split(':')[1];
        parts.push({
          inlineData: {
            data: base64Data,
            mimeType: mimeType
          }
        });
        fullPrompt += ' Use the attached image as a strong reference for the character/subject.';
      }
      
      parts.push({ text: fullPrompt });

      const response = await ai.models.generateContent({
        model: model,
        contents: { parts },
        config: {
            // imageConfig is not supported on 2.5-flash-image in the same way as 3-pro, 
            // but we can try to guide via prompt. 
            // Actually, for 2.5-flash-image, we just use generateContent.
        }
      });

      // Extract image
      let generatedImage = null;
      if (response.candidates && response.candidates[0].content && response.candidates[0].content.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            generatedImage = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            break;
          }
        }
      }

      if (!generatedImage) {
        throw new Error('No image generated');
      }

      res.json({ imageUrl: generatedImage });

    } catch (error) {
      console.error('Generation error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to generate sticker' });
    }
  });

  // Edit Image using Gemini (for background removal or other edits)
  app.post('/api/edit', async (req, res) => {
    try {
      const { image, prompt } = req.body;
      
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: 'GEMINI_API_KEY not set' });
      }

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const model = 'gemini-2.5-flash-image';

      const parts: any[] = [];
      
      if (image) {
        const base64Data = image.split(',')[1];
        const mimeType = image.split(';')[0].split(':')[1];
        parts.push({
          inlineData: {
            data: base64Data,
            mimeType: mimeType
          }
        });
      }
      
      parts.push({ text: prompt });

      const response = await ai.models.generateContent({
        model: model,
        contents: { parts },
      });

      let generatedImage = null;
      if (response.candidates && response.candidates[0].content && response.candidates[0].content.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            generatedImage = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            break;
          }
        }
      }

      if (!generatedImage) {
        throw new Error('No image generated');
      }

      res.json({ imageUrl: generatedImage });

    } catch (error) {
      console.error('Edit error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to edit image' });
    }
  });

  // Packs Routes
  app.get('/api/packs', (req, res) => {
    try {
      const packs = db.prepare('SELECT * FROM packs ORDER BY createdAt DESC').all();
      // For each pack, get the item count and cover image
      const packsWithDetails = packs.map((pack: any) => {
        const count = db.prepare('SELECT COUNT(*) as count FROM pack_items WHERE packId = ?').get(pack.id) as { count: number };
        const items = db.prepare(`
          SELECT s.*, pi.displayOrder 
          FROM stickers s 
          JOIN pack_items pi ON s.id = pi.stickerId 
          WHERE pi.packId = ? 
          ORDER BY pi.displayOrder ASC
        `).all(pack.id);
        
        return { ...pack, itemCount: count.count, items };
      });
      res.json(packsWithDetails);
    } catch (error) {
      console.error('Error fetching packs:', error);
      res.status(500).json({ error: 'Failed to fetch packs' });
    }
  });

  app.post('/api/packs', (req, res) => {
    try {
      const { id, name, coverImageId, createdAt } = req.body;
      db.prepare('INSERT INTO packs (id, name, coverImageId, createdAt) VALUES (?, ?, ?, ?)').run(id, name, coverImageId, createdAt);
      res.json({ success: true });
    } catch (error) {
      console.error('Error creating pack:', error);
      res.status(500).json({ error: 'Failed to create pack' });
    }
  });

  app.delete('/api/packs/:id', (req, res) => {
    try {
      const { id } = req.params;
      db.prepare('DELETE FROM packs WHERE id = ?').run(id);
      res.json({ success: true });
    } catch (error) {
      console.error('Error deleting pack:', error);
      res.status(500).json({ error: 'Failed to delete pack' });
    }
  });

  app.post('/api/packs/:id/items', (req, res) => {
    try {
      const { id } = req.params;
      const { stickerIds } = req.body; // Array of sticker IDs
      
      const insert = db.prepare('INSERT OR IGNORE INTO pack_items (packId, stickerId, displayOrder) VALUES (?, ?, ?)');
      const getMaxOrder = db.prepare('SELECT MAX(displayOrder) as maxOrder FROM pack_items WHERE packId = ?');
      
      let currentOrder = (getMaxOrder.get(id) as { maxOrder: number }).maxOrder || 0;

      const transaction = db.transaction((ids: string[]) => {
        for (const stickerId of ids) {
          currentOrder++;
          insert.run(id, stickerId, currentOrder);
        }
      });

      transaction(stickerIds);
      res.json({ success: true });
    } catch (error) {
      console.error('Error adding items to pack:', error);
      res.status(500).json({ error: 'Failed to add items to pack' });
    }
  });
  
  app.delete('/api/packs/:id/items/:stickerId', (req, res) => {
      try {
          const { id, stickerId } = req.params;
          db.prepare('DELETE FROM pack_items WHERE packId = ? AND stickerId = ?').run(id, stickerId);
          res.json({ success: true });
      } catch (error) {
          console.error('Error removing item from pack:', error);
          res.status(500).json({ error: 'Failed to remove item from pack' });
      }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
