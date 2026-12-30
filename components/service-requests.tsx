"use client";

import { useState } from "react";

export type ServiceItem = {
  id: string;
  title?: string;
  details?: string;
  status?: string;
  photos?: string[];
  comments?: { id: string; role: string; body: string; createdAt: string }[];
};

export function ServiceRequests({
  listingId,
  items,
  canToggleStatus,
  onChanged,
}: {
  listingId: string;
  items: ServiceItem[];
  canToggleStatus: boolean;
  onChanged: () => void;
}) {
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const uploadPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setNotice(null);
    try {
      const next = [...photos];
      for (const file of Array.from(files).slice(0, 5 - next.length)) {
        const body = new FormData();
        body.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload impossible");
        if (data.url) next.push(data.url);
      }
      setPhotos(next.slice(0, 5));
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Upload impossible");
    } finally {
      setUploading(false);
    }
  };

  const createRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/locations/${listingId}/service`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, details, photos }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Envoi impossible");
      setTitle("");
      setDetails("");
      setPhotos([]);
      onChanged();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Envoi impossible");
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (item: ServiceItem) => {
    await fetch(`/api/locations/${listingId}/service`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, status: item.status === "DONE" ? "OPEN" : "DONE" }),
    });
    onChanged();
  };

  const sendComment = async (itemId: string) => {
    const body = (commentDrafts[itemId] || "").trim();
    if (!body) return;
    const res = await fetch(`/api/locations/${listingId}/service`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: itemId, comment: body }),
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice(data.error || "Message non envoyé");
      return;
    }
    setCommentDrafts((current) => ({ ...current, [itemId]: "" }));
    onChanged();
  };

  return (
    <div className="space-y-4">
      {notice && <p className="text-sm text-red-700">{notice}</p>}
      {items.length === 0 && <p className="text-sm text-neutral-500">Aucune demande pour l’instant.</p>}
      {items.map((item) => (
        <article key={item.id} className="rounded-xl border border-neutral-200 bg-white p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-neutral-900">{item.title}</p>
              <p className="text-xs text-neutral-500 mt-1">
                {item.status === "DONE" ? "Terminé" : "Ouvert"}
              </p>
            </div>
            {canToggleStatus && (
              <button type="button" className="btn-line" onClick={() => toggleStatus(item)}>
                {item.status === "DONE" ? "Réouvrir" : "Terminer"}
              </button>
            )}
          </div>
          {item.details && <p className="text-sm text-neutral-600 font-light whitespace-pre-wrap">{item.details}</p>}
          {!!item.photos?.length && (
            <div className="flex flex-wrap gap-2">
              {item.photos.map((url) => (
                <a key={url} href={url} target="_blank" rel="noreferrer" className="block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-20 w-20 rounded-lg object-cover border border-neutral-200" />
                </a>
              ))}
            </div>
          )}
          <div className="space-y-2 border-t border-neutral-100 pt-3">
            {(item.comments || []).map((comment) => (
              <p key={comment.id} className="text-sm text-neutral-600">
                <span className="font-medium text-neutral-800">
                  {comment.role === "LANDLORD" ? "Propriétaire" : "Locataire"}
                </span>
                {" · "}
                {comment.body}
              </p>
            ))}
            <div className="flex gap-2">
              <input
                value={commentDrafts[item.id] || ""}
                onChange={(e) => setCommentDrafts((current) => ({ ...current, [item.id]: e.target.value }))}
                placeholder="Répondre…"
                className="field flex-1"
              />
              <button type="button" className="btn-line" onClick={() => sendComment(item.id)}>
                Envoyer
              </button>
            </div>
          </div>
        </article>
      ))}

      <form onSubmit={createRequest} className="space-y-3 rounded-xl border border-dashed border-neutral-300 p-4">
        <p className="text-sm font-medium text-neutral-900">Nouvelle demande</p>
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex. fuite sous l’évier"
          className="field w-full"
        />
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Détails (pièce, urgence, accès…)"
          className="field w-full min-h-[88px] py-2"
        />
        <div className="space-y-2">
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={uploading || photos.length >= 5}
            onChange={(e) => {
              uploadPhotos(e.target.files);
              e.target.value = "";
            }}
            className="text-sm"
          />
          {!!photos.length && (
            <div className="flex flex-wrap gap-2">
              {photos.map((url) => (
                <button
                  key={url}
                  type="button"
                  className="relative"
                  onClick={() => setPhotos((current) => current.filter((item) => item !== url))}
                  title="Retirer"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-16 w-16 rounded-lg object-cover border" />
                </button>
              ))}
            </div>
          )}
        </div>
        <button type="submit" className="btn-ink" disabled={busy || uploading}>
          {busy ? "Envoi…" : "Envoyer la demande"}
        </button>
      </form>
    </div>
  );
}
