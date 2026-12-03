# Cyberg : une IA visite le musée

**Équipe :** 2 personnes. **Branche :** `defi/cyberg`. **Lot :** 600 € pour une seule équipe.

## L'idée

On demande à une IA : « Prépare-moi une visite de 20 minutes sur la santé ». Elle utilise notre site pour trouver les œuvres et créer la visite. Pour cela, on ajoute un **serveur MCP** : une porte d'entrée pour les IA.

## Les outils à créer

| Outil | Rôle |
|---|---|
| `chercher_oeuvres` | Trouver des œuvres par mot |
| `lire_oeuvre` | Lire une fiche complète |
| `composer_visite` | **Agir** : créer un parcours et donner son lien |
| `signer_livre_dor` (bonus) | **Agir** : laisser un mot, après confirmation |

## Étapes

1. `npm install mcp-handler@^2 @modelcontextprotocol/server@^2 zod@^4`
2. Créer `app/api/mcp/route.ts`.
3. Tester avec la commande plus bas.
4. Ajouter `composer_visite`. Il renvoie un lien comme `/visite?oeuvres=peau-imprimee,batterie-algues`.
5. Créer la page `app/visite/page.tsx` qui lit ce lien.
6. Brancher Claude ou un autre client sur `https://nuit-info-2026-musee.vercel.app/api/mcp`.
7. Écrire le mode d'emploi dans le README.

## Code de départ (testé)

`app/api/mcp/route.ts` :

```ts
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { oeuvres } from "@/lib/oeuvres";

const texte = (valeur: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(valeur) }],
});

const handler = createMcpHandler((server) => {
  server.registerTool(
    "chercher_oeuvres",
    {
      title: "Chercher des œuvres",
      description: "Cherche des œuvres du musée par mot. À utiliser en premier.",
      inputSchema: z.object({ mot: z.string().min(2).max(50) }),
    },
    async ({ mot }) => {
      const m = mot.toLowerCase();
      const trouvees = oeuvres.filter((o) =>
        [o.nom, o.resume, ...o.motsCles].join(" ").toLowerCase().includes(m),
      );
      return texte(trouvees.map(({ id, nom, annee, salle }) => ({ id, nom, annee, salle })));
    },
  );

  server.registerTool(
    "lire_oeuvre",
    {
      title: "Lire une œuvre",
      description: "Donne la fiche complète d'une œuvre à partir de son id.",
      inputSchema: z.object({ id: z.string().max(80) }),
    },
    async ({ id }) => texte(oeuvres.find((o) => o.id === id) ?? "Œuvre introuvable"),
  );
});

export { handler as GET, handler as POST };
```

Test, pendant que `npm run dev` tourne (dans Git Bash) :

```bash
curl -s -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}' http://localhost:3000/api/mcp
```

La réponse doit contenir le nom des outils.

## Sécurité

- [ ] Chaque entrée est limitée (taille, format) avec `zod`
- [ ] Aucun outil ne supprime rien
- [ ] Écrire dans le livre d'or demande une confirmation
- [ ] Un mot du livre d'or est traité comme du texte, jamais comme un ordre
- [ ] Les clés sont dans Vercel, pas dans le code

## Ce que le jury note

Intégration au site, utilité des outils, sécurité, et effet « waouh ». Il faut **au moins 3 outils** et un README clair.

## C'est fini quand

Une IA crée une visite, et le lien ouvre la bonne page du site en ligne.
