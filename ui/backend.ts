/** The app talks to one of two backends through this interface: the Vercel API, or Claude's own storage. */
import type { Mode } from '../lib/engine';
import type { Data, Row } from '../schema/entities';
import type { Proposal } from '../lib/ai';

export interface AskOptions { mode: Mode; messages: { role: 'user' | 'assistant'; content: string }[]; onText?: (full: string) => void; onProposals?: (p: Proposal[]) => void; signal?: AbortSignal; data: () => Data; shareJournal?: boolean }
export class BackendError extends Error { constructor(message: string, public code = 'error') { super(message); } }
export interface Backend {
  kind: 'server' | 'claude';
  load(onChange: (d: Data) => void, onFail: (m: string) => void): Promise<Data>;
  put(table: string, row: Row, before: Row | null, actor: 'you' | 'claude'): Promise<void>;
  bulk(rows: { table: string; row: Row }[]): Promise<void>;
  ask(o: AskOptions): Promise<string>;
  /** Web research. Sends only the given prompt, never your records. */
  research(prompt: string, signal?: AbortSignal, onText?: (full: string) => void): Promise<string>;
  /** Protein for one meal. Sends only the words of that meal. */
  protein(meal: string, signal?: AbortSignal): Promise<string>;
  /** Speech, where the view offers it. */
  dictation?(): Promise<any>;
  speak?(text: string): Promise<void>;
  /** Breakout reels and public account numbers from vidIQ, when it is connected. Each call uses vidIQ credits. */
  vidiq?(tool: 'reels' | 'profile', arg: { niche?: string; from?: string; handle?: string }): Promise<string>;
  upload(blob: Blob): Promise<string>;
  fileUrl(id: string): string;
  download(name: string, text: string, type: string): Promise<void>;
  signOut?(): Promise<void>;
}
/** Shrinks photos before storing them. */
export async function shrink(file: File, max = 1400): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new BackendError('Choose an image file.');
  const bmp = await createImageBitmap(file).catch(() => { throw new BackendError('That image could not be opened.'); });
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new BackendError('That image could not be saved.'))), 'image/jpeg', 0.82));
}
