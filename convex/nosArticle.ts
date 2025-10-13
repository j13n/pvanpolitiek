import { generateObject } from 'ai'
import { v } from 'convex/values'
import z from 'zod'
import { internal } from './_generated/api'
import type { Id } from './_generated/dataModel'
import {
  internalAction,
  internalMutation,
  internalQuery,
  query,
} from './_generated/server'
import { openaiClient } from './lib/openai'
import { TextItem } from './types/nos'

export const list = query({
  args: {},
  handler: async (ctx) => {
    const articles = await ctx.db
      .query('nosArticle')
      .withIndex('status', (q) => q.eq('status', 'analyzed'))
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
            analysis: articleData?.analysis,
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
      const articleData = await ctx.db
        .query('nosArticleData')
        .withIndex('nosArticleId', (q) => q.eq('nosArticleId', article._id))
        .unique()
      return {
        ...article,
        data: articleData,
      }
    }

    return article
  },
})

// Analyze article
const analyzeArticleSchema = z.object({
  generalSummary: z.object({
    averageScore: z
      .number()
      .min(-1)
      .max(1)
      .describe(
        'Gemiddelde sentiment-score van het hele artikel, tussen -1 (zeer negatief) en +1 (zeer positief)',
      ),
    sentiment: z
      .enum(['positief', 'negatief', 'neutraal'])
      .describe('Algemene sentiment van het artikel'),

    explanation: z
      .string()
      .describe(
        'Korte beschrijving (1–2 zinnen) waarom deze sentiment is toegekend',
      ),
  }),
  targetedSummary: z
    .record(
      z.string().describe('Het sleutelwoord waarop sentiment is gemeten'),
      z.object({
        averageScore: z
          .number()
          .min(-1)
          .max(1)
          .describe(
            'Gemiddelde sentiment-score voor dit sleutelwoord, tussen -1 en +1',
          ),
        sentiment: z
          .enum(['positief', 'negatief', 'neutraal'])
          .describe('Samengevat sentiment richting dit sleutelwoord'),

        explanation: z
          .string()
          .describe(
            'Korte beschrijving (1–2 zinnen) waarom dit sentiment richting dit sleutelwoord is toegekend',
          ),
      }),
    )
    .describe('Overzicht van gericht sentiment per sleutelwoord'),
  politicalBiasSummary: z.object({
    averageScore: z
      .number()
      .min(-1)
      .max(1)
      .describe(
        'Gemiddelde politieke vooringenomenheid tussen -1 (links) en +1 (rechts)',
      ),
    sentiment: z
      .enum(['links', 'rechts', 'neutraal'])
      .describe('Overheersende politieke vooringenomenheid van het artikel'),
    explanation: z
      .string()
      .describe(
        'Korte beschrijving (1–2 zinnen) waarom deze politieke vooringenomenheid is toegekend',
      ),
  }),
})

export const analyzeTextItemSchema = z.object({
  generalSentiment: z
    .object({
      score: z
        .number()
        .min(-1)
        .max(1)
        .describe(
          'Numerieke score tussen -1 (zeer negatief) en +1 (zeer positief) die de sterkte van het sentiment weergeeft.',
        ),
      sentiment: z
        .enum(['positief', 'negatief', 'neutraal'])
        .describe(
          'Algemene sentiment van deze paragraaf: positief, negatief of neutraal.',
        ),

      explanation: z
        .string()
        .describe(
          'Korte uitleg (1–2 zinnen) waarom dit sentiment is toegekend.',
        ),
    })
    .describe('De algemene toon en intensiteit van de paragraaf.'),

  targetedSentiment: z
    .record(
      z.string(),
      z.object({
        score: z
          .number()
          .min(-1)
          .max(1)
          .describe(
            'Numerieke score tussen -1 (zeer negatief) en +1 (zeer positief). Als het sleutelwoord niet voorkomt, gebruik 0.',
          ),
        sentiment: z
          .enum(['positief', 'negatief', 'neutraal'])
          .describe(
            "Sentiment richting dit specifieke sleutelwoord. Als het sleutelwoord niet voorkomt, gebruik 'neutraal'.",
          ),

        explanation: z
          .string()
          .describe(
            'Korte uitleg (1–2 zinnen) waarom dit sentiment richting dit sleutelwoord is toegekend.',
          ),
      }),
    )
    .describe(
      'Sentimentanalyse per sleutelwoord dat in de paragraaf voorkomt (of neutraal als het niet voorkomt).',
    ),

  politicalBias: z
    .object({
      score: z
        .number()
        .min(-1)
        .max(1)
        .describe(
          'Numerieke waarde tussen -1 (duidelijk links) en +1 (duidelijk rechts).',
        ),
      sentiment: z
        .enum(['links', 'rechts', 'neutraal'])
        .describe(
          'Politieke vooringenomenheid van de paragraaf: links, rechts of neutraal.',
        ),
      explanation: z
        .string()
        .describe(
          'Korte uitleg (1–2 zinnen) waarom deze politieke vooringenomenheid richting deze paragraaf is toegekend.',
        ),
    })
    .describe(
      'Analyse van de politieke of ideologische vooringenomenheid richting deze paragraaf.',
    ),
})

export const queryUnanalyzedArticles = internalQuery({
  args: {},
  handler: async (ctx) => {
    const articles = await ctx.db
      .query('nosArticle')
      .withIndex('status_and_analyzedAt', (q) =>
        q.eq('status', 'stored').eq('analyzedAt', undefined),
      )
      .collect()

    const articlesWithData = []
    for (const article of articles) {
      const articleData = await ctx.db
        .query('nosArticleData')
        .withIndex('nosArticleId', (q) => q.eq('nosArticleId', article._id))
        .unique()
      if (articleData) {
        articlesWithData.push({
          ...article,
          data: articleData,
        })
      }
    }

    return articlesWithData
  },
})

