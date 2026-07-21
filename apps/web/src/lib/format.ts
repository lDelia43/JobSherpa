export function formatSalary(min: number | null, max: number | null): string {
  const fmt = (n: number) => n.toLocaleString('es-AR');
  if (min && max) return `USD ${fmt(min)}–${fmt(max)}`;
  if (min) return `USD ${fmt(min)}+`;
  if (max) return `hasta USD ${fmt(max)}`;
  return 'Salario a conversar';
}

export function timeAgo(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / (24 * 3600 * 1000));
  if (days <= 0) return 'hoy';
  if (days === 1) return 'hace 1 día';
  if (days < 7) return `hace ${days} días`;
  const weeks = Math.floor(days / 7);
  if (weeks === 1) return 'hace 1 semana';
  if (weeks < 5) return `hace ${weeks} semanas`;
  const months = Math.floor(days / 30);
  return months <= 1 ? 'hace 1 mes' : `hace ${months} meses`;
}
