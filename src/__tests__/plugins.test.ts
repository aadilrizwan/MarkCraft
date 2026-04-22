import { PluginManager, createExternalLinksPlugin, createClassPrefixPlugin, createNoImagesPlugin, createResponsiveTablesPlugin, createHeadingAnchorsPlugin, Plugin } from '../plugins';

describe('Plugin System', () => {
  let manager: PluginManager;

  beforeEach(() => {
    manager = new PluginManager();
  });

  describe('Registration', () => {
    it('should register a plugin', () => {
      const plugin: Plugin = {
        name: 'test',
        hooks: { preprocess: (md) => md },
      };
      manager.register(plugin);
      expect(manager.count).toBe(1);
      expect(manager.hasPlugin('test')).toBe(true);
    });

    it('should throw on duplicate plugin names', () => {
      const plugin: Plugin = { name: 'test', hooks: { preprocess: (md) => md } };
      manager.register(plugin);
      expect(() => manager.register(plugin)).toThrow();
    });

    it('should throw on plugin without hooks', () => {
      expect(() => manager.register({ name: 'bad', hooks: {} } as any)).toThrow();
    });

    it('should throw on plugin without name', () => {
      expect(() => manager.register({ name: '', hooks: { preprocess: (md) => md } })).toThrow();
    });

    it('should throw on invalid hook type', () => {
      expect(() => manager.register({
        name: 'bad',
        hooks: { invalidHook: () => {} } as any,
      })).toThrow();
    });
  });

  describe('Unregistration', () => {
    it('should unregister a plugin by name', () => {
      manager.register({ name: 'test', hooks: { preprocess: (md) => md } });
      expect(manager.unregister('test')).toBe(true);
      expect(manager.count).toBe(0);
    });

    it('should return false for non-existent plugin', () => {
      expect(manager.unregister('nope')).toBe(false);
    });
  });

  describe('Plugin Retrieval', () => {
    it('should get a plugin by name', () => {
      const plugin: Plugin = { name: 'my-plugin', hooks: { preprocess: (md) => md } };
      manager.register(plugin);
      expect(manager.getPlugin('my-plugin')?.name).toBe('my-plugin');
    });

    it('should return undefined for unknown plugin', () => {
      expect(manager.getPlugin('unknown')).toBeUndefined();
    });

    it('should list all plugins', () => {
      manager.register({ name: 'a', hooks: { preprocess: (md) => md } });
      manager.register({ name: 'b', hooks: { preprocess: (md) => md } });
      expect(manager.getPlugins()).toHaveLength(2);
    });
  });

  describe('Preprocess Hook', () => {
    it('should run preprocess hooks in order', () => {
      manager.register({
        name: 'upper',
        hooks: { preprocess: (md) => md.toUpperCase() },
      });
      expect(manager.runPreprocess('hello')).toBe('HELLO');
    });

    it('should chain multiple preprocess hooks', () => {
      manager.register({
        name: 'first',
        priority: 10,
        hooks: { preprocess: (md) => md + ' first' },
      });
      manager.register({
        name: 'second',
        priority: 20,
        hooks: { preprocess: (md) => md + ' second' },
      });
      expect(manager.runPreprocess('start')).toBe('start first second');
    });
  });

  describe('Postprocess Hook', () => {
    it('should run postprocess hooks', () => {
      manager.register({
        name: 'wrapper',
        hooks: { postprocess: (html) => `<div>${html}</div>` },
      });
      expect(manager.runPostprocess('<p>Hi</p>')).toBe('<div><p>Hi</p></div>');
    });
  });

  describe('Priority', () => {
    it('should run plugins in priority order', () => {
      const order: string[] = [];
      manager.register({
        name: 'low',
        priority: 50,
        hooks: { preprocess: (md) => { order.push('low'); return md; } },
      });
      manager.register({
        name: 'high',
        priority: 10,
        hooks: { preprocess: (md) => { order.push('high'); return md; } },
      });
      manager.runPreprocess('test');
      expect(order).toEqual(['high', 'low']);
    });
  });

  describe('Clear', () => {
    it('should remove all plugins', () => {
      manager.register({ name: 'a', hooks: { preprocess: (md) => md } });
      manager.register({ name: 'b', hooks: { preprocess: (md) => md } });
      manager.clear();
      expect(manager.count).toBe(0);
    });
  });

  describe('Built-in Plugins', () => {
    it('createExternalLinksPlugin should add target="_blank"', () => {
      const plugin = createExternalLinksPlugin();
      manager.register(plugin);
      const html = '<a href="https://example.com">Link</a>';
      const result = manager.runPostprocess(html);
      expect(result).toContain('target="_blank"');
      expect(result).toContain('rel="noopener noreferrer"');
    });

    it('createClassPrefixPlugin should add CSS classes', () => {
      const plugin = createClassPrefixPlugin('mc');
      manager.register(plugin);
      const html = '<h1>Title</h1><p>Text</p>';
      const result = manager.runPostprocess(html);
      expect(result).toContain('class="mc-heading mc-h1"');
      expect(result).toContain('class="mc-paragraph"');
    });

    it('createNoImagesPlugin should remove images', () => {
      const plugin = createNoImagesPlugin();
      manager.register(plugin);
      const html = '<p>Text <img src="photo.jpg" alt="Photo"> more</p>';
      const result = manager.runPostprocess(html);
      expect(result).not.toContain('<img');
    });

    it('createResponsiveTablesPlugin should wrap tables', () => {
      const plugin = createResponsiveTablesPlugin();
      manager.register(plugin);
      const html = '<table><tr><td>Cell</td></tr></table>';
      const result = manager.runPostprocess(html);
      expect(result).toContain('class="table-responsive"');
    });

    it('createHeadingAnchorsPlugin should add heading IDs', () => {
      const plugin = createHeadingAnchorsPlugin();
      manager.register(plugin);
      const html = '<h1>My Title</h1>';
      const result = manager.runPostprocess(html);
      expect(result).toContain('id="my-title"');
      expect(result).toContain('class="heading-anchor"');
    });

    it('createHeadingAnchorsPlugin should handle duplicate headings', () => {
      const plugin = createHeadingAnchorsPlugin();
      manager.register(plugin);
      const html = '<h2>Section</h2><h2>Section</h2>';
      const result = manager.runPostprocess(html);
      expect(result).toContain('id="section"');
      expect(result).toContain('id="section-1"');
    });
  });
});
