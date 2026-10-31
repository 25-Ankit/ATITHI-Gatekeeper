function format(level, message, meta = {}) {
  const timestamp = new Date().toISOString();
  return `${timestamp} [${level}] ${message}`;
}

export const logger = {
  info: (message, meta) => console.info(format('INFO', message, meta)),
  warn: (message, meta) => console.warn(format('WARN', message, meta)),
  error: (message, meta) => console.error(format('ERROR', message, meta)),
  debug: (message, meta) => {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(format('DEBUG', message, meta));
    }
  },
};

export default logger;
