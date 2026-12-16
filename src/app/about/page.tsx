import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "À propos de nous | Edit Market Pro",
  description:
    "Découvrez Edit Market Pro, une marketplace de ressources numériques pour les créateurs vidéo et les professionnels de la création.",
};

export default function AboutPage() {
  return (
    <main className="legal-page">
      <a className="legal-back" href="/">← Retour à Edit Market Pro</a>
      <header>
        <span>À PROPOS</span>
        <h1>Des ressources créatives pour donner vie à vos idées.</h1>
        <p>Edit Market Pro — votre espace de ressources numériques pour la création.</p>
      </header>

      <article>
        <h2>Qui sommes-nous ?</h2>
        <p>
          Edit Market Pro est une marketplace dédiée aux créateurs, vidéastes,
          monteurs et professionnels de l’image qui souhaitent trouver des outils
          numériques pour leurs projets. Selon le pays de consultation, notre
          marque peut également être présentée sous le nom Vidéaste Malgache.
        </p>

        <h2>Ce que nous proposons</h2>
        <p>
          Nous réunissons des ressources créatives numériques, notamment des LUTs,
          presets, templates vidéo, transitions, effets et autres éléments utiles
          à la création et à la postproduction. Les formats, la compatibilité et
          le contenu de chaque ressource sont précisés sur sa fiche produit.
        </p>

        <h2>Notre objectif</h2>
        <p>
          Notre objectif est de rendre ces ressources faciles à découvrir et à
          obtenir, afin que chacun puisse consacrer davantage de temps à ses idées,
          à son montage et à ses créations.
        </p>

        <h2>Commande et assistance</h2>
        <p>
          Les achats sont réalisés directement sur le site. Selon les options
          proposées au moment du paiement, plusieurs solutions peuvent être
          disponibles, notamment Stripe et PAPI.MG avec les services Mobile Money
          compatibles. Pour toute question concernant un produit ou une commande,
          vous pouvez nous écrire à{" "}
          <a href="mailto:editmarketpronew@gmail.com">editmarketpronew@gmail.com</a>.
        </p>

        <h2>Nos informations</h2>
        <p>
          Edit Market Pro est exploité par Ray, entrepreneur individuel, à
          Antananarivo, Madagascar. Pour connaître les règles relatives à vos
          données et à vos achats, consultez également nos documents juridiques
          ci-dessous.
        </p>
      </article>

      <footer>
        <a href="/privacy">Politique de confidentialité</a>
        <a href="/terms">Conditions générales</a>
        <a href="mailto:editmarketpronew@gmail.com">Nous contacter</a>
        <a href="/">Accueil</a>
      </footer>
    </main>
  );
}
