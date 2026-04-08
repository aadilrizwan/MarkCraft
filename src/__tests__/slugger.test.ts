import { generateSlug, SlugTracker, renderToc, TocEntry } from '../slugger';

describe('Slugger', () => {
  describe('generateSlug', () => {
    it('should convert text to lowercase', () => {
      expect(generateSlug('Hello World')).toBe('hello-world');
    });

    it('should replace spaces with hyphens', () => {
      expect(generateSlug('my heading text')).toBe('my-heading-text');
    });

    it('should remove special characters', () => {
      expect(generateSlug('Hello, World!')).toBe('hello-world');
    });

    it('should collapse multiple hyphens', () => {
      expect(generateSlug('hello---world')).toBe('hello-world');
    });

    it('should trim leading and trailing hyphens', () => {
      expect(generateSlug('--hello--')).toBe('hello');
    });

    it('should handle unicode by removing non-word chars', () => {
      expect(generateSlug('café & résumé')).toBe('caf-rsum');
    });

    it('should handle numbers', () => {
      expect(generateSlug('Step 1: Setup')).toBe('step-1-setup');
    });

    it('should handle empty string', () => {
      expect(generateSlug('')).toBe('');
    });
  });

  describe('SlugTracker', () => {
    let tracker: SlugTracker;

    beforeEach(() => {
      tracker = new SlugTracker();
    });

    it('should return base slug for first occurrence', () => {
      expect(tracker.getUniqueSlug('Hello')).toBe('hello');
    });

    it('should append counter for duplicate slugs', () => {
      expect(tracker.getUniqueSlug('Hello')).toBe('hello');
      expect(tracker.getUniqueSlug('Hello')).toBe('hello-1');
      expect(tracker.getUniqueSlug('Hello')).toBe('hello-2');
    });

    it('should track different slugs independently', () => {
      expect(tracker.getUniqueSlug('Foo')).toBe('foo');
      expect(tracker.getUniqueSlug('Bar')).toBe('bar');
      expect(tracker.getUniqueSlug('Foo')).toBe('foo-1');
    });

    it('should reset counters', () => {
      tracker.getUniqueSlug('Hello');
      tracker.getUniqueSlug('Hello');
      tracker.reset();
      expect(tracker.getUniqueSlug('Hello')).toBe('hello');
    });
  });

  describe('renderToc', () => {
    it('should render empty string for no entries', () => {
      expect(renderToc([])).toBe('');
    });

    it('should render a flat list of entries', () => {
      const entries: TocEntry[] = [
        { level: 1, text: 'Intro', slug: 'intro' },
        { level: 1, text: 'Setup', slug: 'setup' },
      ];
      const result = renderToc(entries);
      expect(result).toContain('<a href="#intro">Intro</a>');
      expect(result).toContain('<a href="#setup">Setup</a>');
      expect(result).toContain('<nav class="toc">');
    });

    it('should handle nested levels', () => {
      const entries: TocEntry[] = [
        { level: 1, text: 'Title', slug: 'title' },
        { level: 2, text: 'Subtitle', slug: 'subtitle' },
      ];
      const result = renderToc(entries);
      expect(result).toContain('<a href="#title">Title</a>');
      expect(result).toContain('<a href="#subtitle">Subtitle</a>');
    });
  });
});
