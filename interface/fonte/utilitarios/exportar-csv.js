export function baixarCSV(nome, linhas) {
  const csv =
    '\uFEFF' +
    linhas
      .map((l) =>
        l
          .map(
            (v) =>
              '"' +
              String(v ?? '')
                .replace(/^[=+@\-]/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(';'),
      )
      .join('\r\n');
  const u = URL.createObjectURL(
    new Blob([csv], {
      type: 'text/csv;charset=utf-8',
    }),
  );
  const a = document.createElement('a');
  a.href = u;
  a.download = nome + '.csv';
  a.click();
  URL.revokeObjectURL(u);
}
