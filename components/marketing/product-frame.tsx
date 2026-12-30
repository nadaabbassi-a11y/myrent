import { siteCopy, type SiteLang } from "@/components/marketing/copy";

const PHOTO = "/marketing/unit-kitchen.jpg";

export function ProductFrame({ lang }: { lang: SiteLang }) {
  const c = siteCopy[lang];
  const side = [c.navHome, c.navProperties, c.navTenants, c.navLeases, c.navMoney, c.navMessages];

  return (
    <div className="relative mx-auto w-full max-w-[760px]">
      <p className="mb-2 text-xs font-medium text-[#087A55]">{c.demoBadge}</p>
      <div className="rounded-[18px] border border-[#d7dee3] bg-[#102B36] p-2">
        <div className="overflow-hidden rounded-[12px] bg-[#F5F7F8]">
          <div className="grid min-h-[380px] grid-cols-[128px_1fr] sm:grid-cols-[168px_1fr]">
            <aside className="bg-[#102B36] px-3 py-4 text-white">
              <p className="text-sm font-semibold">MyRent</p>
              <ul className="mt-5 space-y-2.5 text-[13px]">
                {side.map((item, index) => (
                  <li key={item} className={index === 0 ? "font-medium" : "text-white/60"}>{item}</li>
                ))}
              </ul>
            </aside>
            <div className="p-4">
              <p className="text-xs text-[#64717B]">{c.previewOwner}</p>
              <p className="text-lg font-semibold">{c.hello}</p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  [lang === "fr" ? "Logements" : "Units", "3"],
                  [lang === "fr" ? "Dossiers" : "Files", "1"],
                  [lang === "fr" ? "Demandes" : "Requests", "1"],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-[#E3E8EB] bg-white px-2 py-2">
                    <p className="text-[11px] text-[#64717B]">{label}</p>
                    <p className="text-lg font-semibold">{value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 overflow-hidden rounded-xl border border-[#E3E8EB] bg-white">
                <img src={PHOTO} alt={c.altKitchen} className="h-24 w-full object-cover" />
                <div className="flex items-center justify-between px-3 py-2">
                  <div>
                    <p className="text-sm font-medium">{c.yourUnit}</p>
                    <p className="text-xs text-[#64717B]">{lang === "fr" ? "Occupé" : "Occupied"}</p>
                  </div>
                  <p className="text-sm font-semibold">{c.leaseAmount}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto mt-4 w-[200px] rounded-[26px] border border-[#d7dee3] bg-white p-2 sm:absolute sm:bottom-4 sm:right-0 sm:mt-0">
        <div className="overflow-hidden rounded-[20px] bg-[#F5F7F8]">
          <div className="bg-[#102B36] px-3 py-2 text-xs font-semibold text-white">MyRent</div>
          <div className="p-3">
            <p className="text-[11px] text-[#64717B]">{c.previewTenant}</p>
            <p className="text-sm font-semibold">{c.yourUnit}</p>
            <p className="mt-2 text-[11px] text-[#64717B]">{c.nextRent}</p>
            <p className="text-sm font-medium">{c.leaseAmount}</p>
            <p className="mt-2 rounded-[10px] bg-white py-1.5 text-center text-xs font-medium text-[#087A55] ring-1 ring-[#E3E8EB]">{c.seePayments}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
