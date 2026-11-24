import { readFileSync } from 'node:fs';
import path from 'node:path';

export const SYSTEM = readFileSync(
  path.resolve(import.meta.dirname, '../../shared/noor-system-prompt.txt'),
  'utf8',
);
