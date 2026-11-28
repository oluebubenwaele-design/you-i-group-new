import { Pool, Client, neonConfig } from '@neondatabase/serverless';

neonConfig.webSocketConstructor = WebSocket;

export { Pool, Client };
