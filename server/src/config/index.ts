import dotenv from 'dotenv';
dotenv.config();

function required(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required environment variable: ${key}`);
  return val;
}

function optional(key: string, defaultValue: string): string {
  return process.env[key] ?? defaultValue;
}

export const config = {
  port: parseInt(optional('PORT', '4000'), 10),
  nodeEnv: optional('NODE_ENV', 'development'),
  isDev: optional('NODE_ENV', 'development') === 'development',

  database: {
    url: required('DATABASE_URL'),
  },

  jwt: {
    secret: required('JWT_SECRET'),
    expiresIn: optional('JWT_EXPIRES_IN', '7d'),
    refreshExpiresIn: optional('JWT_REFRESH_EXPIRES_IN', '30d'),
  },

  cors: {
    origin: optional('CORS_ORIGIN', 'http://localhost:5173'),
  },

  giftPoints: {
    perInr: parseFloat(optional('GIFT_POINTS_PER_INR', '1')),
    toInrRate: parseFloat(optional('POINTS_TO_INR_RATE', '0.1')),
    maxRedemptionPercent: parseFloat(optional('MAX_POINTS_REDEMPTION_PERCENT', '50')),
  },

  pagination: {
    defaultPageSize: parseInt(optional('DEFAULT_PAGE_SIZE', '20'), 10),
    maxPageSize: parseInt(optional('MAX_PAGE_SIZE', '100'), 10),
  },

  mockPayment: {
    successRate: parseFloat(optional('MOCK_PAYMENT_SUCCESS_RATE', '0.95')),
  },
};
