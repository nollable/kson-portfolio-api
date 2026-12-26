import { describe, expect, it } from 'vitest'
import type { Project } from '../../api/types'
import { groupOf, moveItem, reorder } from './projectOrder'

function project(slug: string, overrides: Partial<Project> = {}): Project {
  return {
    slug,
    title: slug,
    summary: '',
    description: null,
    techStack: [],
    repoUrl: null,
    demoUrl: null,
    status: 'ACTIVE',
    featured: false,
    sortOrder: 0,
    createdAt: '2026-01-01T10:00:00Z',
    updatedAt: '2026-01-01T10:00:00Z',
    version: 0,
    imageUrl: null,
    summaryEn: '',
    descriptionEn: '',
    ...overrides,
  }
}

describe('moveItem', () => {
  it('moves an item down the list', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd'])
  })

  it('moves an item up the list', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c'])
  })

  it('keeps the order when the position is unchanged', () => {
    expect(moveItem(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'b', 'c'])
  })

  it('does not change the original list', () => {
    const items = ['a', 'b', 'c']
    moveItem(items, 0, 2)
    expect(items).toEqual(['a', 'b', 'c'])
  })
})

describe('groupOf', () => {
  it('places an archived project in archived even when it is featured', () => {
    expect(groupOf(project('a', { status: 'ARCHIVED', featured: true }))).toBe('archived')
  })
})

describe('reorder', () => {
  it('moves only within the group and renumbers the whole list', () => {
    const projects = [
      project('featured', { featured: true }),
      project('first'),
      project('second'),
      project('archived', { status: 'ARCHIVED' }),
    ]

    const result = reorder(projects, 'normal', 0, 1)

    expect(result.map((p) => [p.slug, p.sortOrder])).toEqual([
      ['featured', 0],
      ['second', 1],
      ['first', 2],
      ['archived', 3],
    ])
  })
})