export const queryArticleToAnalyze = internalQuery({
  args: {
    nosArticleId: v.string(),
  },
  handler: async (ctx, { nosArticleId }) => {
    const articleWithData = [] // I'll work with arrays so the rest of the code is easier
    const article = await ctx.db.get(nosArticleId as Id<'nosArticle'>)
    if (article) {
      const articleData = await ctx.db
        .query('nosArticleData')
        .withIndex('nosArticleId', (q) => q.eq('nosArticleId', article?._id))
        .unique()
      if (articleData) {
        articleWithData.push({
          ...article,
          data: articleData,
        })
      }
    }
    return articleWithData
  },
})

async function analyzeTextItem(item: TextItem, keywords: string[]) {
  const prompt = `
    Analyseer de onderstaande tekst op drie niveaus:

    **Algemene sentiment** - negatief, neutraal of positief, met een score tussen -1 en +1.
    **Gericht sentiment** - bepaal voor elk van deze sleutelwoorden het sentiment (negatief, neutraal of positief, score tussen -1 en +1). Als een sleutelwoord niet voorkomt in de tekst, geef dan 'neutraal' en score 0.:
${keywords.map((k) => `- ${k}`).join('\n')}
    **Politieke vooringenomenheid** - geef aan of de tekst politiek gezien overwegend links, rechts of neutraal is, met een score tussen -1 en +1. Score gebaseerd op de Nederlandse politieke context, waarbij -1 extreem links en +1 extreem rechts vertegenwoordigt.

    Tekst:
    ${item.text}
    `.trim()

  const { object } = await generateObject({
    model: openaiClient('gpt-4.1-mini'),
    schema: analyzeTextItemSchema,
    prompt,
  })

  return object
}

export const saveArticleDataAnalysis = internalMutation({
  args: v.object({
    articleId: v.id('nosArticle'),
    articleDataId: v.id('nosArticleData'),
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
    analysis: v.object({
      generalSummary: v.object({
        sentiment: v.union(
          v.literal('positief'),
          v.literal('negatief'),
          v.literal('neutraal'),
        ),
        averageScore: v.number(),
        explanation: v.string(),
      }),
      targetedSummary: v.record(
        v.string(),
        v.object({
          sentiment: v.union(
            v.literal('positief'),
            v.literal('negatief'),
            v.literal('neutraal'),
          ),
          averageScore: v.number(),
          explanation: v.string(),
        }),
      ),
      politicalBiasSummary: v.object({
        averageScore: v.number(),
        sentiment: v.union(
          v.literal('links'),
          v.literal('rechts'),
          v.literal('neutraal'),
        ),
        explanation: v.string(),
      }),
    }),
  }),
  handler: async (ctx, { articleId, articleDataId, ...articleData }) => {
    await Promise.all([
      ctx.db.patch(articleDataId, articleData),
      ctx.db.patch(articleId, { analyzedAt: new Date().toISOString() }),
    ])
  },
})

export const analyzeArticles = internalAction({
  args: {
    nosArticleId: v.optional(v.string()),
  },
  handler: async (ctx, { nosArticleId }) => {
    let articlesToAnalyze = []
    if (nosArticleId) {
      const articleToAnalyze = await ctx.runQuery(
        internal.nosArticle.queryArticleToAnalyze,
        {
          nosArticleId,
        },
      )
      articlesToAnalyze.push(...articleToAnalyze)
    } else {
      // get all articles that are not analyzed
      const unAnalyzedArticles = await ctx.runQuery(
        internal.nosArticle.queryUnanalyzedArticles,
      )
      articlesToAnalyze.push(...unAnalyzedArticles)
    }
    // analyze each article

    for (const article of articlesToAnalyze) {
      const items = article.data.items
      const itemsWithAnalysis = []
      for (const item of items) {
        if (item.type === 'text') {
          const analysis = await analyzeTextItem(
            item as TextItem,
            article.data.keywords,
          )
          itemsWithAnalysis.push({
            ...item,
            analysis,
          })
        } else {
          itemsWithAnalysis.push({
            ...item,
            analysis: undefined,
          })
        }
      }

      const prompt = `
        Analyseer de uitkomsten van de paragraaf-analyses en maak een samenvatting voor het hele artikel.

        **Algemene sentiment** - negatief, neutraal of positief, met een score tussen -1 en +1.
        **Gericht sentiment** - bepaal voor elk van deze sleutelwoorden het sentiment (negatief, neutraal of positief, score tussen -1 en +1). Als een sleutelwoord niet voorkomt in de tekst, geef dan 'neutraal' en score 0.:
        ${article.data.keywords.map((k) => `- ${k}`).join('\n')}
        **Politieke vooringenomenheid** - geef aan of de tekst politiek gezien overwegend links, rechts of neutraal is, met een score tussen -1 en +1. Score gebaseerd op de Nederlandse politieke context, waarbij -1 extreem links en +1 extreem rechts vertegenwoordigt.

        Paragraaf analyses:
        ${JSON.stringify(
          itemsWithAnalysis
            .filter((item) => item.analysis)
            .map((item) => item.analysis),
          null,
          2,
        )}
        `.trim()

      const { object: analysis } = await generateObject({
        model: openaiClient('gpt-4.1'),
        schema: analyzeArticleSchema,
        prompt,
      })

      // save the analysis to the database
      await ctx.runMutation(internal.nosArticle.saveArticleDataAnalysis, {
        articleId: article._id,
        articleDataId: article.data._id,
        items: itemsWithAnalysis,
        analysis,
      })
    }

    return 'ok'
  },
})
