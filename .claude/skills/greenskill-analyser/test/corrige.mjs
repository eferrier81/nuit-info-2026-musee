// Version corrigée de gaspilleur.mjs, produite avec /greenskill-analyser.
// Même résultat, sans les 3 gaspillages.

export async function ouvrirPage(api, oeuvres, visites) {
  // Règle 1 : un seul appel groupé au lieu d'un appel par œuvre.
  const ids = oeuvres.map((o) => o.id).join(",");
  const notes = await (await api.fetch(`/api/notes?ids=${ids}`)).json();

  // Règle 3 : des Map construites une fois, au lieu de .find dans la boucle.
  const oeuvreParId = new Map(oeuvres.map((o) => [o.id, o]));
  const noteParId = new Map(notes.map((n) => [n.id, n]));

  const lignes = visites.map((v) => {
    const oeuvre = oeuvreParId.get(v.oeuvre);
    const note = noteParId.get(v.oeuvre);
    return `${v.jour} ${oeuvre.nom} ${note.note}/5`;
  });

  // Règle 2 : l'horloge est arrêtée à la fermeture.
  const horloge = setInterval(() => api.tic(), 10);

  return {
    lignes,
    fermer() {
      clearInterval(horloge);
    },
  };
}
