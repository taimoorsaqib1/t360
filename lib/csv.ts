/* Minimal, dependency-free CSV parser. Handles quoted fields, escaped quotes
   (""), commas inside quotes, and both \n and \r\n line endings. Returns rows
   of string cells, with fully-empty rows dropped. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  const endField = () => {
    row.push(field);
    field = "";
  };
  const endRow = () => {
    endField();
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      endField();
    } else if (c === "\n") {
      endRow();
    } else if (c !== "\r") {
      field += c;
    }
  }
  if (field.length || row.length) endRow();

  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
}

export interface ContactRow {
  email: string;
  firstName: string;
  lastName: string;
  name: string;
  phone: string;
  phoneOther: string;
  languageCombination: string;
  trainingsRequested: string;
  permission: string;
  unsubscribed: boolean; // derived from "Email status" (Unsubscribed / Opted out)
  street: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  company: string;
  jobTitle: string;
  birthday: string;
  anniversary: string;
  smsNumber: string;
  smsStatus: string;
  customField: string;
  notes: string;
  source: string;
  listNames: string[]; // raw list names from an "Email Lists" column
  createdAt?: Date;
}

/* Maps parsed CSV rows to contact records. Recognizes our own export format,
   typical spreadsheet columns, and full Constant Contact exports (with " - Home"
   address suffixes, "Email Lists", permission/status, etc.). Falls back to "the
   cell with an @ is the email" when there's no usable header row. Excel/XLS
   files should be saved as CSV first. */
export function mapContactRows(rows: string[][]): ContactRow[] {
  if (!rows.length) return [];
  const norm = (s: string) => s.trim().toLowerCase();
  const head = rows[0].map(norm);
  // Match a header exactly, or (for Constant Contact) ignoring a location suffix
  // like " - home" / " - business" so "City - Home" still matches "city".
  const find = (...names: string[]) => head.findIndex((h) => {
    const base = h.replace(/\s*-\s*(home|business|work|other|primary)\s*$/i, "").trim();
    return names.includes(h) || names.includes(base);
  });
  const iEmail = find("email", "email address", "e-mail", "emailaddress");

  const get = (r: string[], i: number) => (i >= 0 && i < r.length ? r[i].trim() : "");

  if (iEmail !== -1) {
    const iName = find("name", "full name");
    const iFirst = find("first name", "firstname");
    const iLast = find("last name", "lastname");
    const iPhone = find("phone", "phone number", "phonenumber", "mobile", "tel", "phone - mobile", "phone number - mobile");
    const iPhone2 = find("phone - other", "phone number - other", "secondary phone", "phone - work", "phone - business");
    const iLang = find("language combination", "language", "languages", "language pair");
    const iTrainings = find("what trainings would you like to see offered?", "trainings", "trainings requested");
    const iStatus = find("email status", "status", "contact status");
    const iPermission = find("email permission status", "permission", "permission status");
    const iStreet = find("street address line 1", "street", "address", "address line 1", "street address");
    const iCity = find("city");
    const iState = find("state/province", "state", "province", "state / province");
    const iZip = find("zip/postal code", "zip", "postal code", "zip code", "zip / postal code");
    const iCountry = find("country");
    const iCompany = find("company name", "company", "organization");
    const iJob = find("job title", "title");
    const iBirthday = find("birthday", "birth date", "dob");
    const iAnniv = find("anniversary");
    const iSmsNum = find("sms number", "sms");
    const iSmsStatus = find("sms status");
    const iCustom = find("custom field 1", "custom field", "custom");
    const iNotes = find("notes", "note");
    const iSource = find("source name", "source", "origin");
    const iLists = find("email lists", "lists", "list", "email list", "tags");
    const iDate = find("signup", "signed up", "signed up date", "date", "created", "createdat", "created at", "subscribed");

    return rows.slice(1).map((r) => {
      const first = get(r, iFirst);
      const last = get(r, iLast);
      const dateStr = get(r, iDate);
      const d = dateStr ? new Date(dateStr) : null;
      const statusRaw = get(r, iStatus).toLowerCase();
      const listsCell = get(r, iLists);
      return {
        email: get(r, iEmail),
        firstName: first,
        lastName: last,
        name: get(r, iName) || `${first} ${last}`.trim(),
        phone: get(r, iPhone),
        phoneOther: get(r, iPhone2),
        languageCombination: get(r, iLang),
        trainingsRequested: get(r, iTrainings),
        permission: get(r, iPermission),
        unsubscribed: /unsub|opt.?out|removed|bounce|do not/i.test(statusRaw),
        street: get(r, iStreet),
        city: get(r, iCity),
        state: get(r, iState),
        zip: get(r, iZip),
        country: get(r, iCountry),
        company: get(r, iCompany),
        jobTitle: get(r, iJob),
        birthday: get(r, iBirthday),
        anniversary: get(r, iAnniv),
        smsNumber: get(r, iSmsNum),
        smsStatus: get(r, iSmsStatus),
        customField: get(r, iCustom),
        notes: get(r, iNotes),
        source: get(r, iSource),
        listNames: listsCell ? listsCell.split(/[,;|]/).map((s) => s.trim()).filter(Boolean) : [],
        createdAt: d && !isNaN(d.getTime()) ? d : undefined,
      };
    });
  }

  // No header/email column: treat the @-bearing cell (or first cell) as email.
  return rows.map((r) => {
    const cell = r.find((c) => c.includes("@")) ?? r[0] ?? "";
    return { email: cell.trim(), firstName: "", lastName: "", name: "", phone: "", phoneOther: "", languageCombination: "", trainingsRequested: "", permission: "", unsubscribed: false, street: "", city: "", state: "", zip: "", country: "", company: "", jobTitle: "", birthday: "", anniversary: "", smsNumber: "", smsStatus: "", customField: "", notes: "", source: "", listNames: [] };
  });
}

/* Keep only the keys that carry a non-empty value, so we never write empty
   strings for columns a given CSV didn't include. */
export function contactFieldsFrom(r: ContactRow): Record<string, string> {
  const fields: Record<string, string> = {
    phoneOther: r.phoneOther, trainingsRequested: r.trainingsRequested, permission: r.permission,
    street: r.street, city: r.city, state: r.state, zip: r.zip, country: r.country,
    company: r.company, jobTitle: r.jobTitle, birthday: r.birthday, anniversary: r.anniversary,
    smsNumber: r.smsNumber, smsStatus: r.smsStatus, customField: r.customField, notes: r.notes, source: r.source,
  };
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(fields)) if (v && v.trim()) out[k] = v.trim();
  return out;
}
