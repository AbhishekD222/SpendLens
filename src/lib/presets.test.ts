import { describe, expect, it } from 'vitest';
import { analyzePortfolio } from './costEngine';
import { WORKLOAD_PRESETS } from './presets';
import { workloadLineSchema } from './schemas';

describe('WORKLOAD_PRESETS', () => {
  it('validates all preset lines against workloadLineSchema', () => {
    expect(WORKLOAD_PRESETS).toHaveLength(3);
    for (const preset of WORKLOAD_PRESETS) {
      expect(preset.lines.length).toBeGreaterThanOrEqual(1);
      for (const line of preset.lines) {
        const result = workloadLineSchema.safeParse(line);
        expect(result.success).toBe(true);
      }
    }
  });

  it('Frontier-Heavy SaaS triggers showMeterlineCta (monthlySavings > 1000)', () => {
    const saas = WORKLOAD_PRESETS.find((p) => p.id === 'frontier-heavy-saas');
    expect(saas).toBeDefined();
    const analysis = analyzePortfolio(saas!.lines);
    expect(analysis.monthlySavings).toBeGreaterThan(1000);
    expect(analysis.showMeterlineCta).toBe(true);
    expect(analysis.isAlreadyEfficient).toBe(false);
  });

  it('Already Lean Budget App triggers isAlreadyEfficient (monthlySavings < 50)', () => {
    const lean = WORKLOAD_PRESETS.find((p) => p.id === 'already-lean-budget');
    expect(lean).toBeDefined();
    const analysis = analyzePortfolio(lean!.lines);
    expect(analysis.monthlySavings).toBeLessThan(50);
    expect(analysis.isAlreadyEfficient).toBe(true);
    expect(analysis.showMeterlineCta).toBe(false);
  });

  it('Legacy Audit emits retired_model warning flag for magistral-medium', () => {
    const legacy = WORKLOAD_PRESETS.find((p) => p.id === 'legacy-audit');
    expect(legacy).toBeDefined();
    const analysis = analyzePortfolio(legacy!.lines);
    const retiredFlag = analysis.warnings.find(
      (w) => w.code === 'retired_model' && w.modelId === 'magistral-medium',
    );
    expect(retiredFlag).toBeDefined();
  });
});
