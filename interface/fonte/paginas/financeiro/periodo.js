export const hoje = () =>
  new Date().toLocaleDateString('en-CA', {
    timeZone: 'America/Fortaleza',
  });
export function limites(inicio, fim) {
  const f = new Date(`${fim}T00:00:00-03:00`);
  f.setUTCDate(f.getUTCDate() + 1);
  return {
    inicio: new Date(`${inicio}T00:00:00-03:00`).toISOString(),
    fim: f.toISOString(),
  };
}
