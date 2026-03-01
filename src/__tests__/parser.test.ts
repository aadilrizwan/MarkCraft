import { parse } from '../parser';

describe('parse', () => {
  it('should return input string as placeholder', () => {
    const input = 'Hello World';
    const result = parse(input);
    expect(result).toBe(input);
  });
});
