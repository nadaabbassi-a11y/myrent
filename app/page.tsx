import type { Metadata } from "next";
import { MarketingHome } from "@/components/marketing/home";

export const metadata: Metadata = {
  title: "MyRent. Gérez vos logements et vos locataires au même endroit.",
  description: "Logiciel de gestion locative au Québec. Compte gratuit jusqu’au bail officiel. Puis 3 $ à 2,50 $ par bail actif, avec prélèvement automatique inclus. 15 $ pour une enquête de crédit.",
};

export default function HomePage() {
  return <MarketingHome />;
}
