import * as cheerio from 'cheerio'
import { v } from 'convex/values'
import { internal } from './_generated/api'
import { Doc } from './_generated/dataModel'
import {
  internalAction,
  internalMutation,
  internalQuery,
} from './_generated/server'
import { NosArticleData } from './types/nos'

const USER_AGENT = 'PVanPoliek/1.0'

type NosSitemapArticle = {
  url: string
  title: string
  publicationDate: string
  language: string
  publicationName: string
}

export const parseNosNewsSitemap = internalAction({
  args: {},
  handler: async (ctx) => {
    try {
      const response = await fetch('https://nos.nl/sitemap/news.xml', {
        headers: {
          'User-Agent': USER_AGENT,
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const xmlText = await response.text()

      // Load XML with xmlMode enabled
      const $ = cheerio.load(xmlText, { xmlMode: true })

      // Parse each <url> entry
      const articles = $('url')
        .map((i, el) => {
          const $el = $(el)

          return {
            url: $el.find('loc').text(),
            title: $el.find('news\\:title').text(), // Escape the colon
            publicationDate: $el.find('news\\:publication_date').text(),
            language: $el.find('news\\:language').text(),
            publicationName: $el.find('news\\:name').text(),
          }
        })
        .get()
        .filter((article) => article.url.startsWith('https://nos.nl/artikel')) // INFO: Beetje nasty dit maar ik wil alleen (voor nu) alleen artikelen van nos.nl parseren

      return {
        success: true,
        count: articles.length,
        articles,
      }
    } catch (error) {
      console.error('Error parsing sitemap:', error)
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to fetch the sitemap',
      }
    }
  },
})

export const parseNosNewsArticle = internalAction({
  args: {
    url: v.string(),
  },
  handler: async (ctx, { url }) => {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': USER_AGENT,
        },
      })
      const html = await response.text()

      const $ = cheerio.load(html)

      // Extract the __NEXT_DATA__ script content
      const nextDataScript = $('#__NEXT_DATA__').html()

      if (!nextDataScript) {
        throw new Error('__NEXT_DATA__ not found')
      }

      // Parse the JSON and extract the data key
      const nextData = JSON.parse(nextDataScript)
      const articleData: NosArticleData = nextData.props?.pageProps?.data

      if (!articleData) {
        throw new Error('Article data not found in __NEXT_DATA__')
      }

      return {
        success: true,
        article: articleData,
      }
    } catch (error) {
      console.error(error)
      return {
        success: false,
        error: 'Failed to parse the page',
      }
    }
  },
})

export const checkIfArticleIsAlreadyInDatabase = internalQuery({
  args: {
    url: v.string(),
  },
  handler: async (ctx, { url }) => {
    const article = await ctx.db
      .query('nosArticle')
      .withIndex('url', (q) => q.eq('url', url))
      .unique()
    return article
  },
})

export const saveNosArticleMetadata = internalMutation({
  args: v.object({
    url: v.string(),
    status: v.union(
      v.literal('stored'),
      v.literal('skipped'),
      v.literal('error'),
    ),
    skipReason: v.optional(v.string()),
  }),
  handler: async (ctx, args) => {
    const result = await ctx.db.insert('nosArticle', {
      ...args,
      fetchedAt: new Date().toISOString(),
    })

    return result
  },
})

export const saveNosArticle = internalMutation({
  args: v.object({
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
    keywords: v.array(v.string()),
    type: v.string(),
    shareImageSrc: v.string(),
    title: v.string(),
    description: v.string(),
    items: v.array(
      v.object({
        id: v.string(),
        type: v.union(v.literal('text'), v.literal('title')),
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
    nosArticleId: v.id('nosArticle'),
  }),
  handler: async (ctx, args) => {
    try {
      await ctx.db.insert('nosArticleData', args)
      return {
        success: true,
      }
    } catch (error) {
      console.error(error)
      return {
        success: false,
      }
    }
  },
})

export const parseNos = internalAction({
  args: {},
  handler: async (ctx) => {
    // Fetch all articles from the sitemap
    const articles: NosSitemapArticle[] = []
    try {
      const sitemap = await ctx.runAction(internal.parseNos.parseNosNewsSitemap)
      if (sitemap.success) {
        articles.push(...(sitemap.articles ?? []))
      } else {
        throw new Error(sitemap.error)
      }
    } catch (error) {
      console.error(error)
      return {
        error: 'Failed to parse the sitemap',
      }
    }

    // Loop through the articles and check if the article is already in the database
    for (const article of articles) {
      const articleInDatabase = await ctx.runQuery(
        internal.parseNos.checkIfArticleIsAlreadyInDatabase,
        { url: article.url },
      )
      // If the article is already in the database, skip it unless it is an error
      // TODO: Update the article if it has been modified
      if (articleInDatabase && articleInDatabase.status !== 'error') {
        continue
      } else {
        // If the article is not in the database, parse it
        const parsedArticle = await ctx.runAction(
          internal.parseNos.parseNosNewsArticle,
          { url: article.url },
        )

        // If the article is parsed successfully, save it to the database
        if (parsedArticle.success && parsedArticle.article) {
          const { article } = parsedArticle

          const newsArticle = article.categories.find(
            (category) => category.mainCategory === 'nieuws',
          )

          // Only save the article if it is a news article
          if (newsArticle) {
            // Save the article metadata
            const nosArticleId = await ctx.runMutation(
              internal.parseNos.saveNosArticleMetadata,
              {
                url: article.url,
                status: 'stored',
              },
            )

            // Prepare the data to save to the database
            const data: Omit<Doc<'nosArticleData'>, '_id' | '_creationTime'> = {
              id: article.id,
              bios: article.bios.map((bio) => ({
                id: bio.id,
                name: bio.name,
                description: bio.description,
                socials: bio.socials,
              })), // Don't need imagesByRatio
              type: article.type,
              keywords: article.keywords,
              shareImageSrc: article.shareImageSrc,
              title: article.title,
              description: article.description,
              items: article.items
                .filter((item) => item.type === 'text' || item.type === 'title')
                .map((item) => {
                  // item is now guaranteed to be TextItem or TitleItem
                  if (item.type === 'text') {
                    return {
                      id: item.id,
                      type: item.type as 'text',
                      text: item.text,
                    }
                  } else {
                    return {
                      id: item.id,
                      type: item.type as 'title',
                      text: item.title,
                    }
                  }
                }),
              publishedAt: article.publishedAt,
              modifiedAt: article.modifiedAt,
              categories: article.categories,
              nosArticleId,
            }

            // Save the article data
            await ctx.runMutation(internal.parseNos.saveNosArticle, data)
          } else {
            // Save the article metadata as skipped
            await ctx.runMutation(internal.parseNos.saveNosArticleMetadata, {
              url: article.url,
              status: 'skipped',
              skipReason: 'Not a news article',
            })
          }
        } else {
          // Save the article metadata as error
          await ctx.runMutation(internal.parseNos.saveNosArticleMetadata, {
            url: article.url,
            status: 'error',
            skipReason: parsedArticle.error,
          })

          throw new Error(parsedArticle.error)
        }
      }
    }

    return 'ok'
  },
})
