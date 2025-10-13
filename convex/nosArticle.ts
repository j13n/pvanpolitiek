import { generateObject, NoObjectGeneratedError } from 'ai'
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
    label: z
      .enum(['positief', 'negatief', 'neutraal'])
      .describe('Algemene toon van het artikel'),
    averageScore: z
      .number()
      .describe(
        'Gemiddelde sentiment-score van het hele artikel, tussen -1 (zeer negatief) en +1 (zeer positief)',
      ),
    explanation: z
      .string()
      .describe(
        'Korte beschrijving (1–2 zinnen) waarom deze toon is toegekend',
      ),
  }),
  targetedSummary: z
    .record(
      z.string(),
      z.object({
        keyword: z
          .string()
          .describe(
            'Het onderwerp of sleutelwoord waarop sentiment is gemeten',
          ),
        label: z
          .enum(['positief', 'negatief', 'neutraal'])
          .describe('Samengevat sentiment richting dit onderwerp'),
        averageScore: z
          .number()
          .describe(
            'Gemiddelde sentiment-score voor dit onderwerp, tussen -1 en +1',
          ),
        explanation: z
          .string()
          .describe(
            'Korte beschrijving (1–2 zinnen) waarom dit sentiment is toegekend',
          ),
      }),
    )
    .describe('Overzicht van gericht sentiment per onderwerp/sleutelwoord'),
  politicalSummary: z.object({
    averageScore: z
      .number()
      .describe('Gemiddelde politieke score tussen -1 (links) en +1 (rechts)'),
    label: z
      .enum(['links', 'rechts', 'neutraal'])
      .describe('Overheersende politieke toon van het artikel'),
    explanation: z
      .string()
      .describe('Korte beschrijving waarom deze politieke toon is toegekend'),
  }),
})

export const analyzeTextItemSchema = z.object({
  generalSentiment: z
    .object({
      label: z
        .enum(['positief', 'negatief', 'neutraal'])
        .describe(
          'Algemene toon van deze paragraaf: positief, negatief of neutraal.',
        ),
      score: z
        .number()
        .describe(
          'Numerieke score tussen -1 (zeer negatief) en +1 (zeer positief) die de sterkte van het sentiment weergeeft.',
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
        label: z
          .enum(['positief', 'negatief', 'neutraal'])
          .describe(
            "Sentiment richting dit specifieke onderwerp of sleutelwoord. Als het onderwerp niet voorkomt, gebruik 'neutraal'.",
          ),
        score: z
          .number()
          .describe(
            'Numerieke score tussen -1 (zeer negatief) en +1 (zeer positief). Als het onderwerp niet voorkomt, gebruik 0.',
          ),
        explanation: z
          .string()
          .describe(
            'Korte uitleg (1–2 zinnen) waarom dit sentiment is toegekend.',
          ),
      }),
    )
    .describe(
      'Sentimentanalyse per onderwerp of sleutelwoord dat in de paragraaf voorkomt (of neutraal als het niet voorkomt).',
    ),

  politicalTone: z
    .object({
      label: z
        .enum(['links', 'rechts', 'neutraal'])
        .describe(
          'Politieke richting of invalshoek van de paragraaf: links, rechts of neutraal.',
        ),
      score: z
        .number()
        .describe(
          'Numerieke waarde tussen -1 (duidelijk links) en +1 (duidelijk rechts).',
        ),
      explanation: z
        .string()
        .describe(
          'Korte uitleg (1–2 zinnen) waarom deze politieke toon is toegekend.',
        ),
    })
    .describe(
      'Analyse van de politieke richting of ideologische toon van de paragraaf.',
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

    **Algemene toon** - positief, negatief of neutraal, met een score tussen -1 en +1.
    **Gericht sentiment** - bepaal voor elk van deze onderwerpen het sentiment (positief, negatief, neutraal, score tussen -1 en +1). Als een sleutelwoord niet voorkomt in de tekst, geef dan 'neutraal' en score 0.:
${keywords.map((k) => `- ${k}`).join('\n')}
    **Politieke lading** - geef aan of de tekst politiek gezien overwegend links, rechts of neutraal is.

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
              label: v.string(),
              score: v.number(),
              explanation: v.string(),
            }),
            targetedSentiment: v.record(
              v.string(),
              v.object({
                label: v.string(),
                score: v.number(),
                explanation: v.string(),
              }),
            ),
            politicalTone: v.object({
              label: v.string(),
              score: v.number(),
              explanation: v.string(),
            }),
          }),
        ),
      }),
    ),

    analysis: v.object({
      generalSummary: v.object({
        label: v.string(),
        averageScore: v.number(),
        explanation: v.string(),
      }),
      targetedSummary: v.record(
        v.string(),
        v.object({
          keyword: v.string(),
          label: v.string(),
          averageScore: v.number(),
          explanation: v.string(),
        }),
      ),
      politicalSummary: v.object({
        label: v.string(),
        averageScore: v.number(),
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
Je bent een sentimentanalist. Analyseer de paragraaf-analyses hieronder en maak een samenvatting voor het hele artikel.

BELANGRIJKE VEREISTEN:
1. Voor targetedSummary: gebruik "keyword" (niet "name"), "averageScore" (niet "score"), "label", en "explanation"
2. Bereken het gemiddelde van scores uit de paragrafen
3. Kies het meest voorkomende label

VERWACHTE OUTPUT STRUCTUUR (let op veldnamen!):
{
  "generalSummary": {
    "label": "positief" | "negatief" | "neutraal",
    "averageScore": <gemiddelde van generalSentiment.score>,
    "explanation": "..."
  },
  "targetedSummary": {
    "${article.data.keywords[0]}": {
      "keyword": "${article.data.keywords[0]}",
      "label": "positief" | "negatief" | "neutraal",
      "averageScore": <gemiddelde score voor dit keyword>,
      "explanation": "..."
    }
    // ... voor elk keyword: ${article.data.keywords.join(', ')}
  },
  "politicalSummary": {
    "label": "links" | "rechts" | "neutraal",
    "averageScore": <gemiddelde van politicalTone.score>,
    "explanation": "..."
  }
}

PARAGRAAF ANALYSES:
${JSON.stringify(
  itemsWithAnalysis
    .filter((item) => item.analysis)
    .map((item) => item.analysis),
  null,
  2,
)}
`.trim()

      console.log('Analyze full article prompt', prompt)

      try {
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
      } catch (error) {
        if (NoObjectGeneratedError.isInstance(error)) {
          console.log('NoObjectGeneratedError')
          console.log('Cause:', error.cause)
          console.log('Text:', error.text)
          console.log('Response:', error.response)
          console.log('Usage:', error.usage)
          console.log('Finish Reason:', error.finishReason)
        }
        console.error('Error analyzing article', error)
      }
    }

    return 'ok'
  },
})
