const links=[
  ["À propos","/about"],
  ["Mentions légales","/legal"],
  ["Conditions générales","/terms"],
  ["Confidentialité","/privacy"],
  ["Remboursements","/refunds"],
  ["Cookies","/cookies"],
  ["Téléchargements","/downloads"],
  ["Propriété intellectuelle","/intellectual-property"],
] as const;
export default function LegalLinks(){return <nav className="emp-legal-links" aria-label="Informations légales">{links.map(([label,href])=><a key={href} href={href}>{label}</a>)}</nav>}
