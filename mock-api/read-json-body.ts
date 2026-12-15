import type { IncomingMessage } from 'node:http';

const maxBodyBytes = 1024 * 1024;

export async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let bytes = 0;

  try {
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      bytes += chunk.length;
      if (bytes > maxBodyBytes) {
        request.resume();
        return;
      }
      chunks.push(chunk);
    }

    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return;
  }
}
