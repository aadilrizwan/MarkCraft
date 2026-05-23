import { EventEmitter } from 'events';
import { tokenize } from './tokenizer';
import { parseToAst } from './parser';
import { renderToHtml } from './renderer';
import { BlockNode, DocumentNode, NodeType } from './types';

// Public Types 

export interface StreamingOptions {
  eagerEmit?: boolean;
  maxBuffer?: number;
  documentMode?: boolean;
  renderHtml?: boolean;
  stripFrontmatter?: boolean;
}

export type StreamEventType = 'block' | 'html' | 'document' | 'done' | 'error' | 'frontmatter';

export interface StreamEvent {
  type: StreamEventType;
  data: BlockNode | DocumentNode | string | Error | Record<string, unknown>;
  index: number;
  offset: number;
}

// StreamingParser

export class StreamingParser extends EventEmitter {
  private readonly options: Required<StreamingOptions>;
  private buffer: string = '';
  private eventIndex: number = 0;
  private byteOffset: number = 0;
  private flushed: boolean = false;
  private fenceDepth: number = 0;
  private fenceChar: string = '';
  private inFence: boolean = false;
  private frontmatterDone: boolean = false;
  private frontmatterBuffer: string = '';
  private inFrontmatter: boolean = false;
  private lineCount: number = 0;

  constructor(options?: StreamingOptions) {
    super();
    this.options = {
      eagerEmit: true,
      maxBuffer: 64 * 1024, // 64 KB
      documentMode: false,
      renderHtml: false,
      stripFrontmatter: false,
      ...options,
    };
  }

  write(chunk: string): this {
    if (this.flushed) {
      this.emit('error', new Error('Cannot write to a flushed StreamingParser'));
      return this;
    }

    this.byteOffset += Buffer.byteLength(chunk, 'utf8');
    this.buffer += chunk;

    // Handle frontmatter detection at the very start
    if (this.options.stripFrontmatter && !this.frontmatterDone && this.lineCount === 0) {
      if (this.buffer.startsWith('---')) {
        this.inFrontmatter = true;
      } else {
        this.frontmatterDone = true;
      }
    }

    if (this.inFrontmatter) {
      const endIdx = this.buffer.indexOf('\n---', 3);
      if (endIdx !== -1) {
        this.frontmatterBuffer = this.buffer.slice(0, endIdx + 4);
        this.buffer = this.buffer.slice(endIdx + 4).replace(/^\n/, '');
        this.inFrontmatter = false;
        this.frontmatterDone = true;

        const fm = parseFrontmatterContent(this.frontmatterBuffer);
        this.emitEvent({
          type: 'frontmatter',
          data: fm,
          index: this.eventIndex++,
          offset: this.byteOffset,
        });
      }
      if (this.inFrontmatter) return this; // still buffering frontmatter
    }

    // Enforce buffer limit
    if (this.buffer.length > this.options.maxBuffer) {
      this.flushBuffer(false);
      return this;
    }

    // In documentMode we accumulate the whole input; eagerEmit would drain the buffer
    if (this.options.eagerEmit && !this.options.documentMode) {
      this.tryEmitCompleteBlocks();
    }

    return this;
  }

  flush(): this {
    if (this.flushed) return this;
    this.flushed = true;

    this.flushBuffer(true);

    if (this.options.documentMode) {
      // Already emitted as document in flushBuffer
    }

    this.emitEvent({
      type: 'done',
      data: { totalEvents: this.eventIndex, totalBytes: this.byteOffset },
      index: this.eventIndex++,
      offset: this.byteOffset,
    });

    return this;
  }

  reset(): this {
    this.buffer = '';
    this.eventIndex = 0;
    this.byteOffset = 0;
    this.flushed = false;
    this.fenceDepth = 0;
    this.fenceChar = '';
    this.inFence = false;
    this.frontmatterDone = false;
    this.frontmatterBuffer = '';
    this.inFrontmatter = false;
    this.lineCount = 0;
    return this;
  }

  get eventCount(): number {
    return this.eventIndex;
  }

  get bufferLength(): number {
    return this.buffer.length;
  }

