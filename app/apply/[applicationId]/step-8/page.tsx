"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { AppleButton } from "@/components/apple-button";
import { VerificationPayment } from "@/components/verification-payment";
import { ArrowLeft, CheckCircle } from "lucide-react";
import { motion } from "framer-motion";

const CONSENT_TEXTS = {
  TRUTHFUL_INFO: {
    title: "Certification de véracité",
    text: "Je certifie que les renseignements fournis sont véridiques et complets, et que je n'ai en aucune façon déformé, falsifié ou omis des faits qui pourraient invalider ce formulaire ou influencer la décision du propriétaire. Je comprends que faire une fausse déclaration peut entraîner l'annulation du bail et peut constituer une fraude en vertu du Code criminel.",
    version: "v1",
  },
  DATA_SHARING: {
    title: "Autorisation d'obtention et d'échange d'informations",
    text: "J'autorise par les présentes le propriétaire et ses représentants à obtenir ou à échanger mes renseignements personnels avec tout agent d'information personnelle, institutions financières, employeurs, propriétaires ou autres institutions, ainsi que les institutions et personnes susmentionnées afin d'établir ma capacité financière et ma capacité à respecter mes obligations de bail.",
    version: "v1",
  },
  CORPIQ_CONSENT: {
    title: "Autorisation CORPIQ",
    text: "J'autorise CORPIQ, en tant qu'agent d'information personnelle, à recueillir et à communiquer au propriétaire ou à ses représentants tout renseignement personnel qu'il pourrait avoir sur moi conformément à un consentement préalable.",
    version: "v1",
  },
  CONSENT_VALIDITY: {
    title: "Validité du consentement",
    text: "Mon consentement à la collecte et à la communication de mes renseignements personnels est valide pendant 14 jours calendaires à compter de la date de ma signature de la demande de location. Si un bail est signé, mon consentement demeure valide pendant trois ans suivant la fin de ce bail, mais uniquement pour récupérer les arriérés de loyer ou, en conformité avec une décision judiciaire, pour recouvrer toute autre dette liée au bail.",
    version: "v1",
  },
  LEASE_COMMITMENT: {
    title: "Engagement de signature du bail",
    text: "Je m'engage par les présentes à signer un bail au plus tard dans un délai raisonnable après avoir été informé que ma demande de location a été acceptée.",
    version: "v1",
  },
};

