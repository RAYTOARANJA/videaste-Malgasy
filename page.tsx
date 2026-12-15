import type { Metadata } from "next";
import { RobotVerification } from "../../components/robot-verification/RobotVerification";

export const metadata: Metadata = {
  title: "Vérification de sécurité",
  robots: { index: false, follow: false },
};

/**
 * Page /verification
 * Le lien de redirection vient de la variable d'environnement
 * NEXT_PUBLIC_TRIAL_DROPBOX_URL (voir ENV-A-AJOUTER.txt).
 */
export default function VerificationPage() {
  const redirectUrl =
    process.env.NEXT_PUBLIC_TRIAL_DROPBOX_URL ?? "https://www.dropbox.com/";

  return <RobotVerification redirectUrl={redirectUrl} redirectLabel="Trial Dropbox" />;
}
