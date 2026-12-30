import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F7F8] px-4">
      <div className="max-w-md w-full rounded-xl border border-[#E3E8EB] bg-white p-8 text-center">
        <div className="mb-6">
          <h1 className="text-[28px] font-semibold text-[#17212B] mb-2">Page introuvable</h1>
          <p className="text-[#64717B] mb-6">
            La page que vous recherchez n'existe pas ou a été déplacée.
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild>
            <Link href="/" className="flex items-center gap-2">
              <Home className="h-4 w-4" />
              Retour à l'accueil
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/auth/signup?role=LANDLORD">Créer un compte</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}


