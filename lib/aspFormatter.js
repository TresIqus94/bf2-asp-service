export function formatAspResponse(blocks) {
  const lines = ['O'];

  for (const block of blocks) {
    lines.push(`H\t${block.headers.join('\t')}`);
    for (const row of block.rows) {
      lines.push(`D\t${row.join('\t')}`);
    }
  }

  const bodyWithoutFooter = lines.join('\n');
  const charCount = bodyWithoutFooter.replace(/[\t\r\n]/g, '').length;
  lines.push(`$\t${charCount}\t$`);

  return new Response(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function formatAspError(code = 107, message = 'Invalid Parameters') {
  const lines = ['E', `H\terr\tmsg`, `D\t${code}\t${message}`];
  const body = lines.join('\n');
  const charCount = body.replace(/[\t\r\n]/g, '').length;
  lines.push(`$\t${charCount}\t$`);

  return new Response(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
