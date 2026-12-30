"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { AppleFormField } from "@/components/apple-form-field";
import { AppleButton } from "@/components/apple-button";
import { ArrowRight, ArrowLeft, Plus, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const RELATION_OPTIONS = [
  "Employeur",
  "Ancien propriétaire",
  "Collègue",
  "Référence personnelle",
  "Autre",
] as const;

type RelationOption = (typeof RELATION_OPTIONS)[number];

type Reference = {
  name: string;
  phone: string;
  relationship: string;
  email?: string;
};

export default function Step6ReferencesPage() {
  const params = useParams();
  const router = useRouter();
  const applicationId = params.applicationId as string;

  const [references, setReferences] = useState<Reference[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchApplication();
  }, [applicationId]);

  const fetchApplication = async () => {
    try {
      const response = await fetch(`/api/applications/${applicationId}`);
      if (!response.ok) throw new Error("Failed to fetch application");
      const data = await response.json();
      const saved = data.answers?.references;
      const list = Array.isArray(saved) ? saved : saved?.references;
      if (Array.isArray(list)) setReferences(list);
    } catch (err) {
      console.error("Error fetching application:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const addReference = () => {
    setReferences([...references, { name: "", phone: "", relationship: "", email: "" }]);
  };

  const removeReference = (index: number) => {
    setReferences(references.filter((_, i) => i !== index));
  };

  const updateReference = (index: number, field: string, value: string) => {
    const updated = [...references];
    updated[index] = { ...updated[index], [field]: value };
    setReferences(updated);
  };

  const handleNext = async () => {
    const phoneRegex = /^(\+1[\s\-]?)?(\(?\d{3}\)?[\s\-]?)\d{3}[\s\-]?\d{4}$/;
    for (const ref of references) {
      if (ref.phone && !phoneRegex.test(ref.phone.trim())) {
        setError(
          "Le format du numéro de téléphone d'une référence est invalide (ex: 514-123-4567)."
        );
        return;
      }
    }

    setIsSaving(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/applications/${applicationId}/steps/references`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: { references } }),
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Erreur lors de la sauvegarde");
      }

      router.push(`/apply/${applicationId}/step-7`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur lors de la sauvegarde");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-neutral-600 font-light">Chargement...</p>
      </div>
    );
  }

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
            Références
          </h1>
          <p className="text-xl text-neutral-600 font-light">
            Employeur, ancien propriétaire ou une personne qui vous connaît.
          </p>
        </motion.div>

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 font-light"
          >
            {error}
          </motion.div>
        )}

        <div className="space-y-8 mb-8">
          <AnimatePresence>
            {references.map((reference, index) => {
              const knownRelation = RELATION_OPTIONS.includes(
                reference.relationship as RelationOption
              );
              const showCustom =
                reference.relationship === "Autre" ||
                (reference.relationship !== "" && !knownRelation);

              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className="p-6 border border-neutral-200 rounded-2xl bg-neutral-50/50 space-y-6"
                >
                  <div className="flex justify-between items-center">
                    <h2 className="text-lg font-light text-neutral-900">
                      Référence {index + 1}
                    </h2>
                    <button
                      type="button"
                      onClick={() => removeReference(index)}
                      className="p-2 hover:bg-neutral-200 rounded-full transition-colors"
                      aria-label="Retirer cette référence"
                    >
                      <X className="h-4 w-4 text-neutral-600" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <AppleFormField
                      id={`reference-name-${index}`}
                      label="Nom"
                      value={reference.name}
                      onChange={(value) => updateReference(index, "name", value)}
                      placeholder="Nom complet"
                    />
                    <div className="relative mb-8">
                      <label className="absolute left-0 top-0 text-xs text-neutral-600 font-light pointer-events-none">
                        Relation
                      </label>
                      <select
                        className="mt-6 w-full pt-2 pb-3 px-0 border-0 border-b-2 rounded-none bg-transparent font-light text-lg text-neutral-900 border-neutral-200 focus:outline-none focus:ring-0 focus:border-neutral-900 transition-colors"
                        value={
                          reference.relationship === ""
                            ? ""
                            : knownRelation
                              ? reference.relationship
                              : "Autre"
                        }
                        onChange={(e) => {
                          updateReference(index, "relationship", e.target.value);
                        }}
                      >
                        <option value="">Sélectionner</option>
                        {RELATION_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <AppleFormField
                      id={`reference-phone-${index}`}
                      label="Téléphone"
                      value={reference.phone}
                      onChange={(value) => updateReference(index, "phone", value)}
                      placeholder="514-123-4567"
                      type="tel"
                      inputMode="tel"
                    />
                    <AppleFormField
                      id={`reference-email-${index}`}
                      label="Email (optionnel)"
                      value={reference.email || ""}
                      onChange={(value) => updateReference(index, "email", value)}
                      placeholder="email@example.com"
                      type="email"
                      inputMode="email"
                    />
                    {showCustom && (
                      <AppleFormField
                        id={`reference-relationship-${index}`}
                        label="Précisez la relation"
                        value={
                          reference.relationship === "Autre" ? "" : reference.relationship
                        }
                        onChange={(value) => updateReference(index, "relationship", value)}
                        placeholder="ex: gestionnaire, ami de longue date"
                        className="md:col-span-2"
                      />
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={addReference}
            className="w-full py-4 border-2 border-dashed border-neutral-300 rounded-2xl text-neutral-600 font-light hover:border-neutral-900 hover:text-neutral-900 transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="h-5 w-5" />
            Ajouter une référence
          </motion.button>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="flex justify-between items-center pt-12 mt-8 border-t border-neutral-100"
        >
          <AppleButton
            variant="ghost"
            onClick={() => router.push(`/apply/${applicationId}/step-5`)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Précédent
          </AppleButton>
          <AppleButton variant="primary" onClick={handleNext} isLoading={isSaving}>
            Suivant
            <ArrowRight className="h-4 w-4 ml-2" />
          </AppleButton>
        </motion.div>
      </div>
    </motion.div>
  );
}
