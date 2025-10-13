import { createFileRoute } from '@tanstack/react-router'

import { P } from '@/components/custom/p'
import { convexQuery } from '@convex-dev/react-query'
import { useSuspenseQuery } from '@tanstack/react-query'
import { api } from 'convex/_generated/api'
import { BgEffect1 } from './-components/bg-effect1'
import { BgEffect2 } from './-components/bg-effect2'
import { NosList } from './-components/nosList'
import { VoteResultList } from './-components/voteResultList'

export const Route = createFileRoute('/')({
  component: App,
  loader: async (opts) => {
    await opts.context.queryClient.ensureQueryData(
      convexQuery(api.nosArticle.list, {}),
    )
  },
})

function App() {
  const { data } = useSuspenseQuery(convexQuery(api.nosArticle.list, {}))
  return (
    <div className="max-w-7xl mx-auto py-10 lg:py-12">
      <div className="relative isolate  space-y-10 lg:space-y-12">
        {/* Content */}
        <div className="flex flex-col items-center justify-center">
          <P />
          <h1 className="text-balance text-6xl font-semibold tracking-tight text-gray-900 sm:text-7xl dark:text-white font-serif">
            van Politiek
          </h1>
          <p className="mt-2 text-pretty text-lg font-medium text-gray-500 sm:text-xl/8 dark:text-gray-400">
            Houdt Nederlandse en Europese politiek aan het licht.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <VoteResultList />
          {/* Nos table */}
          <NosList articles={data} />
        </div>

        {/* Background effects */}
        <BgEffect1 />
        <BgEffect2 />
      </div>
    </div>
  )
}
