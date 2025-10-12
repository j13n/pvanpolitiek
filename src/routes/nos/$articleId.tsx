import { Card, CardContent } from '@/components/ui/card'
import { convexQuery } from '@convex-dev/react-query'
import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { api } from 'convex/_generated/api'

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
  if (!data) {
    return <div>Article not found</div>
  }
  return (
    <main className="py-10">
      {/* Page header */}
      <div className="mx-auto max-w-3xl px-4 sm:px-6 md:flex md:items-center md:justify-between md:space-x-5 lg:max-w-7xl lg:px-8">
        <div className="flex items-center space-x-5">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {data.data?.title}
            </h1>
            <p className="text-sm font-medium text-gray-500">
              {data.data?.description}
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 grid max-w-3xl grid-cols-1 gap-6 sm:px-6 lg:max-w-7xl lg:grid-flow-col-dense lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2 lg:col-start-1">
          {/* Description list*/}
          <section aria-labelledby="applicant-information-title">
            <Card>
              <CardContent className="space-y-2 prose">
                {data.data?.items.map((item, i) => {
                  if (item.type === 'title') {
                    return (
                      <h2
                        key={i}
                        className="text-lg font-bold text-brand-secondary"
                      >
                        {item.text}
                      </h2>
                    )
                  }
                  return (
                    <p
                      key={i}
                      dangerouslySetInnerHTML={{ __html: item.text }}
                    />
                  )
                })}
              </CardContent>
            </Card>
          </section>

          {/* Comments*/}
          <section aria-labelledby="notes-title">bap</section>
        </div>

        <section
          aria-labelledby="timeline-title"
          className="lg:col-span-1 lg:col-start-3"
        >
          boom
        </section>
      </div>
    </main>
  )
}
