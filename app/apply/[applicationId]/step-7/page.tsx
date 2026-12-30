"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { AppleButton } from "@/components/apple-button";
import { ArrowRight, ArrowLeft, FileText } from "lucide-react";
import { motion } from "framer-motion";

const REQUIRED_DOCUMENTS = [
  {
    id: "photoId",
    label: "Pièce d'identité valide avec photo",
    description: "Permis de conduire, passeport ou autre pièce d'identité officielle",
  },
  {
    id: "studyWorkPermit",
    label: "Permis d'études ou permis de travail (si applicable)",
    description: "Pour les résidents temporaires",
  },
  {
    id: "signedApplication",
    label: "Formulaire complété et signé",
    description: "Ce formulaire une fois complété",
  },
  {
    id: "proofOfIncome",
    label: "Preuve de revenus",
    description: "Contrat de travail indiquant le salaire annuel ou les deux dernières fiches de paie",
  },
];

export default function Step7DocumentsPage() {
  const params = useParams();
  const router = useRouter();
  const applicationId = params.applicationId as string;

  const [documentsReady, setDocumentsReady] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ url: string; name: string }>>([]);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    fetchApplication();
  }, [applicationId]);

  const fetchApplication = async () => {
    try {
      const response = await fetch(`/api/applications/${applicationId}`);
      if (!response.ok) throw new Error("Failed to fetch application");
      const data = await response.json();
      if (data.answers?.documents) {
        const docs = data.answers.documents;
        if (docs.documentsReady) {
          setDocumentsReady(docs.documentsReady || {});
          setUploadedFiles(docs.files || []);
        } else {
          // Ancien format (uniquement booléens)
          setDocumentsReady(docs || {});
        }
      }
    } catch (err) {
      console.error("Error fetching application:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleDocument = (doc: string) => {
    setDocumentsReady((prev) => ({
      ...prev,
      [doc]: !prev[doc],
    }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setError(null);

    try {
      const newFiles: Array<{ url: string; name: string }> = [];

      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/upload-documents", {
          method: "POST",
          body: formData,
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Erreur lors de l'upload du fichier");
        }

        newFiles.push({
          url: data.url,
          name: data.originalName || file.name,
        });
      }

      setUploadedFiles((prev) => [...prev, ...newFiles]);
      // Réinitialiser l'input
      e.target.value = "";
    } catch (err: any) {
      console.error("Erreur upload document:", err);
      setError(err.message || "Erreur lors de l'upload du document");
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChangeForDoc = async (
    docLabel: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    setIsUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload-documents", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erreur lors de l'upload du fichier");
      }

      setUploadedFiles((prev) => [
        ...prev,
        {
          url: data.url,
          name: `${docLabel} - ${data.originalName || file.name}`,
        },
      ]);

      e.target.value = "";
    } catch (err: any) {
      console.error("Erreur upload document:", err);
      setError(err.message || "Erreur lors de l'upload du document");
    } finally {
      setIsUploading(false);
    }
  };

  const handleNext = async () => {
    setIsSaving(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/applications/${applicationId}/steps/documents`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: { documentsReady, files: uploadedFiles } }),
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Erreur lors de la sauvegarde");
      }

      router.push(`/apply/${applicationId}/step-8`);
    } catch (err: any) {
      setError(err.message || "Erreur lors de la sauvegarde");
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
            Documents
          </h1>
          <p className="text-xl text-neutral-600 font-light">
            Pièce d&apos;identité, preuve de revenus, et tout document utile.
          </p>
        </motion.div>

        {error && (
          <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 font-light">
            {error}
          </div>
        )}

        <div className="space-y-4">
          {REQUIRED_DOCUMENTS.map((doc) => (
            <div
              key={doc.id}
              className="space-y-4 p-6 border border-neutral-200 rounded-2xl bg-neutral-50/50"
            >
              <label htmlFor={doc.id} className="flex items-start gap-3 cursor-pointer">
                <input
                  id={doc.id}
                  type="checkbox"
                  checked={documentsReady[doc.id] || false}
                  onChange={() => toggleDocument(doc.id)}
                  className="mt-1 w-5 h-5 text-neutral-900 border-neutral-300 focus:ring-neutral-900"
                />
                <span>
                  <span className="text-base font-light text-neutral-900 block">{doc.label}</span>
                  <span className="text-sm text-neutral-500 font-light">{doc.description}</span>
                </span>
              </label>
              <label className="ml-8 inline-flex items-center gap-2 text-sm font-light text-neutral-600 cursor-pointer">
                <FileText className="h-4 w-4" />
                Ajouter un fichier
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={(e) => handleFileChangeForDoc(doc.label, e)}
                  className="sr-only"
                />
              </label>
            </div>
          ))}
        </div>

        <div className="mt-6 space-y-4">
          <label className="w-full py-4 border-2 border-dashed border-neutral-300 rounded-2xl text-neutral-600 font-light hover:border-neutral-900 hover:text-neutral-900 transition-colors flex items-center justify-center gap-2 cursor-pointer">
            <FileText className="h-5 w-5" />
            Autres documents
            <input
              type="file"
              multiple
              accept="application/pdf,image/*"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
          {isUploading && (
            <p className="text-sm text-neutral-500 font-light">Envoi en cours...</p>
          )}

          {uploadedFiles.length > 0 && (
            <div className="p-6 border border-neutral-200 rounded-2xl">
              <p className="text-base font-light text-neutral-900 mb-3">Documents ajoutés</p>
              <ul className="space-y-2">
                {uploadedFiles.map((file, index) => (
                  <li key={index} className="flex items-center justify-between gap-4">
                    <span className="truncate font-light text-neutral-700">{file.name}</span>
                    <a
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-light text-neutral-900 underline underline-offset-4"
                    >
                      Ouvrir
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex justify-between items-center pt-12 mt-8 border-t border-neutral-100">
          <AppleButton
            variant="ghost"
            onClick={() => router.push(`/apply/${applicationId}/step-6`)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Précédent
          </AppleButton>
          <AppleButton variant="primary" onClick={handleNext} isLoading={isSaving}>
            Suivant
            <ArrowRight className="h-4 w-4 ml-2" />
          </AppleButton>
        </div>
      </div>
    </motion.div>
  );
}

