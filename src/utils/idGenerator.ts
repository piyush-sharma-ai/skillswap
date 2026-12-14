let idSequence = 0;

export function generateId(prefix: string): string {
  idSequence = (idSequence + 1) % 1679616; // 36^4
  const seqPart = idSequence.toString(36).toUpperCase().padStart(2, '0');
  const random = Math.random().toString(36).substring(2, 6).toUpperCase().padEnd(4, '0');
  const timePart = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${timePart}${seqPart}${random}`;
}
