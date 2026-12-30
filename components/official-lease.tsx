"use client";

const TAL_LEASE_URL = "https://www.tal.gouv.qc.ca/fr/bail-electronique";

export function OfficialLeaseNotice({
  pdfUrl,
  uploading,
  onFile,
}: {
  pdfUrl?: string | null;
  uploading?: boolean;
  onFile?: (file: File) => void;
}) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-neutral-600 font-light">
        Le bail valide au Québec est le formulaire obligatoire du Tribunal administratif du logement.
        Il se remplit et se signe sur le site du Tribunal. Le coût affiché là-bas est de 3,44 $,
        payé au Tribunal.
      </p>
      <a href={TAL_LEASE_URL} target="_blank" rel="noopener noreferrer" className="btn-ink">
        Ouvrir le formulaire officiel
      </a>
      {pdfUrl && (
        <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className="block text-sm underline underline-offset-4">
          Voir le bail officiel enregistré
        </a>
      )}
      {onFile && (
        <label className="block text-sm font-light text-neutral-600">
          Déposer le PDF remis par le Tribunal
          <input
            type="file"
            accept="application/pdf"
            disabled={uploading}
            className="mt-2 block text-sm"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onFile(file);
            }}
          />
        </label>
      )}
    </div>
  );
}
