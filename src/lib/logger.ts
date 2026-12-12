const LOG_PREFIX = "[ديليفر هيرو]";

export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_ORDER: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };

const currentLevel: LogLevel = (() => {
  try { return (localStorage?.getItem("dh_loglevel") as LogLevel) || localStorage?.getItem("shiftak_loglevel") as LogLevel || "warn"; }
  catch { return "warn"; }
})();

function log(level: LogLevel, context: string, message: string, ...args: unknown[]): void {
  if (LEVEL_ORDER[level] < LEVEL_ORDER[currentLevel]) return;
  const timestamp = new Date().toISOString().slice(11, 23);
  const fn = level === "error" ? console.error : level === "warn" ? console.warn : console.log;
  fn(`${LOG_PREFIX} [${timestamp}] [${level.toUpperCase()}] [${context}] ${message}`, ...args);
}

export const logger = {
  debug: (ctx: string, msg: string, ...args: unknown[]) => log("debug", ctx, msg, ...args),
  info: (ctx: string, msg: string, ...args: unknown[]) => log("info", ctx, msg, ...args),
  warn: (ctx: string, msg: string, ...args: unknown[]) => log("warn", ctx, msg, ...args),
  error: (ctx: string, msg: string, ...args: unknown[]) => log("error", ctx, msg, ...args),
};
