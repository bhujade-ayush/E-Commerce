// Entry point: connect to the database, then start the HTTP server.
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
  if (!config.anthropicApiKey) console.log('  (AI assistant off: set ANTHROPIC_API_KEY to enable it)');
});