  private tryEmitCompleteBlocks(): void {
    const lines = this.buffer.split('\n');
    let completeUpTo = -1;

    for (let i = 0; i < lines.length - 1; i++) {
      const line = lines[i];

      // Track fenced code block state
      if (!this.inFence) {
        const fenceMatch = line.trim().match(/^(`{3,}|~{3,})/);
        if (fenceMatch) {
          this.inFence = true;
          this.fenceChar = fenceMatch[1][0];
          this.fenceDepth = fenceMatch[1].length;
        }
      } else {
        const closingMatch = line.trim().match(
          new RegExp(`^${this.fenceChar === '`' ? '`' : '~'}{${this.fenceDepth},}\\s*$`)
        );
        if (closingMatch) {
          this.inFence = false;
          this.fenceChar = '';
          this.fenceDepth = 0;
        }
      }

      // A blank line outside a fence signals a block boundary
      if (!this.inFence && line.trim() === '') {
        completeUpTo = i;
      }
    }

    if (completeUpTo >= 0) {
      const completePart = lines.slice(0, completeUpTo + 1).join('\n');
      this.buffer = lines.slice(completeUpTo + 1).join('\n');
      this.lineCount += completeUpTo + 1;

      this.parseAndEmit(completePart);
    }
  }

  private flushBuffer(isFinal: boolean): void {
    if (!this.buffer.trim()) return;

    if (this.options.documentMode && isFinal) {
      const ast = parseToAst(this.buffer);
      this.emitEvent({
        type: 'document',
        data: ast,
        index: this.eventIndex++,
        offset: this.byteOffset,
      });
    } else {
      this.parseAndEmit(this.buffer);
    }

    this.buffer = '';
  }

  private parseAndEmit(markdown: string): void {
    if (!markdown.trim()) return;

    try {
      const ast = parseToAst(markdown);

      for (const block of ast.children) {
        if (this.options.renderHtml) {
          const singleDoc: DocumentNode = {
            type: NodeType.Document,
            children: [block],
          };
          const html = renderToHtml(singleDoc);
          this.emitEvent({
            type: 'html',
            data: html,
            index: this.eventIndex++,
            offset: this.byteOffset,
          });
        } else {
          this.emitEvent({
            type: 'block',
            data: block,
            index: this.eventIndex++,
            offset: this.byteOffset,
          });
        }
      }
    } catch (err) {
      this.emitEvent({
        type: 'error',
        data: err instanceof Error ? err : new Error(String(err)),
        index: this.eventIndex++,
        offset: this.byteOffset,
      });
    }
  }

  private emitEvent(event: StreamEvent): void {
    this.emit(event.type, event);
  }
}

// Node.js Transform Stream Adapter
export function createStreamingPipeline(options?: StreamingOptions): StreamingTransform {
  return new StreamingTransform(options);
}


export class StreamingTransform extends EventEmitter {
  private readonly parser: StreamingParser;
  private readonly outputChunks: string[] = [];
  private readable: boolean = false;
  readonly writable: boolean = true;

  constructor(options?: StreamingOptions) {
    super();
    this.parser = new StreamingParser({
      ...options,
      renderHtml: options?.renderHtml ?? true,
    });

    this.parser.on('html', (event: StreamEvent) => {
      const html = event.data as string;
      this.outputChunks.push(html);
      if (this.readable) {
        this.emit('data', html);
      }
    });

    this.parser.on('block', (event: StreamEvent) => {
      const json = JSON.stringify(event.data) + '\n';
      this.outputChunks.push(json);
      if (this.readable) {
        this.emit('data', json);
      }
    });

    this.parser.on('done', () => {
      this.emit('end');
      this.emit('finish');
    });

    this.parser.on('error', (event: StreamEvent) => {
      this.emit('error', event.data);
    });
  }

  write(chunk: string | Buffer): boolean {
    const text = typeof chunk === 'string' ? chunk : chunk.toString('utf8');
    this.parser.write(text);
    return true;
  }

  end(chunk?: string | Buffer): void {
    if (chunk) this.write(chunk);
    this.parser.flush();
  }

  /** Collect all output as a single string (for non-streaming use) */
  collect(): string {
    return this.outputChunks.join('');
  }

  pipe<T extends { write: (data: string) => void }>(destination: T): T {
    this.readable = true;
    // Re-emit already-buffered chunks
    for (const chunk of this.outputChunks) {
      destination.write(chunk);
    }
    this.on('data', (chunk: string) => destination.write(chunk));
    return destination;
  }
}

// Helper Functions
export async function parseStreaming(
  chunks: string[],
  options?: StreamingOptions,
): Promise<{ blocks: BlockNode[]; html: string }> {
  return new Promise((resolve, reject) => {
    const parser = new StreamingParser(options);
    const blocks: BlockNode[] = [];
    const htmlParts: string[] = [];

    parser.on('block', (event: StreamEvent) => {
      blocks.push(event.data as BlockNode);
    });

    parser.on('html', (event: StreamEvent) => {
      htmlParts.push(event.data as string);
    });

    parser.on('done', () => {
      resolve({ blocks, html: htmlParts.join('') });
    });

    parser.on('error', (event: StreamEvent) => {
      reject(event.data);
    });

    for (const chunk of chunks) {
      parser.write(chunk);
    }
    parser.flush();
  });
}


export async function parseStreamingWithDelay(
  markdown: string,
  chunkSize: number,
  delayMs: number = 0,
  options?: StreamingOptions,
): Promise<BlockNode[]> {
  const chunks: string[] = [];
  for (let i = 0; i < markdown.length; i += chunkSize) {
    chunks.push(markdown.slice(i, i + chunkSize));
  }

  if (delayMs === 0) {
    const result = await parseStreaming(chunks, options);
    return result.blocks;
  }

  return new Promise((resolve, reject) => {
    const parser = new StreamingParser(options);
    const blocks: BlockNode[] = [];
    let chunkIndex = 0;

    parser.on('block', (event: StreamEvent) => blocks.push(event.data as BlockNode));
    parser.on('done', () => resolve(blocks));
    parser.on('error', (event: StreamEvent) => reject(event.data));

    function sendNextChunk(): void {
      if (chunkIndex >= chunks.length) {
        parser.flush();
        return;
      }
      parser.write(chunks[chunkIndex++]);
      setTimeout(sendNextChunk, delayMs);
    }

    setTimeout(sendNextChunk, 0);
  });
}

// Frontmatter Parser (internal)

function parseFrontmatterContent(raw: string): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const lines = raw.replace(/^---\n/, '').replace(/\n---$/, '').split('\n');

  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const value = line.slice(colonIdx + 1).trim();

    // Simple type coercion
    if (value === 'true') result[key] = true;
    else if (value === 'false') result[key] = false;
    else if (/^\d+$/.test(value)) result[key] = parseInt(value, 10);
    else if (/^\d+\.\d+$/.test(value)) result[key] = parseFloat(value);
    else result[key] = value.replace(/^["']|["']$/g, '');
  }

  return result;
}
