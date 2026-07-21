import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ── Retos técnicos ───────────────────────────────────────────────
// El testRunner envuelve la solución del usuario (__USER_CODE__) y corre en
// el sandbox de Piston. Imprime __JOBSHERPA_RESULT__{json} en la última línea.

const nodeRunner = `__USER_CODE__

let __now = 1000000;
Date.now = () => __now;

const results = [];
function test(name, fn) { try { fn(); results.push({ name, passed: true }); } catch (e) { results.push({ name, passed: false }); } }
function assert(cond) { if (!cond) throw new Error('fail'); }

test('permite hasta 5 llamadas en la ventana', () => {
  for (let i = 0; i < 5; i++) assert(isAllowed('u1') === true);
});
test('bloquea la sexta llamada dentro de la ventana', () => {
  assert(isAllowed('u1') === false);
});
test('usuarios distintos tienen limites independientes', () => {
  for (let i = 0; i < 5; i++) assert(isAllowed('u2') === true);
  assert(isAllowed('u2') === false);
});
test('pasada la ventana de 10s vuelve a permitir', () => {
  __now += 10001;
  assert(isAllowed('u1') === true);
});
console.log('__JOBSHERPA_RESULT__' + JSON.stringify({ results }));
`;

const pythonRunner = `__USER_CODE__

import json
results = []
def _test(name, fn):
    try:
        fn()
        results.append({"name": name, "passed": True})
    except Exception:
        results.append({"name": name, "passed": False})

_test("dedupe basico preservando orden", lambda: (_ for _ in ()).throw(AssertionError()) if dedupe([1, 2, 2, 3, 1]) != [1, 2, 3] else None)
_test("lista vacia devuelve vacia", lambda: (_ for _ in ()).throw(AssertionError()) if dedupe([]) != [] else None)
_test("strings preservando primera aparicion", lambda: (_ for _ in ()).throw(AssertionError()) if dedupe(["a", "b", "a", "c", "b"]) != ["a", "b", "c"] else None)
_test("todos iguales colapsan a uno", lambda: (_ for _ in ()).throw(AssertionError()) if dedupe([5, 5, 5, 5]) != [5] else None)
_test("sin duplicados queda igual", lambda: (_ for _ in ()).throw(AssertionError()) if dedupe([3, 1, 2]) != [3, 1, 2] else None)

print("__JOBSHERPA_RESULT__" + json.dumps({"results": results}))
`;

const tsRunner = `__USER_CODE__

const results: { name: string; passed: boolean }[] = [];
function test(name: string, fn: () => void) { try { fn(); results.push({ name, passed: true }); } catch { results.push({ name, passed: false }); } }
function assertEq(a: unknown, b: unknown) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error('fail'); }

test('agrupa numeros por paridad', () => {
  assertEq(groupBy([1, 2, 3, 4], (n: number) => (n % 2 === 0 ? 'par' : 'impar')), { impar: [1, 3], par: [2, 4] });
});
test('agrupa strings por inicial', () => {
  assertEq(groupBy(['ana', 'beto', 'aldo'], (s: string) => s[0]), { a: ['ana', 'aldo'], b: ['beto'] });
});
test('lista vacia devuelve objeto vacio', () => {
  assertEq(groupBy([], () => 'x'), {});
});
test('todas en un mismo grupo', () => {
  assertEq(groupBy([1, 2, 3], () => 'todos'), { todos: [1, 2, 3] });
});
console.log('__JOBSHERPA_RESULT__' + JSON.stringify({ results }));
`;

