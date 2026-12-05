import fs from 'fs';
import path from 'path';

export function getClientIp(request) {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }

  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }

  return null;
}

export function isIpWhitelisted(ip) {
  if (!ip) return false;

  const normalizedIp = ip.replace(/^::ffff:/, '');

  try {
    const filePath = path.join(process.cwd(), 'config', 'whitelist.json');
    const rawData = fs.readFileSync(filePath, 'utf-8');
    const { allowedIps } = JSON.parse(rawData);

    return Array.isArray(allowedIps) && allowedIps.includes(normalizedIp);
  } catch (err) {
    console.error('Failed to read IP whitelist file:', err);
    return false;
  }
}
