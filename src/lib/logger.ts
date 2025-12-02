// Simple logger for development - replace with winston in production
const createLogger = () => {
  const formatMessage = (level, message, meta = {}) => {
    const timestamp = new Date().toISOString();
    const metaStr = Object.keys(meta).length > 0 ? ` | ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] ${level.toUpperCase()}: ${message}${metaStr}`;
  };

  const logger = {
    error: (message, meta = {}) => {
      console.error(formatMessage('error', message, meta));
    },
    warn: (message, meta = {}) => {
      console.warn(formatMessage('warn', message, meta));
    },
    info: (message, meta = {}) => {
      console.info(formatMessage('info', message, meta));
    },
    debug: (message, meta = {}) => {
      if (process.env.NODE_ENV !== 'production') {
        console.debug(formatMessage('debug', message, meta));
      }
    }
  };

  return logger;
};

const logger = createLogger();

// Helper functions for different log levels
export const logError = (message, error, meta = {}) => {
  logger.error(message, { error: error?.message || error, ...meta });
};

export const logInfo = (message, meta = {}) => {
  logger.info(message, meta);
};

export const logWarning = (message, meta = {}) => {
  logger.warn(message, meta);
};

export const logDebug = (message, meta = {}) => {
  logger.debug(message, meta);
};

export const logAuth = (message, userId, action) => {
  logger.info(`[AUTH] ${message}`, { userId, action, category: 'authentication' });
};

export const logAPI = (method, endpoint, userId, duration) => {
  logger.info(`[API] ${method} ${endpoint}`, { 
    userId, 
    duration: duration ? `${duration}ms` : undefined,
    category: 'api' 
  });
};

export const logDatabase = (operation, collection, duration) => {
  logger.debug(`[DB] ${operation} on ${collection}`, { 
    duration: duration ? `${duration}ms` : undefined,
    category: 'database' 
  });
};

export default logger;
