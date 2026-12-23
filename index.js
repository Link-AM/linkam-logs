'use strict'

const path = require(`path`)
const { getCallSites } = require(`util`)
const { fileURLToPath } = require(`url`)
const winston = require(`winston`)
const { format, transports } = winston

// Matches winston's own files, whichever copy of winston the logger came from
const WINSTON_FILES = /[\\/]node_modules[\\/]winston[\\/]/
const PATCHED = Symbol(`linkam-logs`)

function findCaller() {
    const site = getCallSites(20).find(({ scriptName }) =>
        scriptName &&
        scriptName !== __filename &&
        !scriptName.startsWith(`node:`) &&
        !WINSTON_FILES.test(scriptName)
    )
    if (!site) return

    // ES modules report a file:// URL rather than a path
    const file = site.scriptName.startsWith(`file:`) ? fileURLToPath(site.scriptName) : site.scriptName
    // Relative to the working directory so that terminals can open it on click
    return `${path.relative(process.cwd(), file)}:${site.lineNumber}`
}

/**
 * Adds `info.caller` (path:line) to everything a winston logger logs.
 * Every log call goes through logger.write while the caller is still on the stack,
 * which is not true by the time formats and transports run under load.
 */
function addCaller(logger) {
    if (typeof logger?.write !== `function`) {
        throw new TypeError(`addCaller expects a logger made by winston.createLogger()`)
    }
    if (logger[PATCHED]) return logger

    const write = logger.write
    logger.write = function (info, ...rest) {
        if (logger.isLevelEnabled(info.level)) info.caller = findCaller()
        return write.call(this, info, ...rest)
    }
    logger[PATCHED] = true

    return logger
}

const consoleFormat = format.printf((info) => {
    const caller = info.caller ? `[${info.caller}] ` : ``
    return `${info.timestamp} ${info.level} ${caller}${info.message}`
})

const log = addCaller(winston.createLogger({
    level: process.env.NODE_ENV === `production` ? `info` : `debug`,
    // Used by any transport added later that has no format of its own
    format: format.combine(
        format.errors({ stack: true }),
        format.timestamp(),
        format.json()
    ),
    // Colors and the short time stay on the console so they don't end up in files
    transports: [new transports.Console({
        format: format.combine(
            format.colorize(),
            format.timestamp({ format: `HH:mm:ss` }),
            consoleFormat
        )
    })]
}))

log.addCaller = addCaller

module.exports = log
