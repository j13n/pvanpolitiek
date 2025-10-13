import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { convexQuery } from '@convex-dev/react-query'
import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { api } from 'convex/_generated/api'
import { ArticleSentiment } from './-components/article-sentiment'
import { ItemBias } from './-components/item-bias'
import { ItemTone } from './-components/item-tone'

export const Route = createFileRoute('/nos/$articleId')({
  component: RouteComponent,
  loader: async (opts) => {
    const { articleId } = opts.params

    await opts.context.queryClient.ensureQueryData(
      convexQuery(api.nosArticle.get, { articleId }),
    )
  },
})

function RouteComponent() {
  const { articleId } = Route.useParams()

  const { data } = useSuspenseQuery(
    convexQuery(api.nosArticle.get, { articleId }),
  )

  console.log('data', data)

  if (!data?.data) {
    return <div>Article not found</div>
  }

  return (
    <main className="py-10">
      <div className="mx-auto mt-8 grid max-w-3xl grid-cols-1 gap-6 sm:px-6 lg:max-w-7xl lg:grid-flow-col-dense lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2 lg:col-start-1">
          <section>
            <Card>
              <CardHeader>
                <div className="flex items-center space-x-5 mb-4">
                  <div>
                    <h1 className="text-2xl font-bold text-foreground">
                      {data.data?.title}
                    </h1>
                    <p className="text-base font-medium text-muted-foreground">
                      {data.data?.description}
                    </p>
                  </div>
                </div>
                {data.data.shareImageSrc && (
                  <img
                    src={data.data.shareImageSrc}
                    alt={data.data.title}
                    className="rounded-md my-4"
                  />
                )}
              </CardHeader>
              <CardContent className="grid grid-cols-4 gap-y-6">
                {data.data?.items.map((item) => {
                  if (item.type === 'title') {
                    return (
                      <>
                        <h2
                          key={`${item.id}-title`}
                          className="text-lg font-bold text-brand-secondary col-span-3"
                        >
                          {item.text}
                        </h2>
                        <div key={`${item.id}-empty`}></div>
                      </>
                    )
                  }
                  return (
                    <>
                      <p
                        key={`${item.id}-text`}
                        className="prose dark:prose-invert col-span-3"
                        dangerouslySetInnerHTML={{ __html: item.text }}
                      />
                      <div
                        key={`${item.id}-analysis`}
                        className="flex justify-end items-start"
                      >
                        <div className="flex space-x-0.5">
                          <dt className="sr-only">Analyse</dt>
                          <ItemTone item={item} />
                          <ItemBias item={item} />
                        </div>
                      </div>
                    </>
                  )
                })}
              </CardContent>
            </Card>
          </section>

          {/* Comments*/}
          {/* <section aria-labelledby="notes-title">
            <Card>
              <CardContent>
                <p>Comments</p>
              </CardContent>
            </Card>
          </section> */}
        </div>

        <section className="lg:col-span-1 lg:col-start-3">
          <Card>
            <CardContent>
              <p>Gepubliceerd op {data.data?.publishedAt}</p>
              <p>
                Algemene toon: {data.data?.analysis?.generalSummary.sentiment}
              </p>
              <p>
                Politieke vooringenomenheid:{' '}
                {data.data?.analysis?.politicalBiasSummary.sentiment}
              </p>
              {data.data && <ArticleSentiment nosArticleData={data.data} />}
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  )
}