export default function Step8ConsentsPage() {
  const params = useParams();
  const router = useRouter();
  const applicationId = params.applicationId as string;

  const [consents, setConsents] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [applicationData, setApplicationData] = useState<any>(null);
  const [feePaid, setFeePaid] = useState(false);

  useEffect(() => {
    fetchApplication();
  }, [applicationId]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fee = params.get("fee");
    const sessionId = params.get("session_id");
    if (fee === "cancel") {
      setError("Paiement annulé.");
      window.history.replaceState({}, "", window.location.pathname);
      return;
    }
    if (!sessionId) return;
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/landlord/fees/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      if (cancelled) return;
      if (res.ok) {
        setFeePaid(true);
        setError(null);
      } else {
        const data = await res.json();
        setError(data.error || "Le paiement n’a pas pu être confirmé.");
      }
      window.history.replaceState({}, "", window.location.pathname);
      fetchApplication();
    })();
    return () => {
      cancelled = true;
    };
  }, [applicationId]);

  const fetchApplication = async () => {
    try {
      const response = await fetch(`/api/applications/${applicationId}`);
      if (!response.ok) throw new Error("Failed to fetch application");
      const data = await response.json();
      setApplicationData(data);
      
      // Load existing consents
      const existingConsents: Record<string, boolean> = {};
      data.consents?.forEach((c: any) => {
        existingConsents[c.type] = true;
      });
      setConsents(existingConsents);
      setFeePaid(Boolean(data.verificationFee?.paid));
    } catch (err) {
      console.error("Error fetching application:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleConsent = (type: string) => {
    setConsents((prev) => ({
      ...prev,
      [type]: !prev[type],
    }));
  };

  const handleSubmit = async () => {
    // Save consents first
    setIsSubmitting(true);
    setError(null);

    try {
      // Save consents
      const savedTypes: Record<string, string> = {
        DATA_SHARING: "DATA_SHARING",
        CORPIQ_CONSENT: "CREDIT_CHECK",
      };
      for (const [type, accepted] of Object.entries(consents)) {
        const storedType = savedTypes[type];
        if (accepted && storedType) {
          const consentText = CONSENT_TEXTS[type as keyof typeof CONSENT_TEXTS];
          const consentResponse = await fetch(`/api/applications/${applicationId}/consents`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: storedType,
              textVersion: consentText.version,
            }),
          });
          if (!consentResponse.ok) {
            throw new Error("Les consentements n’ont pas pu être enregistrés.");
          }
        }
      }

      // Save consents step
      await fetch(`/api/applications/${applicationId}/steps/consents`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: { consents } }),
      });

      // Submit application
      const submitResponse = await fetch(
        `/api/applications/${applicationId}/submit`,
        {
          method: "POST",
        }
      );

      if (!submitResponse.ok) {
        const data = await submitResponse.json();
        throw new Error(data.error || "Erreur lors de la soumission");
      }

      // Redirect to success page or appointments
      router.push("/tenant");
    } catch (err: any) {
      setError(err.message || "Erreur lors de la soumission");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-neutral-600 font-light">Chargement...</p>
      </div>
    );
  }

  // Check if required consents are checked (tous obligatoires selon CORPIQ)
  const hasRequiredConsents = 
    consents.TRUTHFUL_INFO && 
    consents.DATA_SHARING && 
    consents.CORPIQ_CONSENT && 
    consents.CONSENT_VALIDITY && 
    consents.LEASE_COMMITMENT;

  // Check if required steps are complete
  const requiredSteps = ['identity', 'address', 'status'];
  const completedSteps = applicationData?.steps
    ?.filter((s: any) => s.isComplete)
    .map((s: any) => s.stepKey) || [];
  
  const allRequiredStepsComplete = requiredSteps.every((step) =>
    completedSteps.includes(step)
  );

  // Check if income step is required based on status
  // answers is an object with stepKey as keys, not an array
  const statusData = applicationData?.answers?.status;
  const status = statusData?.status;
  const needsIncome = status === 'EMPLOYED' || status === 'SELF_EMPLOYED';
  const incomeStepComplete = !needsIncome || completedSteps.includes('income');

  const verificationAmount = Number(applicationData?.verificationFee?.amount || 0);
  const verificationPayer = applicationData?.verificationFee?.payer === "landlord" ? "landlord" : "tenant";
  const verificationSettled = verificationAmount <= 0 || verificationPayer === "landlord" || feePaid;
  const canSubmit = hasRequiredConsents && allRequiredStepsComplete && incomeStepComplete && verificationSettled;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="bg-white rounded-3xl p-12 md:p-16 shadow-sm"
    >
      <div className="max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="mb-12"
        >
          <h1 className="text-5xl md:text-6xl font-light text-neutral-900 mb-4 tracking-tight">
            Consentements
          </h1>
          <p className="text-xl text-neutral-600 font-light">
            Les cases marquées d&apos;un astérisque sont requises pour envoyer le dossier.
          </p>
        </motion.div>

        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 font-light">
            {error}
          </div>
        )}

        <div className="space-y-4">
          {Object.entries(CONSENT_TEXTS).map(([type, consent]) => (
            <label
              key={type}
              htmlFor={type}
              className="flex items-start gap-3 p-6 border border-neutral-200 rounded-2xl bg-neutral-50/50 cursor-pointer"
            >
              <input
                id={type}
                type="checkbox"
                checked={consents[type] || false}
                onChange={() => toggleConsent(type)}
                className="mt-1 w-5 h-5 text-neutral-900 border-neutral-300 focus:ring-neutral-900"
              />
              <span>
                <span className="text-base font-light text-neutral-900 block">
                  {consent.title}
                  <span className="text-neutral-400"> *</span>
                </span>
                <span className="text-sm text-neutral-500 font-light mt-1 block">{consent.text}</span>
              </span>
            </label>
          ))}
        </div>

        <div className="mt-4">
          <VerificationPayment
            payPath={`/api/applications/${applicationId}/verification-fee`}
            amount={verificationAmount}
            paid={feePaid}
            payer={verificationPayer}
            collect={verificationPayer === "tenant"}
            onPaid={() => setFeePaid(true)}
          />
        </div>

        {!canSubmit && (
          <div className="mt-6 p-6 border border-neutral-200 rounded-2xl">
            <p className="text-base font-light text-neutral-900 mb-2">Avant d&apos;envoyer</p>
            <ul className="space-y-1 text-sm font-light text-neutral-600">
              {!hasRequiredConsents && <li>Accepter les consentements obligatoires.</li>}
              {!allRequiredStepsComplete && <li>Compléter l&apos;identité, l&apos;adresse et le statut.</li>}
              {!incomeStepComplete && <li>Compléter les revenus.</li>}
              {!verificationSettled && <li>Payer les frais de vérification sur MyRent.</li>}
            </ul>
          </div>
        )}

        <div className="flex justify-between items-center pt-12 mt-8 border-t border-neutral-100">
          <AppleButton
            variant="ghost"
            onClick={() => router.push(`/apply/${applicationId}/step-7`)}
            disabled={isSubmitting}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Précédent
          </AppleButton>
          <AppleButton
            variant="primary"
            onClick={handleSubmit}
            disabled={!canSubmit}
            isLoading={isSubmitting}
          >
            <CheckCircle className="h-4 w-4 mr-2" />
            Envoyer le dossier
          </AppleButton>
        </div>
      </div>
    </motion.div>
  );
}

