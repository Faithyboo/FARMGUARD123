import dotenv from 'dotenv';

dotenv.config();

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3000,
  authSecret:
    process.env.AUTH_SECRET ||
    (process.env.NODE_ENV === 'production' ? '' : 'farmguard-development-secret-change-me'),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  appUrl: process.env.APP_URL || `http://localhost:${Number(process.env.PORT) || 3000}`,
  isProduction: process.env.NODE_ENV === 'production',
};

export function assertProductionConfig(): void {
  if (!config.isProduction) return;

  if (!config.authSecret || config.authSecret.length < 32) {
    throw new Error('AUTH_SECRET must be set to a strong value of at least 32 characters in production.');
  }

  if (!config.appUrl || !config.appUrl.startsWith('http')) {
    throw new Error('APP_URL must be set to the public URL of the deployed app in production.');
  }

  if (!config.geminiApiKey) {
    console.warn('GEMINI_API_KEY is not set. Crop diagnosis AI will be disabled in production.');
  }
}
