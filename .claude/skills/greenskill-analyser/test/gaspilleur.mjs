// Code fait exprès avec 3 gaspillages, pour tester le skill.
// Ne pas corriger ce fichier : écrire la version corrigée dans corrige.mjs.
//
// La page affiche le journal des visites : jour, nom de l'œuvre, note du public.
// `api.fetch` simule le réseau (5 ms par appel). `api.tic` compte les tours d'horloge.

export async function ouvrirPage(api, oeuvres, visites) {
  const notes = [];
  for (const o of oeuvres) {
    const r = await api.fetch(`/api/notes/${o.id}`);
    notes.push(await r.json());
  }

  const lignes = visites.map((v) => {
    const oeuvre = oeuvres.find((o) => o.id === v.oeuvre);
    const note = notes.find((n) => n.id === v.oeuvre);
    return `${v.jour} ${oeuvre.nom} ${note.note}/5`;
  });

  setInterval(() => api.tic(), 10);

  return {
    lignes,
    fermer() {},
  };
}
