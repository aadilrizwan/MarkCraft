import {
  DocumentNode,
  BlockToken,
} from './types';

export type PluginPhase = 'preprocess' | 'tokenize' | 'parse' | 'transform' | 'render' | 'postprocess';

export interface Plugin {
  name: string;
  description?: string;
  hooks: PluginHooks;
  priority?: number;  // lower = runs first, default 100
}

export interface PluginHooks {
  preprocess?: (markdown: string) => string;
  afterTokenize?: (tokens: BlockToken[]) => BlockToken[];
  transformAst?: (ast: DocumentNode) => DocumentNode;
  postprocess?: (html: string) => string;
}

export class PluginManager {
  private plugins: Plugin[] = [];

  register(plugin: Plugin): void {
    if (this.plugins.some(p => p.name === plugin.name)) {
      throw new Error(`Plugin "${plugin.name}" is already registered.`);
    }
    validatePlugin(plugin);
    this.plugins.push(plugin);
    this.sortPlugins();
  }

  unregister(name: string): boolean {
    const index = this.plugins.findIndex(p => p.name === name);
    if (index === -1) return false;
    this.plugins.splice(index, 1);
    return true;
  }

  getPlugins(): ReadonlyArray<Plugin> {
    return [...this.plugins];
  }

  getPlugin(name: string): Plugin | undefined {
    return this.plugins.find(p => p.name === name);
  }

  hasPlugin(name: string): boolean {
    return this.plugins.some(p => p.name === name);
  }

  get count(): number {
    return this.plugins.length;
  }

  runPreprocess(markdown: string): string {
    let result = markdown;
    for (const plugin of this.plugins) {
      if (plugin.hooks.preprocess) {
        result = plugin.hooks.preprocess(result);
      }
    }
    return result;
  }

  runAfterTokenize(tokens: BlockToken[]): BlockToken[] {
    let result = tokens;
    for (const plugin of this.plugins) {
      if (plugin.hooks.afterTokenize) {
        result = plugin.hooks.afterTokenize(result);
      }
    }
    return result;
  }

  runTransformAst(ast: DocumentNode): DocumentNode {
    let result = ast;
    for (const plugin of this.plugins) {
      if (plugin.hooks.transformAst) {
        result = plugin.hooks.transformAst(result);
      }
    }
    return result;
  }

  runPostprocess(html: string): string {
    let result = html;
    for (const plugin of this.plugins) {
      if (plugin.hooks.postprocess) {
        result = plugin.hooks.postprocess(result);
      }
    }
    return result;
  }

  clear(): void {
    this.plugins = [];
  }

  private sortPlugins(): void {
    this.plugins.sort((a, b) => (a.priority || 100) - (b.priority || 100));
  }
}

function validatePlugin(plugin: Plugin): void {
  if (!plugin.name || typeof plugin.name !== 'string') {
    throw new Error('Plugin must have a string "name" property.');
  }

  if (!plugin.hooks || typeof plugin.hooks !== 'object') {
    throw new Error(`Plugin "${plugin.name}" must have a "hooks" object.`);
  }

  const validHooks = ['preprocess', 'afterTokenize', 'transformAst', 'postprocess'];
  const hookKeys = Object.keys(plugin.hooks);

  for (const key of hookKeys) {
    if (!validHooks.includes(key)) {
      throw new Error(`Plugin "${plugin.name}" has unknown hook: "${key}". Valid hooks: ${validHooks.join(', ')}`);
    }

    const hook = (plugin.hooks as any)[key];
    if (typeof hook !== 'function') {
      throw new Error(`Plugin "${plugin.name}" hook "${key}" must be a function.`);
    }
  }

  if (hookKeys.length === 0) {
    throw new Error(`Plugin "${plugin.name}" must define at least one hook.`);
  }
}

// --- built-in plugins ---

export function createExternalLinksPlugin(): Plugin {
  return {
    name: 'external-links',
    description: 'Adds target="_blank" and rel="noopener noreferrer" to external links',
    priority: 90,
    hooks: {
      postprocess: (html: string) => {
        return html.replace(
          /<a href="(https?:\/\/[^"]+)"([^>]*)>/g,
          '<a href="$1"$2 target="_blank" rel="noopener noreferrer">'
        );
      },
    },
  };
}

export function createClassPrefixPlugin(prefix: string): Plugin {
  return {
    name: 'class-prefix',
    description: `Adds "${prefix}-" CSS class prefix to block elements`,
    priority: 80,
    hooks: {
      postprocess: (html: string) => {
        return html
          .replace(/<h([1-6])>/g, `<h$1 class="${prefix}-heading ${prefix}-h$1">`)
          .replace(/<p>/g, `<p class="${prefix}-paragraph">`)
          .replace(/<blockquote>/g, `<blockquote class="${prefix}-blockquote">`)
          .replace(/<pre>/g, `<pre class="${prefix}-code-block">`)
          .replace(/<ul>/g, `<ul class="${prefix}-list ${prefix}-ul">`)
          .replace(/<ol>/g, `<ol class="${prefix}-list ${prefix}-ol">`)
          .replace(/<table>/g, `<table class="${prefix}-table">`);
      },
    },
  };
}

export function createNoImagesPlugin(): Plugin {
  return {
    name: 'no-images',
    description: 'Removes all images from the rendered output',
    priority: 50,
    hooks: {
      postprocess: (html: string) => {
        return html.replace(/<img[^>]*>/g, '');
      },
    },
  };
}

export function createResponsiveTablesPlugin(): Plugin {
  return {
    name: 'responsive-tables',
    description: 'Wraps tables in responsive overflow containers',
    priority: 70,
    hooks: {
      postprocess: (html: string) => {
        return html.replace(
          /<table>/g,
          '<div class="table-responsive" style="overflow-x: auto;"><table>'
        ).replace(
          /<\/table>/g,
          '</table></div>'
        );
      },
    },
  };
}

export function createHeadingAnchorsPlugin(): Plugin {
  const slugCounts = new Map<string, number>();

  return {
    name: 'heading-anchors',
    description: 'Adds anchor links to headings for deep linking',
    priority: 60,
    hooks: {
      postprocess: (html: string) => {
        slugCounts.clear();
        return html.replace(
          /<h([1-6])>(.*?)<\/h[1-6]>/g,
          (match, level, content) => {
            const textContent = content.replace(/<[^>]+>/g, '');
            let slug = textContent
              .toLowerCase()
              .trim()
              .replace(/[^\w\s-]/g, '')
              .replace(/\s+/g, '-')
              .replace(/-+/g, '-');

            const count = slugCounts.get(slug) || 0;
            slugCounts.set(slug, count + 1);
            if (count > 0) slug = `${slug}-${count}`;

            return `<h${level} id="${slug}"><a href="#${slug}" class="heading-anchor">#</a> ${content}</h${level}>`;
          }
        );
      },
    },
  };
}
