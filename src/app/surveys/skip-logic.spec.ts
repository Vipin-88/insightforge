import { rulesFor, skipRule, validateSkips } from './skip-logic';

describe('Survey skip logic', () => {
  const source = { id: 'q1', type: 'multipleChoiceSingle', choices: [{ id: 'yes', label: 'Yes' }] };
  const target = { id: 'q3', type: 'openText' };
  const rule = skipRule(source, 'yes', target.id);
  const question = { ...source, logic: [rule] };

  it('uses stable choice IDs and forward question IDs', () => {
    expect(rule.conditions.conditions[0].rightOperand.value).toBe('yes');
    expect(rule.actions[0].target).toBe('q3');
    expect(validateSkips([question, { id: 'q2' }, target])).toBe('');
  });

  it('prevents removing a target, moving it backwards or removing the chosen answer', () => {
    expect(validateSkips([question])).toContain('Remove');
    expect(validateSkips([target, question])).toContain('Remove');
    expect(validateSkips([{ ...question, choices: [] }, target])).toContain('Remove');
  });

  it('stores numeric scores and leaves external rules alone', () => {
    const nps = skipRule({ id: 'q1', type: 'nps' }, '0', target.id);
    expect(nps.conditions.conditions[0].rightOperand.value).toBe(0);
    expect(rulesFor({ ...source, logic: [{ id: 'external' }, rule] })).toEqual([rule]);
  });
});
