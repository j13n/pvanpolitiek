import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

export default defineSchema({
  nosArticle: defineTable({
    url: v.string(),
    fetchedAt: v.string(),
    status: v.union(
      v.literal('stored'), // Full article data stored
      v.literal('skipped'), // Checked but not nieuws
      v.literal('error'), // Failed to parse
    ),
    skipReason: v.optional(v.string()),
  })
    .index('url', ['url'])
    .index('status', ['status']),

  nosArticleData: defineTable({
    id: v.number(),
    bios: v.array(
      v.object({
        id: v.string(),
        name: v.string(),
        description: v.string(),
        socials: v.array(
          v.object({
            label: v.string(),
            type: v.string(),
            href: v.string(),
          }),
        ),
      }),
    ),
    type: v.string(),
    keywords: v.array(v.string()),
    shareImageSrc: v.string(),
    title: v.string(),
    description: v.string(),
    items: v.array(
      v.object({
        type: v.string(),
        text: v.string(),
      }),
    ),
    publishedAt: v.string(),
    modifiedAt: v.string(),
    categories: v.array(
      v.object({
        name: v.string(),
        label: v.string(),
        mainCategory: v.string(),
      }),
    ),

    // Relationships
    nosArticleId: v.id('nosArticle'),
  }).index('nosArticleId', ['nosArticleId']),

  nosChecks: defineTable({
    checkDescription: v.string(),
    checkResult: v.string(),
    checkReasoning: v.string(),
    checkedAt: v.string(),

    // Relationships
    nosArticleId: v.id('nosArticle'),
  }).index('nosArticleId', ['nosArticleId']),
})
