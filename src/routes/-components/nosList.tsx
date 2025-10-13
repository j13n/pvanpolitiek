import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { GetNosArticleList } from '@/lib/types'
import { Link } from '@tanstack/react-router'
import { format } from 'date-fns'
import { nl } from 'date-fns/locale'
import { CalendarDaysIcon } from 'lucide-react'

const categoryColors = {
  binnenland: {
    bg: 'bg-[#FFD6C2]',
    text: 'text-gray-700',
  },
  buitenland: {
    bg: 'bg-[#D8C0D0]',
    text: 'text-gray-700',
  },
  regio: {
    bg: 'bg-[#C8E5DD]',
    text: 'text-gray-700',
  },
  opmerkelijk: {
    bg: 'bg-[#E7ECEF]',
    text: 'text-gray-700',
  },
  politiek: {
    bg: 'bg-[#C5C7E7]',
    text: 'text-gray-700',
  },
  economie: {
    bg: 'bg-[#CDE8F4]',
    text: 'text-gray-700',
  },
  'cultuur-en-media': {
    bg: 'bg-[#F4EEA9]',
    text: 'text-gray-700',
  },
  nieuws: {
    bg: 'bg-[#C0C999]',
    text: 'text-gray-700',
  },
} as const

export function NosList({ articles }: { articles: GetNosArticleList }) {
  return (
    <ul role="list" className="divide-y divide-gray-100 dark:divide-white/5">
      {articles ? (
        articles.map((article) => (
          <li
            key={article._id}
            className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-5 sm:flex-nowrap"
          >
            <div>
              <p className="text-sm/6 font-semibold text-gray-900 dark:text-white">
                <Link
                  to={`/nos/$articleId`}
                  params={{ articleId: article._id }}
                  className="hover:underline"
                >
                  {article.data.title}
                </Link>
              </p>
              <div className="mt-1 flex items-center gap-x-2 text-xs/5 text-gray-700">
                <div className="flex items-center gap-x-1">
                  {article.data.categories?.map((category) => {
                    return (
                      <p
                        className="rounded-lg px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ring-gray-700/60"
                        key={category.name}
                      >
                        {category.label}
                      </p>
                    )
                  })}

                  {/* {article.categories.map((category) => {
                    const categoryKey =
                      category.name in categoryColors
                        ? (category.name as keyof typeof categoryColors)
                        : null
                    const colors = categoryKey
                      ? categoryColors[categoryKey]
                      : {
                          bg: 'bg-[#C6D8FF]',
                          text: 'text-black',
                        }
                    return (
                      <p
                        key={category.name}
                        className={cn(
                          colors.bg,
                          colors.text,
                          'rounded-lg px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ring-gray-700/60',
                        )}
                      >
                        {category.label}
                      </p>
                    )
                  })} */}
                </div>
                <svg viewBox="0 0 2 2" className="size-0.5 fill-current">
                  <circle r={1} cx={1} cy={1} />
                </svg>
                <p className="flex items-center gap-x-1">
                  <CalendarDaysIcon className="size-4" />
                  <time dateTime={article.data.publishedAt}>
                    {article.data.publishedAt &&
                      format(
                        new Date(article.data.publishedAt),
                        'dd MMMM yyyy HH:mm',
                        {
                          locale: nl,
                        },
                      )}
                  </time>
                </p>
              </div>
            </div>
            <dl className="flex w-full flex-none justify-between gap-x-8 sm:w-auto">
              <div className="flex space-x-0.5">
                <dt className="sr-only">Analyse</dt>
                <div className="flex items-center gap-x-1 flex-col">
                  <p className="text-xs/6 font-bold text-gray-700">Toon:</p>
                  {article.data.analysis?.generalSummary.label ===
                  'positief' ? (
                    <Badge size="sm" variant="positive">
                      {article.data.analysis?.generalSummary.label}
                    </Badge>
                  ) : article.data.analysis?.generalSummary.label ===
                    'negatief' ? (
                    <Badge size="sm" variant="negative">
                      {article.data.analysis?.generalSummary.label}
                    </Badge>
                  ) : (
                    <Badge size="sm" variant="neutral">
                      {article.data.analysis?.generalSummary.label}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-x-1 flex-col">
                  <p className="text-xs/6 font-bold text-gray-700">Kleur:</p>
                  {article.data.analysis?.politicalSummary.label === 'links' ? (
                    <Badge size="sm" variant="left">
                      {article.data.analysis?.politicalSummary.label}
                    </Badge>
                  ) : article.data.analysis?.politicalSummary.label ===
                    'rechts' ? (
                    <Badge size="sm" variant="right">
                      {article.data.analysis?.politicalSummary.label}
                    </Badge>
                  ) : (
                    <Badge size="sm" variant="neutral">
                      {article.data.analysis?.politicalSummary.label}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex w-16 gap-x-2.5">
                <dt>
                  <span className="sr-only">Total comments</span>
                  {/* {article.status === 'resolved' ? (
                      <CheckCircleIcon aria-hidden="true" className="size-6 text-gray-400 dark:text-gray-500" />
                    ) : (
                      <ChatBubbleLeftIcon aria-hidden="true" className="size-6 text-gray-400 dark:text-gray-500" />
                    )} */}
                </dt>
                {/* <dd className="text-sm/6 text-gray-900 dark:text-white">{discussion.totalComments}</dd> */}
              </div>
            </dl>
          </li>
        ))
      ) : (
        <div className="flex items-center space-x-4">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-[250px]" />
            <Skeleton className="h-4 w-[200px]" />
          </div>
        </div>
      )}
    </ul>
  )
}
