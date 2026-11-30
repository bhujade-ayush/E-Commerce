// Reads settings from environment variables (loaded from .env by `npm run dev`).
// Fails fast with a clear message if something required is missing.

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. Copy .env.example to .env and fill it in.`);
  }
  return value;
}

export const config = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: required('MONGODB_URI'),
  jwtSecret: required('JWT_SECRET'),
  isProduction: process.env.NODE_ENV === 'production',
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
  anthropicModel: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
  clientDist: process.env.CLIENT_DIST || '',
};

if (config.jwtSecret.length < 32) {
  console.warn('JWT_SECRET is short. Use at least 32 random characters.');
}