const challenges = [
  {
    id: 'node-rate-limiter',
    stack: 'Node.js',
    language: 'javascript',
    version: '*',
    title: 'Rate limiter',
    prompt:
      'Implementá isAllowed(userId): devuelve true si el usuario puede hacer la llamada, false si superó el límite de 5 llamadas por ventana de 10 segundos. Usá Date.now() para medir el tiempo.',
    starterCode: 'function isAllowed(userId) {\n  // tu solución acá\n}',
    testRunner: nodeRunner,
  },
  {
    id: 'python-dedupe',
    stack: 'Python',
    language: 'python',
    version: '*',
    title: 'Dedupe preservando orden',
    prompt:
      'Implementá dedupe(items): recibe una lista y devuelve una nueva lista sin duplicados, preservando el orden de la primera aparición de cada elemento.',
    starterCode: 'def dedupe(items):\n    # tu solución acá\n    pass',
    testRunner: pythonRunner,
  },
  {
    id: 'ts-group-by',
    stack: 'TypeScript',
    language: 'typescript',
    version: '*',
    title: 'groupBy tipado',
    prompt:
      'Implementá groupBy(items, keyFn): agrupa los elementos de un array según la clave que devuelve keyFn, retornando un objeto { clave: elementos[] }.',
    starterCode: 'function groupBy<T>(items: T[], keyFn: (item: T) => string): Record<string, T[]> {\n  // tu solución acá\n  return {};\n}',
    testRunner: tsRunner,
  },
];

// ── Vacantes de ejemplo ──────────────────────────────────────────
// source "seed": el dashboard tiene contenido antes de la primera ingesta real.

