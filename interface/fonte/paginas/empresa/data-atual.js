export const hoje = () =>
  new Date().toLocaleDateString('en-CA', {
    timeZone: 'America/Fortaleza',
  });
