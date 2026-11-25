const STATIC_APP_PEPPER = 'suqsmart-et-rbac-v1';

async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashPin(pin: string, shopId: string): Promise<string> {
  return sha256Hex(`${STATIC_APP_PEPPER}:${shopId}:${pin}`);
}

export async function verifyPin(candidatePin: string, shopId: string, storedHash: string): Promise<boolean> {
  const candidateHash = await hashPin(candidatePin, shopId);
  if (candidateHash.length !== storedHash.length) return false;
  // Constant-time comparison to prevent timing leaks
  let diff = 0;
  for (let i = 0; i < candidateHash.length; i++) {
    diff |= candidateHash.charCodeAt(i) ^ storedHash.charCodeAt(i);
  }
  return diff === 0;
}
