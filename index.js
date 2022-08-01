const winston = require(`winston`)
const { format, transports } = winston
const path = require(`path`)
const PROJECT_ROOT = path.join(__dirname, `..`)

const logFormat = format.printf((info) => `${info.timestamp} ${info.level} ${info.message}`)
const csvFormat = format.printf((info) => `${info.timestamp},${info.level},${info.message}`)
const consoleFormat = format.printf((info) => `${info.timestamp} ${info.level} ${info.message}`)

const infoTransport = {
    filename: `logs/info.log`,
    level: `info`,
    format: format.combine(
        format.timestamp({ format: `YYYY-MM-DD HH:mm:ss` }),
        logFormat
    )
}
const debugTransport = {
    filename: `logs/debug.log`,
    level: `debug`,
    format: format.combine(
        format.timestamp({ format: `YYYY-MM-DD HH:mm:ss.SSS` }),
        logFormat
    )
}
const csvTransport = {
    filename: `logs/report.csv`,
    level: `info`,
    format: format.combine(
        format.timestamp({ format: `YYYY-MM-DD HH:mm:ss` }),
        csvFormat
    )
}
const jsonTransport = {
    filename: `logs/json.json`,
    level: `silly`,
    format: format.combine(
        format.timestamp({ format: `YYYY-MM-DD HH:mm:ss.SSS` }),
        format.json()
    )
}
const consoleTransport = {
    level: process.env.NODE_ENV === `production` ? `info` : `debug`,
    format: format.combine(
        format.colorize(),
        format.timestamp({ format: `HH:mm:ss` }),
        consoleFormat
    )
}

const log = winston.createLogger({
    format: format.combine(
        format.metadata({ fillExcept: [`message`, `level`, `timestamp`] })
    ),
    transports: [
        new transports.File(infoTransport),
        new transports.File(debugTransport),
        new transports.File(csvTransport),
        new transports.File(jsonTransport),
        new transports.Console(consoleTransport),
    ],
    handleExceptions: true,
    exitOnError: false
})

function formatLogArguments(args) {
    args = Array.prototype.slice.call(args)
    let stackInfo = getStackInfo(1)

    if (stackInfo) {
        let calleeStr = `[` + stackInfo.relativePath + `:` + stackInfo.line + `]`

        if (typeof (args[0]) === `string`) {
            args[0] = calleeStr + ` ` + args[0]
        } else {
            args.unshift(calleeStr)
        }
    }

    return args
}

function getStackInfo(stackIndex) {
    let err = new Error()
    let stacklist = err.stack.split(`\n`).slice(3)

    // do not remove the regex expresses to outside of this method (due to a BUG in node.js)
    let stackReg = /at\s+(.*)\s+\((.*):(\d*):(\d*)\)/gi
    let stackReg2 = /at\s+()(.*):(\d*):(\d*)/gi

    let s = stacklist[stackIndex] || stacklist[0]
    let sp = stackReg.exec(s) || stackReg2.exec(s)

    if (sp && sp.length === 5) {
        return {
            method: sp[1],
            relativePath: path.relative(PROJECT_ROOT, sp[2]),
            line: sp[3],
            pos: sp[4],
            file: path.basename(sp[3]),
            stack: stacklist.join(`\n`)
        }
    }
}

module.exports = {
    silly: function() {
        log.silly.apply(log, formatLogArguments(arguments))
    },
    debug: function() {
        log.debug.apply(log, formatLogArguments(arguments))
    },
    info: function() {
        log.info.apply(log, formatLogArguments(arguments))
    },
    warn: function() {
        log.warn.apply(log, formatLogArguments(arguments))
    },
    error: function() {
        log.error.apply(log, formatLogArguments(arguments))
    }
}