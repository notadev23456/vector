const names = new Map<string, string>();

export function registerModelName(
  id: string,
  name: string
) {
  names.set(id, name);
}

export function formatModelName(id: string): string {
  if (!id) return 'No model selected';

  if (names.has(id)) {
    return names.get(id)!;
  }

  return id
    .replace(/^models\//i, '')
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, char => char.toUpperCase())
    .replace(/\bGpt\b/g, 'GPT')
    .replace(/\bAi\b/g, 'AI');
}
