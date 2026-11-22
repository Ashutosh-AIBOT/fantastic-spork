import { describe, expect, it } from 'vitest'
import { jobLevel, levelOfName } from '../../../src/shared/system/job-levels'

describe('job levels from titles', () => {
  it.each([
    ['Software Engineering Intern, Summer 2026', 1], ['New Grad Machine Learning Engineer', 1], ['Junior Data Analyst', 2], ['Associate Product Designer', 2],
    ['Software Engineer', 3], ['Machine Learning Engineer', 3], ['Senior Backend Engineer', 4], ['Sr. Data Scientist', 4], ['Staff Software Engineer', 5],
    ['Principal Research Scientist', 5], ['Engineering Manager, Platform', 6], ['Director of Engineering', 6], ['VP, Sales', 6], ['Senior Product Manager', 4], ['Product Manager', 3]
  ])('%s is level %i', (title, level) => { expect(jobLevel(title)).toBe(level) })
  it('reads the level a profile name asks for', () => {
    expect(levelOfName('Level 2 – Junior')).toBe(2); expect(levelOfName('All levels')).toBeNull(); expect(levelOfName('Level 9')).toBeNull()
  })
})
