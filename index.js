require(__dirname + '/lib/compat.js')

const bot = require(__dirname + '/lib/smd')
const { VERSION } = require(__dirname + '/config')

// smd.js silences the global console methods when MSGS_IN_LOG is not set, so
// never rely on console here. Use the bot's own logger when available and fall
// back to stderr for fatal startup errors.
const info = (...args) => {
    try {
        const fn = (bot.logger && bot.logger.info) || (bot.logger && bot.logger.log)
        if (typeof fn === 'function') fn.apply(bot.logger, args)
        else process.stdout.write(args.map(String).join(' ') + '\n')
    } catch {}
}
const error = (...args) => {
    const text = args
        .map((value) => (value && value.stack) || String(value))
        .join(' ')
    try {
        const fn = (bot.logger && bot.logger.error)
        if (typeof fn === 'function') fn.apply(bot.logger, args)
    } catch {}
    try {
        process.stderr.write('[Heaven-Md] ' + text + '\n')
    } catch {}
}

// Without these guards a rejected event handler (failed send, session write,
// etc.) would terminate the process. smd.js installs its own handlers too;
// extra handlers are harmless and make the entrypoint safe on its own.
const onFatal = (label) => (reason) => error(label, reason)
process.on('unhandledRejection', onFatal('[unhandledRejection]'))
process.on('uncaughtException', onFatal('[uncaughtException]'))

const BASE_RESTART_DELAY_MS = 3000
const MAX_RESTART_DELAY_MS = 60000
let restartAttempt = 0
let starting = false

const start = async () => {
    if (starting) return
    starting = true
    info(`Heaven-Md ${VERSION}`)
    try {
        await bot.init()
        info('⏳ Database syncing!')
        await bot.DATABASE.sync()
        await bot.connect()
        restartAttempt = 0
    } catch (err) {
        restartAttempt += 1
        error('[startup] failed', err)
        // Exponential backoff with a ceiling instead of a tight retry loop.
        const delay = Math.min(
            MAX_RESTART_DELAY_MS,
            BASE_RESTART_DELAY_MS * Math.pow(2, restartAttempt - 1)
        )
        info(`[startup] retrying in ${Math.round(delay / 1000)}s (attempt ${restartAttempt})`)
        setTimeout(start, delay)
    } finally {
        starting = false
    }
}

const shutdown = (signal) => {
    info(`[shutdown] received ${signal}, stopping bot`)
    try { bot.close && bot.close() } catch {}
    // Give in-flight writes a moment, then exit even if something is stuck.
    setTimeout(() => process.exit(0), 1500).unref()
}
process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

start()
