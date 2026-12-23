import { Employee, EmployeeStatus } from '../models/employee.model';

export const EMPLOYEE_GROUPS: readonly string[] = [
  'Engineering',
  'Product Management',
  'Finance & Accounting',
  'Human Resources',
  'Marketing & Brand',
  'Operations',
  'Sales & Partnerships',
  'Legal & Compliance',
  'Customer Success',
  'Data & Analytics',
];

export const EMPLOYEE_STATUSES: readonly EmployeeStatus[] = [
  'Active',
  'Probation',
  'On Leave',
  'Contract',
  'Inactive',
];

const FIRST_NAMES: readonly string[] = [
  'Aditya',
  'Budi',
  'Citra',
  'Dewi',
  'Eka',
  'Fajar',
  'Gita',
  'Hendra',
  'Indah',
  'Joko',
  'Kartika',
  'Lukman',
  'Maya',
  'Nadia',
  'Oscar',
  'Putri',
  'Rama',
  'Sari',
  'Taufik',
  'Utami',
  'Vina',
  'Wahyu',
  'Yusuf',
  'Zahra',
];

const LAST_NAMES: readonly string[] = [
  'Pratama',
  'Santoso',
  'Wijaya',
  'Kusuma',
  'Saputra',
  'Lestari',
  'Hidayat',
  'Nugroho',
  'Permata',
  'Rahmawati',
  'Setiawan',
  'Siregar',
  'Gunawan',
  'Halim',
  'Mahendra',
  'Purnama',
  'Utomo',
  'Wibowo',
  'Suharto',
  'Ramadhan',
];

const EMAIL_DOMAINS: readonly string[] = [
  'staffdesk.co.id',
  'workhub.id',
  'corpmail.com',
  'enterprise.io',
];

/**
 * Deterministic PRNG so generated mock data remains consistent across reloads and tests.
 */
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function padTwo(value: number): string {
  return value.toString().padStart(2, '0');
}

function formatIsoDateTime(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): string {
  return `${year}-${padTwo(month)}-${padTwo(day)}T${padTwo(hour)}:${padTwo(minute)}`;
}

export function createMockEmployees(count = 120): Employee[] {
  const random = createSeededRandom(20261223);
  const employees: Employee[] = [];
  const usedUsernames = new Set<string>();

  for (let i = 0; i < count; i++) {
    const firstName = FIRST_NAMES[Math.floor(random() * FIRST_NAMES.length)];
    const lastName = LAST_NAMES[Math.floor(random() * LAST_NAMES.length)];
    const baseUsername = `${firstName.toLowerCase()}.${lastName.toLowerCase()}`;
    let username = baseUsername;
    let suffix = 1;

    while (usedUsernames.has(username)) {
      suffix += 1;
      username = `${baseUsername}${suffix}`;
    }
    usedUsernames.add(username);

    const domain = EMAIL_DOMAINS[i % EMAIL_DOMAINS.length];
    const email = `${username}@${domain}`;

    const birthYear = 1978 + Math.floor(random() * 25); // 1978..2002
    const birthMonth = 1 + Math.floor(random() * 12);
    const birthDay = 1 + Math.floor(random() * 28);
    const birthHour = Math.floor(random() * 24);
    const birthMinute = Math.floor(random() * 12) * 5;
    const birthDate = formatIsoDateTime(birthYear, birthMonth, birthDay, birthHour, birthMinute);

    // Salary in IDR between 6,500,000.00 and 38,500,000.00 with occasional .50 cents
    const salaryBase = 6_500_000 + Math.floor(random() * 64) * 500_000;
    const cents = i % 5 === 0 ? 0.5 : 0;
    const basicSalary = salaryBase + cents;

    // Weight Active higher while still covering all 5 statuses thoroughly
    const statusRoll = random();
    let status: EmployeeStatus;
    if (statusRoll < 0.55) {
      status = 'Active';
    } else if (statusRoll < 0.72) {
      status = 'Probation';
    } else if (statusRoll < 0.84) {
      status = 'Contract';
    } else if (statusRoll < 0.93) {
      status = 'On Leave';
    } else {
      status = 'Inactive';
    }

    const group = EMPLOYEE_GROUPS[i % EMPLOYEE_GROUPS.length];

    const descYear = 2023 + Math.floor(random() * 4); // 2023..2026
    const descMonth = 1 + Math.floor(random() * 12);
    const descDay = 1 + Math.floor(random() * 28);
    const descHour = 8 + Math.floor(random() * 10);
    const descMinute = Math.floor(random() * 12) * 5;
    const description = formatIsoDateTime(descYear, descMonth, descDay, descHour, descMinute);

    employees.push({
      username,
      firstName,
      lastName,
      email,
      birthDate,
      basicSalary,
      status,
      group,
      description,
    });
  }

  return employees;
}
