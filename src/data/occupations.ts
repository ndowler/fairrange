/**
 * Bundled occupation index — offline fallback for title→SOC resolution and
 * the seed corpus for demo mode. Live mode uses O*NET Web Services keyword
 * search instead (src/lib/soc/onet.ts); this index covers common SMB titles
 * so the product works end to end without keys.
 *
 * SOC codes are 2018 SOC. Descriptions paraphrase O*NET/OEWS definitions.
 */

export interface Occupation {
  soc: string;
  title: string;
  altTitles: string[];
  description: string;
}

export const OCCUPATIONS: Occupation[] = [
  {
    soc: "49-1011",
    title: "First-Line Supervisors of Mechanics, Installers, and Repairers",
    altTitles: ["maintenance supervisor", "maintenance manager", "facilities maintenance supervisor", "mechanical supervisor", "service manager"],
    description: "Directly supervise and coordinate the activities of mechanics, installers, and repairers, including facilities maintenance staff.",
  },
  {
    soc: "43-1011",
    title: "First-Line Supervisors of Office and Administrative Support Workers",
    altTitles: ["office manager", "administrative supervisor", "office supervisor", "front office manager", "administrative services supervisor"],
    description: "Directly supervise and coordinate the activities of clerical and administrative support workers.",
  },
  {
    soc: "11-3121",
    title: "Human Resources Managers",
    altTitles: ["hr manager", "human resources director", "people operations manager", "hr business partner manager", "director of people"],
    description: "Plan, direct, or coordinate human resources activities and staff of an organization.",
  },
  {
    soc: "13-1071",
    title: "Human Resources Specialists",
    altTitles: ["hr specialist", "hr generalist", "recruiter", "talent acquisition specialist", "hr coordinator", "people operations specialist"],
    description: "Recruit, screen, interview, or place individuals within an organization; handle employee relations, compensation, and benefits tasks.",
  },
  {
    soc: "43-3031",
    title: "Bookkeeping, Accounting, and Auditing Clerks",
    altTitles: ["bookkeeper", "accounting clerk", "accounts payable clerk", "accounts receivable clerk", "full charge bookkeeper"],
    description: "Compute, classify, and record numerical data to keep financial records complete.",
  },
  {
    soc: "13-2011",
    title: "Accountants and Auditors",
    altTitles: ["accountant", "staff accountant", "senior accountant", "auditor", "cpa", "controller (small office)"],
    description: "Examine, analyze, and interpret accounting records; prepare financial statements and assess financial operations.",
  },
  {
    soc: "29-1141",
    title: "Registered Nurses",
    altTitles: ["registered nurse", "rn", "staff nurse", "clinic nurse", "charge nurse"],
    description: "Assess patient health problems and needs, develop and implement nursing care plans, and maintain medical records.",
  },
  {
    soc: "31-9092",
    title: "Medical Assistants",
    altTitles: ["medical assistant", "clinical assistant", "certified medical assistant", "ma"],
    description: "Perform administrative and certain clinical duties under the direction of a physician.",
  },
  {
    soc: "29-2052",
    title: "Pharmacy Technicians",
    altTitles: ["pharmacy technician", "pharmacy tech", "certified pharmacy technician"],
    description: "Prepare medications under the direction of a pharmacist; measure, mix, count out, label, and record dosages.",
  },
  {
    soc: "51-1011",
    title: "First-Line Supervisors of Production and Operating Workers",
    altTitles: ["production supervisor", "manufacturing supervisor", "shift supervisor", "plant floor supervisor", "assembly supervisor"],
    description: "Directly supervise and coordinate the activities of production and operating workers, such as inspectors, machine setters, and fabricators.",
  },
  {
    soc: "11-1021",
    title: "General and Operations Managers",
    altTitles: ["operations manager", "general manager", "branch manager", "business manager", "gm", "director of operations"],
    description: "Plan, direct, or coordinate the operations of organizations; duties include formulating policies and managing daily operations.",
  },
  {
    soc: "43-4051",
    title: "Customer Service Representatives",
    altTitles: ["customer service representative", "csr", "customer support specialist", "client services representative", "call center representative"],
    description: "Interact with customers to provide information, take orders, and resolve complaints.",
  },
  {
    soc: "43-6014",
    title: "Secretaries and Administrative Assistants (Except Legal, Medical, and Executive)",
    altTitles: ["administrative assistant", "admin assistant", "office assistant", "receptionist-administrator", "office administrator"],
    description: "Perform routine administrative functions such as drafting correspondence, scheduling appointments, and organizing files.",
  },
  {
    soc: "41-3091",
    title: "Sales Representatives of Services (Except Advertising, Insurance, Financial, and Travel)",
    altTitles: ["sales representative", "account executive (services)", "business development representative", "outside sales representative"],
    description: "Sell services to individuals or businesses, such as support services, maintenance contracts, or business services.",
  },
  {
    soc: "15-1252",
    title: "Software Developers",
    altTitles: ["software developer", "software engineer", "full stack developer", "backend developer", "web developer (applications)"],
    description: "Research, design, and develop computer and network software or specialized utility programs.",
  },
  {
    soc: "43-5071",
    title: "Shipping, Receiving, and Inventory Clerks",
    altTitles: ["shipping clerk", "receiving clerk", "inventory clerk", "warehouse clerk", "logistics clerk"],
    description: "Verify and maintain records on incoming and outgoing shipments and prepare items for shipment.",
  },
  {
    soc: "37-1011",
    title: "First-Line Supervisors of Housekeeping and Janitorial Workers",
    altTitles: ["housekeeping supervisor", "janitorial supervisor", "custodial supervisor", "environmental services supervisor"],
    description: "Directly supervise and coordinate work activities of cleaning personnel.",
  },
  {
    soc: "35-1012",
    title: "First-Line Supervisors of Food Preparation and Serving Workers",
    altTitles: ["restaurant shift supervisor", "kitchen supervisor", "food service supervisor", "front of house supervisor"],
    description: "Directly supervise and coordinate activities of workers engaged in preparing and serving food.",
  },
  {
    soc: "23-2011",
    title: "Paralegals and Legal Assistants",
    altTitles: ["paralegal", "legal assistant", "litigation paralegal", "corporate paralegal"],
    description: "Assist lawyers by investigating facts, preparing legal documents, and researching legal precedent.",
  },
  {
    soc: "13-1161",
    title: "Market Research Analysts and Marketing Specialists",
    altTitles: ["marketing specialist", "marketing coordinator", "digital marketing specialist", "market research analyst"],
    description: "Research market conditions and develop marketing campaigns for products and services.",
  },
];

export function findOccupation(soc: string): Occupation | undefined {
  return OCCUPATIONS.find((o) => o.soc === soc);
}
