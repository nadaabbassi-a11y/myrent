"use client";

import { useState } from "react";

export type ProductShot = { id: string; label: string; src: string; alt: string };

export function ProductShots({ shots }: { shots: ProductShot[] }) {
  const [current, setCurrent] = useState(shots[0]?.id ?? "");
  const shot = shots.find((item) => item.id === current) ?? shots[0];
  if (!shot) return null;

  return (
    <div>
      {shots.length > 1 && (
        <div className="flex flex-wrap gap-x-6 gap-y-2 border-b border-[#E3E8EB]">
          {shots.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurrent(item.id)}
              className={
                item.id === shot.id
                  ? "border-b-2 border-[#087A55] pb-3 text-sm font-medium text-[#17212B]"
                  : "border-b-2 border-transparent pb-3 text-sm text-[#64717B]"
              }
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
      <figure className={shots.length > 1 ? "mt-6 border border-[#E3E8EB] bg-white" : "border border-[#E3E8EB] bg-white"}>
        <figcaption className="border-b border-[#E3E8EB] px-4 py-2 text-xs text-[#8A969E]">www.my-rent.ca</figcaption>
        <img src={shot.src} alt={shot.alt} width={1440} height={900} className="w-full" />
      </figure>
    </div>
  );
}
