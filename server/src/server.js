
import { config } from './config.js';
import { connectDb } from './db.js';
import { createApp } from './app.js';

try {
  await connectDb();
} catch (err) {
  console.error('Could not connect to MongoDB:', err.message);
  console.error('Check MONGODB_URI in .env and that your IP is allowed in MongoDB Atlas → Network Access.');
  process.exit(1);
}

createApp().listen(config.port, () => {
  console.log(`API running on http://localhost:${config.port}`);
  if (!config.geminiApiKey) console.log('  (AI assistant off: set GEMINI_API_KEY to enable it)');
  else console.log(`AI assistant on (${config.geminiModel})`);
});
