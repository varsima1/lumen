import { mkdir, writeFile } from 'node:fs/promises';
import { deploymentConfig } from './vercel-config.mjs';

const config = deploymentConfig(process.env);
const output = new URL('../.vercel/output/', import.meta.url);
await mkdir(new URL('static/', output), { recursive: true });
await writeFile(new URL('config.json', output), JSON.stringify(config, null, 2) + '\n');
