# linkam-logs

Adds the file and line of the caller to every [winston](https://github.com/winstonjs/winston) log. The path is relative to the folder you run from, so you can click it in the VS Code terminal.

```
14:05:12 info [src\app.js:3] Server started
```

## Install

```bash
npm install linkam-logs
```

Requires Node.js 22.12 or later. winston is a peer dependency, which npm 7 and later installs for you.

## Use the ready-made logger

```js
const log = require('linkam-logs')

log.info('Server started')
log.error(new Error('Something broke'))
```

This is a normal winston logger that writes to the console only. It shows `debug` and above, or `info` and above when `NODE_ENV=production`.

To also write to a file, add a transport:

```js
const { transports } = require('winston')

log.add(new transports.File({ filename: 'logs/app.log' }))
```

The file gets one JSON object per line, including `caller`, an ISO timestamp and error stacks. Give the transport its own `format` if you want something else.

## Add it to your own logger

```js
const winston = require('winston')
const { addCaller } = require('linkam-logs')

const logger = addCaller(winston.createLogger({
    format: winston.format.printf((info) => `${info.level} [${info.caller}] ${info.message}`),
    transports: [new winston.transports.Console()]
}))
```

`addCaller` sets `info.caller`. JSON output includes it automatically; a `printf` format has to print it, as above.

- Pass it a logger made by `winston.createLogger()`, not the `winston` module itself.
- Call it on the parent logger, not on a child. Child loggers are covered automatically.
- `info.caller` can be empty, for example when winston itself logs an uncaught exception.

## Performance

Reading the call stack makes each log call noticeably slower (tens of microseconds in a local benchmark). Levels that are switched off skip the lookup.

## Upgrading from 1.x

- winston is now a peer dependency.
- The ready-made logger no longer creates `logs/info.log`, `logs/debug.log`, `logs/report.csv` or `logs/json.json`. Add the transports you need.
- Paths are relative to the working directory.
- The export is now a winston logger, so `log.log()`, `log.child()` and `log.add()` are available.
