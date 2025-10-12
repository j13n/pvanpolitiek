import { v } from 'convex/values'
import type { Id } from './_generated/dataModel'
import { query } from './_generated/server'

export const list = query({
  args: {},
  handler: async (ctx) => {
    const articles = await ctx.db
      .query('nosArticle')
      .withIndex('status', (q) => q.eq('status', 'stored'))
      .order('desc')
      .take(30)
    const articlesWithData = await Promise.all(
      articles.map(async (article) => {
        const articleData = await ctx.db
          .query('nosArticleData')
          .withIndex('nosArticleId', (q) => q.eq('nosArticleId', article._id))
          .unique()
        return {
          ...article,
          data: {
            title: articleData?.title,
            description: articleData?.description,
            publishedAt: articleData?.publishedAt,
            modifiedAt: articleData?.modifiedAt,
            categories: articleData?.categories,
            items: articleData?.items,
          },
        }
      }),
    )
    return articlesWithData
  },
})

export const get = query({
  args: {
    articleId: v.string(),
  },
  handler: async (ctx, { articleId }) => {
    const article = await ctx.db.get(articleId as Id<'nosArticle'>)
    if (article) {
      const [articleData, checks] = await Promise.all([
        ctx.db
          .query('nosArticleData')
          .withIndex('nosArticleId', (q) => q.eq('nosArticleId', article._id))
          .unique(),
        ctx.db.query('nosChecks').withIndex('nosArticleId').collect(),
      ])
      return {
        ...article,
        data: articleData,
        checks,
      }
    }

    return article
  },
})
