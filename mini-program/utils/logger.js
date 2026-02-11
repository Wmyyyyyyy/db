const { isProduction } = require('../config/index')

const LogLevel = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3
}

const currentLevel = isProduction() ? LogLevel.INFO : LogLevel.DEBUG

const levelNames = {
  [LogLevel.ERROR]: 'ERROR',
  [LogLevel.WARN]: 'WARN',
  [LogLevel.INFO]: 'INFO',
  [LogLevel.DEBUG]: 'DEBUG'
}

const levelColors = {
  [LogLevel.ERROR]: '#ff4d4f',
  [LogLevel.WARN]: '#faad14',
  [LogLevel.INFO]: '#1890ff',
  [LogLevel.DEBUG]: '#52c41a'
}

function log(level, tag, ...args) {
  if (level > currentLevel) {
    return
  }

  const levelName = levelNames[level]
  const timestamp = new Date().toISOString()
  const prefix = `[${timestamp}] [${levelName}] [${tag}]`

  if (!isProduction()) {
    const color = levelColors[level]
    console.log(`%c${prefix}`, `color: ${color}`, ...args)
  } else {
    console.log(prefix, ...args)
  }
}

const logger = {
  error(tag, ...args) {
    log(LogLevel.ERROR, tag, ...args)
  },

  warn(tag, ...args) {
    log(LogLevel.WARN, tag, ...args)
  },

  info(tag, ...args) {
    log(LogLevel.INFO, tag, ...args)
  },

  debug(tag, ...args) {
    log(LogLevel.DEBUG, tag, ...args)
  },

  perf(tag, ...args) {
    if (!isProduction()) {
      const prefix = `[PERF] [${tag}]`
      console.log(`%c${prefix}`, 'color: #722ed1', ...args)
    }
  },

  network(tag, ...args) {
    if (!isProduction()) {
      const prefix = `[NETWORK] [${tag}]`
      console.log(`%c${prefix}`, 'color: #13c2c2', ...args)
    }
  }
}

module.exports = {
  logger,
  LogLevel
}