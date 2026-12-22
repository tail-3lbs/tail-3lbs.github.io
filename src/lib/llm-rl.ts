import { readNotes } from './reading';

export const indexHref = '/llm-rl/';
export const notes = readNotes(import.meta.glob<string>('../content/llm-rl/*.md', {
  eager: true, query: '?raw', import: 'default',
}), indexHref);
