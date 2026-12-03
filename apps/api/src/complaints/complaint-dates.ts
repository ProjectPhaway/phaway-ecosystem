/** Suma dias habiles (lunes a viernes). No descuenta feriados: la fecha queda del lado seguro. */
export function addBusinessDays(from: Date, days: number): Date {
  const date = new Date(from);
  for (let left = days; left > 0; ) {
    date.setUTCDate(date.getUTCDate() + 1);
    const day = date.getUTCDay();
    if (day !== 0 && day !== 6) left -= 1;
  }
  return date;
}

export function complaintCode(number: number, createdAt: Date): string {
  return `LR-${createdAt.getUTCFullYear()}-${String(number).padStart(6, '0')}`;
}
