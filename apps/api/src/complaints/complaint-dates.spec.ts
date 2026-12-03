import { addBusinessDays, complaintCode } from './complaint-dates';

describe('complaint dates', () => {
  it('salta fines de semana', () => {
    // viernes 4 dic 2026 + 1 dia habil = lunes 7
    expect(addBusinessDays(new Date('2026-12-04T12:00:00Z'), 1).toISOString()).toBe('2026-12-07T12:00:00.000Z');
  });
  it('15 dias habiles son 3 semanas', () => {
    expect(addBusinessDays(new Date('2026-12-02T12:00:00Z'), 15).toISOString()).toBe('2026-12-23T12:00:00.000Z');
  });
  it('arma el codigo correlativo', () => {
    expect(complaintCode(7, new Date('2026-12-02T12:00:00Z'))).toBe('LR-2026-000007');
  });
});
