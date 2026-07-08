// TODO: minimal structured logger interface: info(event, meta), error(event, meta).
// Implementation can just be console.log(JSON.stringify(...)) at this scope —
// keep the interface stable so swapping in Pino/Winston later is free.
export {};
