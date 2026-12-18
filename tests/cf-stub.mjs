// Test-only stand-in for the "cloudflare:workers" module, so worker.js loads under plain Node.
export class WorkerEntrypoint { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }
