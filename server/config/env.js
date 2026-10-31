import dotenv from 'dotenv';

dotenv.config();

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optional(name, fallback = undefined) {
  return process.env[name] ?? fallback;
}

function parseIntOrDefault(value, fallback) {
  const n = parseInt(value, 10);
  return Number.isNaN(n) ? fallback : n;
}

const DEFAULT_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
];

function parseOriginList(value) {
  if (!value) return [];
  if (value === '*') return '*';
  return value
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
}

export const env = {
  get nodeEnv() {
    return optional('NODE_ENV', 'development');
  },
  get port() {
    return parseIntOrDefault(optional('PORT', '3001'), 3001);
  },
  get mongoUri() {
    return optional('MONGODB_URI');
  },
  get mongoDbName() {
    return optional('MONGODB_DB_NAME', 'atithi');
  },
  get corsOrigins() {
    const raw = optional('CORS_ORIGIN');
    if (raw === undefined && !env.isProduction) {
      return [...DEFAULT_DEV_ORIGINS];
    }
    return parseOriginList(raw || '*');
  },
  get isProduction() {
    return optional('NODE_ENV', 'development') === 'production';
  },

  get allowedOrigins() {
    if (env.corsOrigins === '*') return '*';

    const set = new Set();
    // In development mode, ensure standard local development origins are permitted
    if (!env.isProduction) {
      DEFAULT_DEV_ORIGINS.forEach((o) => set.add(o));
    }

    if (Array.isArray(env.corsOrigins)) {
      env.corsOrigins.forEach((o) => set.add(o.replace(/\/$/, '')));
    }

    if (Array.isArray(env.frontendOrigins)) {
      env.frontendOrigins.forEach((o) => set.add(o.replace(/\/$/, '')));
    }

    return Array.from(set);
  },

  isAllowedOrigin(origin) {
    if (!origin) return false;
    if (env.corsOrigins === '*') return true;
    const normalized = origin.replace(/\/$/, '');
    return env.allowedOrigins.includes(normalized);
  },

  get jwtSecret() {
    return optional('JWT_SECRET');
  },
  get jwtIssuer() {
    return optional('JWT_ISSUER', 'atithi-api');
  },
  get jwtAudience() {
    return optional('JWT_AUDIENCE', 'atithi-frontend');
  },
  get sessionTtlSeconds() {
    return parseIntOrDefault(optional('SESSION_TTL_SECONDS', '86400'), 86400);
  },
  get cookieName() {
    return optional('AUTH_COOKIE_NAME', 'atithi_session');
  },
  get cookieSameSite() {
    const configured = optional('COOKIE_SAME_SITE');
    if (configured) return configured.toLowerCase();
    return env.isProduction ? 'strict' : 'lax';
  },

  get bcryptRounds() {
    return parseIntOrDefault(optional('BCRYPT_ROUNDS', '12'), 12);
  },

  get loginRateWindowMs() {
    return parseIntOrDefault(optional('LOGIN_RATE_WINDOW_MS', '900000'), 900000);
  },
  get loginRateMax() {
    return parseIntOrDefault(optional('LOGIN_RATE_MAX', '10'), 10);
  },

  get pinHashSecret() {
    return optional('PIN_HASH_SECRET', env.jwtSecret);
  },

  get smtpHost() {
    return optional('SMTP_HOST');
  },
  get smtpPort() {
    return parseIntOrDefault(optional('SMTP_PORT', '587'), 587);
  },
  get smtpSecure() {
    return optional('SMTP_SECURE', 'false') === 'true';
  },
  get smtpUser() {
    return optional('SMTP_USER');
  },
  get smtpPass() {
    return optional('SMTP_PASS');
  },
  get mailFrom() {
    return optional('MAIL_FROM', 'ATITHI Security <noreply@atithi.local>');
  },

  get frontendOrigins() {
    const raw = optional('FRONTEND_ORIGINS');
    if (raw === undefined && !env.isProduction) {
      return [...DEFAULT_DEV_ORIGINS];
    }
    return parseOriginList(raw || '');
  },
};

export function validateAuthEnv() {
  const errors = [];
  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters');
  }
  if (!env.pinHashSecret || env.pinHashSecret.length < 32) {
    errors.push('PIN_HASH_SECRET must be at least 32 characters');
  }
  if (env.corsOrigins === '*' && env.isProduction) {
    errors.push('CORS_ORIGIN must not be "*" in production when using credentials');
  }
  if (errors.length > 0) {
    throw new Error(`Auth configuration errors:\n  - ${errors.join('\n  - ')}`);
  }
}

export default env;
