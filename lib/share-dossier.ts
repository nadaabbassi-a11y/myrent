type Row = { label: string; value: string };
type Section = { title: string; rows: Row[] };

const SITUATION_LABELS: Record<string, string> = {
  EMPLOYED: "A un emploi",
  STUDENT: "Aux études",
  UNEMPLOYED: "Sans emploi",
  SELF_EMPLOYED: "Travailleur autonome",
};

function asObject(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function text(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function rowsFrom(pairs: Array<[string, unknown]>): Row[] {
  return pairs
    .map(([label, value]) => ({ label, value: text(value) }))
    .filter((row) => row.value.length > 0);
}

export function presentDossier(answers: Record<string, unknown>) {
  const identity = asObject(answers.identity);
  const address = asObject(answers.address);
  const income = asObject(answers.income);
  const occupants = asObject(answers.occupants);
  const references = asObject(answers.references);
  const documents = asObject(answers.documents);

  const name = [text(identity.firstName), text(identity.lastName)].filter(Boolean).join(" ") || text(identity.legalName);
  const sections: Section[] = [];

  const identityRows = rowsFrom([
    ["Nom", name],
    ["Courriel", identity.email],
    ["Téléphone", identity.phone],
    ["Date de naissance", identity.dateOfBirth],
  ]);
  if (identityRows.length) sections.push({ title: "Identité", rows: identityRows });

  if (address.noCanadianAddress === true) {
    sections.push({
      title: "Adresse",
      rows: [{ label: "Adresse", value: "Pas encore d'adresse au Canada" }],
    });
  } else {
    const addressRows = rowsFrom([
      ["Adresse", address.currentAddress],
      ["Ville", address.city],
      ["Code postal", address.postalCode],
      ["Du", address.referencePeriodFrom],
      ["Au", address.referencePeriodTo],
      ["Propriétaire actuel", address.currentLandlordName],
      ["Téléphone du propriétaire", address.currentLandlordPhone],
    ]);
    if (addressRows.length) sections.push({ title: "Adresse", rows: addressRows });
  }

  const situation = text(income.situation);
  const incomeRows = rowsFrom([["Situation", SITUATION_LABELS[situation] || situation]]);
  const employer = asObject(income.employer1);
  incomeRows.push(
    ...rowsFrom([
      ["Employeur", employer.company],
      ["Poste", employer.position],
      ["Depuis", employer.employedSince],
    ])
  );
  const guarantors = Array.isArray(income.guarantors)
    ? income.guarantors
    : income.guarantor
      ? [income.guarantor]
      : [];
  guarantors.forEach((item, index) => {
    const guarantor = asObject(item);
    const summary = [
      text(guarantor.name),
      text(guarantor.role),
      text(guarantor.relationship),
      text(guarantor.annualIncome) ? `${text(guarantor.annualIncome)} $ / an` : "",
      text(guarantor.phone),
    ]
      .filter(Boolean)
      .join(" · ");
    if (summary) incomeRows.push({ label: `Garant ${index + 1}`, value: summary });
  });
  if (incomeRows.length) sections.push({ title: "Revenus", rows: incomeRows });

  const people = Array.isArray(occupants.occupants) ? occupants.occupants : Array.isArray(answers.occupants) ? answers.occupants : [];
  const occupantRows = (people as unknown[]).map((item, index) => {
    const person = asObject(item);
    return {
      label: `Occupant ${index + 1}`,
      value: [text(person.name), text(person.relationship), text(person.age) ? `${text(person.age)} ans` : ""]
        .filter(Boolean)
        .join(" · "),
    };
  }).filter((row) => row.value);
  if (occupantRows.length) sections.push({ title: "Occupants", rows: occupantRows });

  const referenceList = Array.isArray(references.references)
    ? references.references
    : Array.isArray(answers.references)
      ? answers.references
      : [];
  const referenceRows = (referenceList as unknown[]).map((item, index) => {
    const reference = asObject(item);
    return {
      label: `Référence ${index + 1}`,
      value: [text(reference.name), text(reference.relationship), text(reference.phone)].filter(Boolean).join(" · "),
    };
  }).filter((row) => row.value);
  if (referenceRows.length) sections.push({ title: "Références", rows: referenceRows });

  const files = Array.isArray(documents.files) ? documents.files : [];
  const sharedFiles = (files as unknown[])
    .map((item) => {
      const file = asObject(item);
      return { name: text(file.name), url: text(file.url) };
    })
    .filter((file) => file.name && file.url);

  return {
    name: name || "Dossier locataire",
    ready: Boolean(name),
    sections,
    files: sharedFiles,
  };
}
