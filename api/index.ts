import { createApp } from '../server/app.js';

// Vercel Function entry point. vercel.json rewrites every /api/* request to this single function,
// which hands it to the Express app (the original request URL is preserved for routing).
export default createApp();
