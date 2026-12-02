import 'dotenv/config';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 5000;

createApp().listen(PORT, () => {
  console.log(`DSA Code Coach API listening on http://localhost:${PORT}`);
  console.log(`LLM provider: ${process.env.LLM_PROVIDER || 'mock'}`);
});
