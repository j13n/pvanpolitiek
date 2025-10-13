import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

export default defineSchema({
  nosArticle: defineTable({
    url: v.string(),
    fetchedAt: v.string(),
    status: v.union(
      v.literal('analyzed'), // Full article data analyzed
      v.literal('stored'), // Full article data stored
      v.literal('skipped'), // Checked but not nieuws
      v.literal('error'), // Failed to parse
    ),
    skipReason: v.optional(v.string()),
    analyzedAt: v.optional(v.string()),
  })
    .index('url', ['url'])
    .index('status', ['status'])
    .index('status_and_analyzedAt', ['status', 'analyzedAt']),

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
        id: v.string(),
        type: v.union(v.literal('text'), v.literal('title')),
        text: v.string(),
        analysis: v.optional(
          v.object({
            generalSentiment: v.object({
              score: v.number(),
              sentiment: v.union(
                v.literal('positief'),
                v.literal('negatief'),
                v.literal('neutraal'),
              ),
              explanation: v.string(),
            }),
            targetedSentiment: v.record(
              v.string(),
              v.object({
                score: v.number(),
                sentiment: v.union(
                  v.literal('positief'),
                  v.literal('negatief'),
                  v.literal('neutraal'),
                ),
                explanation: v.string(),
              }),
            ),
            politicalBias: v.object({
              score: v.number(),
              sentiment: v.union(
                v.literal('links'),
                v.literal('rechts'),
                v.literal('neutraal'),
              ),
              explanation: v.string(),
            }),
          }),
        ),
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

    // Analysis
    analysis: v.optional(
      v.object({
        generalSummary: v.object({
          averageScore: v.number(),
          sentiment: v.union(
            v.literal('positief'),
            v.literal('negatief'),
            v.literal('neutraal'),
          ),
          explanation: v.string(),
        }),
        targetedSummary: v.record(
          v.string(),
          v.object({
            averageScore: v.number(),
            sentiment: v.union(
              v.literal('positief'),
              v.literal('negatief'),
              v.literal('neutraal'),
            ),
            explanation: v.string(),
          }),
        ),
        politicalBiasSummary: v.object({
          sentiment: v.union(
            v.literal('links'),
            v.literal('rechts'),
            v.literal('neutraal'),
          ),
          averageScore: v.number(),
          explanation: v.string(),
        }),
      }),
    ),

    // Relationships
    nosArticleId: v.id('nosArticle'),
  }).index('nosArticleId', ['nosArticleId']),
})
