import { EventEmitter } from 'events';

/**
 * Domain Event Emitter
 * Used by services to dispatch business events asynchronously after database commits.
 */
class DomainEventEmitter extends EventEmitter {}

export const realtimeEmitter = new DomainEventEmitter();

// Increase max listeners for multi-client connections in tests / production
realtimeEmitter.setMaxListeners(50);
