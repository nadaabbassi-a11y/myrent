"use client";

import Link from "next/link";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Input } from "@/components/ui/input";
import { Mail, MessageSquare, Send } from "lucide-react";
import { useState } from "react";

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Envoi impossible");
        return;
      }
      setNotice(data.message);
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch {
      setError("Envoi impossible");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="prose-page min-h-screen bg-[#F7F4EE]">
        <div className="mx-auto max-w-4xl px-6 pt-12">
          <Link href="/" className="text-sm text-[#64717B]">
            Retour à l&apos;accueil
          </Link>
          <h1 className="mt-3 text-[28px] font-semibold text-[#17212B]">Support à votre écoute</h1>
          <p className="mt-2 text-sm text-[#64717B]">
            Écrivez-nous pour une question sur votre compte ou votre location.
          </p>
        </div>

        <section className="py-14 md:py-16">
          <div className="container mx-auto px-6 max-w-4xl">
            <div className="grid md:grid-cols-2 gap-5 mb-10">
              <div className="rounded-xl border border-neutral-200 bg-stone-50 p-6">
                <div className="flex items-center gap-3 mb-3">
                  <Mail className="h-5 w-5 text-neutral-700" />
                  <h2 className="font-medium text-neutral-900">Contactez-nous</h2>
                </div>
                <p className="text-neutral-600 text-sm">
                  Utilisez le formulaire ci-dessous. Nous répondons par courriel dès que possible.
                </p>
              </div>

              <div className="rounded-xl border border-neutral-200 bg-stone-50 p-6">
                <div className="flex items-center gap-3 mb-3">
                  <MessageSquare className="h-5 w-5 text-neutral-700" />
                  <h2 className="font-medium text-neutral-900">FAQ</h2>
                </div>
                <p className="text-neutral-600 text-sm mb-4">
                  Consultez d’abord les questions fréquentes.
                </p>
                <Link
                  href="/faq"
                  className="inline-flex items-center justify-center w-full border border-neutral-300 hover:border-neutral-900 text-neutral-700 hover:text-neutral-900 font-medium py-2.5 px-4 rounded-xl transition-colors text-sm"
                >
                  Voir la FAQ
                </Link>
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-white p-6 md:p-8">
              <h2 className="text-lg font-medium text-neutral-900 mb-6">Envoyez-nous un message</h2>
              {notice && <p className="mb-4 text-sm text-neutral-700">{notice}</p>}
              {error && <p className="mb-4 text-sm text-red-700">{error}</p>}
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1.5">Nom complet</label>
                    <Input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      className="h-11 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-1.5">Courriel</label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                      className="h-11 bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">Sujet</label>
                  <Input
                    type="text"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    required
                    className="h-11 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1.5">Message</label>
                  <textarea
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    required
                    rows={6}
                    className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:border-neutral-900 focus:outline-none text-neutral-900 text-sm"
                  />
                </div>
                <button type="submit" disabled={loading} className="btn-ink w-full gap-2 disabled:opacity-50">
                  <Send className="h-4 w-4" />
                  {loading ? "Envoi…" : "Envoyer le message"}
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
