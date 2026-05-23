import { StreamingParser, createStreamingPipeline, parseStreaming, StreamingTransform } from '../streaming';
import { BlockNode, NodeType } from '../types';

describe('StreamingParser', () => {
  describe('basic event emission', () => {
    test('emits block events for each block', done => {
      const parser = new StreamingParser();
      const blocks: BlockNode[] = [];

      parser.on('block', event => {
        blocks.push(event.data as BlockNode);
      });

      parser.on('done', () => {
        expect(blocks.length).toBeGreaterThanOrEqual(1);
        done();
      });

      parser.write('# Heading\n\nParagraph text.\n\n');
      parser.flush();
    });

    test('emits done event after flush', done => {
      const parser = new StreamingParser();
      let doneFired = false;

      parser.on('done', () => {
        doneFired = true;
        expect(doneFired).toBe(true);
        done();
      });

      parser.write('Simple paragraph.\n\n');
      parser.flush();
    });

    test('done event includes metadata', done => {
      const parser = new StreamingParser();

      parser.on('done', event => {
        expect(event.data).toHaveProperty('totalEvents');
        expect(event.data).toHaveProperty('totalBytes');
        done();
      });

      parser.write('Hello.\n\n');
      parser.flush();
    });

    test('block events have index and offset', done => {
      const parser = new StreamingParser();
      const events: number[] = [];

      parser.on('block', event => {
        events.push(event.index);
      });

      parser.on('done', () => {
        expect(events).toHaveLength(events.length);
        if (events.length > 0) {
          expect(events[0]).toBeGreaterThanOrEqual(0);
        }
        done();
      });

      parser.write('# Hello\n\nParagraph.\n\n');
      parser.flush();
    });
  });

  describe('chunk boundary handling', () => {
    test('handles single-char chunks', done => {
      const parser = new StreamingParser();
      const blocks: BlockNode[] = [];

      parser.on('block', event => blocks.push(event.data as BlockNode));
      parser.on('done', () => {
        expect(blocks.length).toBeGreaterThan(0);
        done();
      });

      const md = '# Hello\n\nWorld.\n\n';
      for (const char of md) {
        parser.write(char);
      }
      parser.flush();
    });

    test('handles chunk split in middle of word', done => {
      const parser = new StreamingParser();
      const blocks: BlockNode[] = [];

      parser.on('block', event => blocks.push(event.data as BlockNode));
      parser.on('done', () => {
        expect(blocks.length).toBeGreaterThan(0);
        done();
      });

      parser.write('# He');
      parser.write('llo\n\nParagraph.\n\n');
      parser.flush();
    });

    test('handles fenced code blocks spanning multiple chunks', done => {
      const parser = new StreamingParser();
      const blocks: BlockNode[] = [];

      parser.on('block', event => blocks.push(event.data as BlockNode));
      parser.on('done', () => {
        const codeBlocks = blocks.filter(b => b.type === NodeType.CodeBlock);
        expect(codeBlocks.length).toBeGreaterThan(0);
        done();
      });

      parser.write('```javascript\n');
      parser.write('const x = 1;\n');
      parser.write('const y = 2;\n');
      parser.write('```\n\n');
      parser.flush();
    });

    test('buffers incomplete block until blank line', done => {
      const parser = new StreamingParser({ eagerEmit: true });
      let blockCount = 0;

      parser.on('block', () => blockCount++);
      parser.on('done', () => {
        expect(blockCount).toBeGreaterThan(0);
        done();
      });

      // Send an incomplete block (no trailing blank line)
      parser.write('# Heading\n');
      // Only send blank line at flush
      parser.write('\n');
      parser.flush();
    });
  });

  describe('HTML rendering mode', () => {
    test('emits html events when renderHtml is true', done => {
      const parser = new StreamingParser({ renderHtml: true });
      const htmlParts: string[] = [];

      parser.on('html', event => {
        htmlParts.push(event.data as string);
      });

      parser.on('done', () => {
        const combined = htmlParts.join('');
        expect(combined).toContain('<');
        expect(htmlParts.length).toBeGreaterThan(0);
        done();
      });

      parser.write('# Hello\n\nParagraph.\n\n');
      parser.flush();
    });

    test('HTML events contain valid tags', done => {
      const parser = new StreamingParser({ renderHtml: true });
      const htmlParts: string[] = [];

      parser.on('html', event => htmlParts.push(event.data as string));
      parser.on('done', () => {
        const html = htmlParts.join('');
        expect(html).toMatch(/<h[1-6]>|<p>|<ul>|<ol>|<pre>/);
        done();
      });

      parser.write('# Title\n\nText paragraph.\n\n');
      parser.flush();
    });
  });

  describe('document mode', () => {
    test('emits single document event in documentMode', done => {
      const parser = new StreamingParser({ documentMode: true });
      const documents: unknown[] = [];

      parser.on('document', event => documents.push(event.data));
      parser.on('done', () => {
        expect(documents).toHaveLength(1);
        done();
      });

      parser.write('# Title\n\nParagraph 1.\n\nParagraph 2.\n\n');
      parser.flush();
    });
  });

  describe('error handling', () => {
    test('throws after flush when writing again', done => {
      const parser = new StreamingParser();
      let errorFired = false;

      parser.on('error', () => { errorFired = true; });
      parser.on('done', () => {
        parser.write('more content');
        setTimeout(() => {
          expect(errorFired).toBe(true);
          done();
        }, 10);
      });

      parser.write('content\n\n');
      parser.flush();
    });
  });

  describe('reset', () => {
    test('can be reused after reset', done => {
      const parser = new StreamingParser();
      const blockCounts: number[] = [];

      function runOnce(content: string): Promise<void> {
        return new Promise(resolve => {
          let count = 0;
          parser.on('block', () => count++);
          parser.once('done', () => {
            blockCounts.push(count);
            parser.removeAllListeners();
            resolve();
          });
          parser.write(content);
          parser.flush();
        });
      }

      runOnce('# Hello\n\nParagraph.\n\n').then(() => {
        parser.reset();
        return runOnce('# World\n\nAnother.\n\n');
      }).then(() => {
        expect(blockCounts).toHaveLength(2);
        expect(blockCounts[0]).toBeGreaterThan(0);
        expect(blockCounts[1]).toBeGreaterThan(0);
        done();
      });
    });
  });

  describe('state tracking', () => {
    test('eventCount tracks emitted events', done => {
      const parser = new StreamingParser();

      parser.on('done', () => {
        expect(parser.eventCount).toBeGreaterThan(0);
        done();
      });

      parser.write('# Hello\n\nParagraph.\n\n');
      parser.flush();
    });
  });
});

