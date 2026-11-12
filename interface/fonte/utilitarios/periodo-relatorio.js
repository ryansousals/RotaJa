export const hojeRel = () =>
  new Date().toLocaleDateString('en-CA', {
    timeZone: 'America/Fortaleza',
  });
export function intervaloRel(inicio, fim) {
  const final = new Date(fim + 'T00:00:00-03:00');
  final.setUTCDate(final.getUTCDate() + 1);
  return {
    inicio: new Date(inicio + 'T00:00:00-03:00').toISOString(),
    fim: final.toISOString(),
  };
}