const day = 24 * 3600 * 1000;
const seedJobs = [
  {
    externalId: 'seed-1',
    title: 'Backend Developer Semi-Senior',
    company: 'Mercado Libre',
    description:
      'Sumate al equipo de plataforma de pagos. Vas a diseñar y mantener servicios de alta disponibilidad en Node.js, trabajando con colas de mensajería y una base PostgreSQL con millones de transacciones diarias. Buscamos a alguien cómodo con testing, observabilidad y buenas prácticas de API design. Trabajo remoto desde cualquier país de LatAm, pago en USD.',
    location: 'Remoto · LatAm',
    remote: true,
    salaryMin: 3500,
    salaryMax: 5200,
    stackTags: ['Node.js', 'TypeScript', 'PostgreSQL', 'AWS'],
    seniorityTag: 'ssr',
    postedAt: new Date(Date.now() - 2 * day),
  },
  {
    externalId: 'seed-2',
    title: 'Frontend Developer (Next.js)',
    company: 'Aerolab',
    description:
      'Estudio de producto buscando un frontend con ojo para el detalle. Vas a construir interfaces con Next.js y React para clientes internacionales, colaborando codo a codo con diseño. Valoramos animaciones cuidadas, accesibilidad y performance real en mobile. 100% remoto desde Argentina.',
    location: 'Remoto · Argentina',
    remote: true,
    salaryMin: 2800,
    salaryMax: 4000,
    stackTags: ['Next.js', 'React', 'TypeScript', 'Tailwind'],
    seniorityTag: 'ssr',
    postedAt: new Date(Date.now() - 4 * day),
  },
  {
    externalId: 'seed-3',
    title: 'Backend Engineer (NestJS)',
    company: 'Ualá',
    description:
      'Equipo de core banking. Desarrollarás APIs en NestJS que sostienen operaciones financieras críticas, con foco en consistencia de datos, idempotencia y trazabilidad. Ideal si te gusta el backend riguroso y el dominio fintech. Modalidad híbrida en Buenos Aires.',
    location: 'Buenos Aires · Híbrido',
    remote: false,
    salaryMin: 3200,
    salaryMax: 4600,
    stackTags: ['NestJS', 'TypeScript', 'PostgreSQL', 'Redis'],
    seniorityTag: 'ssr',
    postedAt: new Date(Date.now() - 7 * day),
  },
  {
    externalId: 'seed-4',
    title: 'Full Stack Developer',
    company: 'Rappi',
    description:
      'Equipo de growth. Vas a construir features end-to-end con React en el frontend y microservicios en Node.js, con experimentos A/B constantes y métricas de producto. Remoto desde LatAm.',
    location: 'Remoto · LatAm',
    remote: true,
    salaryMin: 3000,
    salaryMax: 4500,
    stackTags: ['React', 'Node.js', 'TypeScript', 'MongoDB'],
    seniorityTag: 'ssr',
    postedAt: new Date(Date.now() - 5 * day),
  },
  {
    externalId: 'seed-5',
    title: 'Senior Backend Engineer (Go)',
    company: 'Nubank',
    description:
      'Infraestructura de pagos instantáneos. Servicios en Go de altísimo throughput, arquitectura event-driven, Kubernetes. Buscamos seniors con experiencia en sistemas distribuidos. Remoto LatAm con pago en USD.',
    location: 'Remoto · LatAm',
    remote: true,
    salaryMin: 6000,
    salaryMax: 8500,
    stackTags: ['Go', 'Kubernetes', 'AWS', 'PostgreSQL'],
    seniorityTag: 'senior',
    postedAt: new Date(Date.now() - 1 * day),
  },
  {
    externalId: 'seed-6',
    title: 'Junior Frontend Developer',
    company: 'Etermax',
    description:
      'Equipo de juegos casuales. Vas a trabajar con React y TypeScript en interfaces de juego y paneles internos, con mentoría de developers seniors. Ideal primer o segundo trabajo. Híbrido en Buenos Aires.',
    location: 'Buenos Aires · Híbrido',
    remote: false,
    salaryMin: 1200,
    salaryMax: 1800,
    stackTags: ['React', 'TypeScript', 'JavaScript'],
    seniorityTag: 'junior',
    postedAt: new Date(Date.now() - 3 * day),
  },
  {
    externalId: 'seed-7',
    title: 'Data Engineer',
    company: 'Globant',
    description:
      'Pipelines de datos para clientes internacionales: Python, Airflow, dbt y warehouses en la nube. Remoto desde Argentina, proyectos en inglés.',
    location: 'Remoto · Argentina',
    remote: true,
    salaryMin: 2500,
    salaryMax: 3800,
    stackTags: ['Python', 'AWS', 'PostgreSQL'],
    seniorityTag: 'ssr',
    postedAt: new Date(Date.now() - 6 * day),
  },
  {
    externalId: 'seed-8',
    title: 'Senior Full Stack Engineer',
    company: 'Vercel (partner LatAm)',
    description:
      'Consultora partner buscando senior para producto SaaS: Next.js con server components, API en Node.js, Postgres. Full remoto, contrato en USD, no requiere sponsorship.',
    location: 'Remoto · LatAm',
    remote: true,
    salaryMin: 5500,
    salaryMax: 7500,
    stackTags: ['Next.js', 'React', 'Node.js', 'PostgreSQL'],
    seniorityTag: 'senior',
    postedAt: new Date(Date.now() - 2 * day),
  },
  {
    externalId: 'seed-9',
    title: 'Mobile Developer (React Native)',
    company: 'Pomelo',
    description:
      'Fintech infrastructure. App companion en React Native + TypeScript, integración con APIs de tarjetas y onboarding. Remoto LatAm.',
    location: 'Remoto · LatAm',
    remote: true,
    salaryMin: 3200,
    salaryMax: 4800,
    stackTags: ['React Native', 'TypeScript', 'GraphQL'],
    seniorityTag: 'ssr',
    postedAt: new Date(Date.now() - 8 * day),
  },
  {
    externalId: 'seed-10',
    title: 'Junior Backend Developer (Python)',
    company: 'CodigoDelSur',
    description:
      'Software factory con clientes de USA. Vas a desarrollar APIs con Python y Django, con code reviews constantes y camino de crecimiento claro. Remoto desde LatAm.',
    location: 'Remoto · LatAm',
    remote: true,
    salaryMin: 1100,
    salaryMax: 1700,
    stackTags: ['Python', 'Django', 'PostgreSQL'],
    seniorityTag: 'junior',
    postedAt: new Date(Date.now() - 9 * day),
  },
];

async function main() {
  for (const c of challenges) {
    await prisma.challenge.upsert({ where: { id: c.id }, update: c, create: c });
  }
  console.log(`Seed: ${challenges.length} retos técnicos`);

  for (const j of seedJobs) {
    const { externalId, ...data } = j;
    await prisma.job.upsert({
      where: { source_externalId: { source: 'seed', externalId } },
      update: data as never,
      create: { source: 'seed', externalId, url: 'https://example.com/posting', ...data } as never,
    });
  }
  console.log(`Seed: ${seedJobs.length} vacantes de ejemplo`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