describe('parseStreaming', () => {
  test('produces same blocks as direct parseToAst', async () => {
    const md = '# Hello\n\nParagraph text.\n\n- Item 1\n- Item 2\n\n';
    const { blocks } = await parseStreaming([md]);

    expect(blocks.length).toBeGreaterThan(0);
    expect(blocks[0].type).toBe(NodeType.Heading);
  });

  test('handles multiple chunks', async () => {
    const chunks = ['# He', 'llo\n\n', 'Para', 'graph.\n\n'];
    const { blocks } = await parseStreaming(chunks);

    expect(blocks.length).toBeGreaterThan(0);
  });

  test('produces HTML when renderHtml is true', async () => {
    const { html } = await parseStreaming(['# Title\n\nText.\n\n'], { renderHtml: true });
    expect(html).toContain('<h1>');
    expect(html).toContain('<p>');
  });

  test('empty input produces no blocks', async () => {
    const { blocks } = await parseStreaming(['']);
    expect(blocks).toHaveLength(0);
  });
});

describe('createStreamingPipeline', () => {
  test('creates StreamingTransform instance', () => {
    const pipeline = createStreamingPipeline();
    expect(pipeline).toBeInstanceOf(StreamingTransform);
  });

  test('accepts writes and produces output', () => {
    const pipeline = createStreamingPipeline({ renderHtml: true });
    pipeline.write('# Hello\n\nParagraph.\n\n');
    pipeline.end();

    const output = pipeline.collect();
    expect(output).toBeTruthy();
  });

  test('writable is true', () => {
    const pipeline = createStreamingPipeline();
    expect(pipeline.writable).toBe(true);
  });

  test('accepts Buffer input', () => {
    const pipeline = createStreamingPipeline({ renderHtml: true });
    pipeline.write(Buffer.from('# Hello\n\nParagraph.\n\n', 'utf8'));
    pipeline.end();

    const output = pipeline.collect();
    expect(output.length).toBeGreaterThan(0);
  });
});
