import { Badge } from '@/components/ui/badge'
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
import { GetNosArticleData } from '@/lib/types'
import { cn } from '@/lib/utils'

type ItemToneProps = {
  item: GetNosArticleData['items'][number]
}

export function ItemTone({ item }: ItemToneProps) {
  return (
    <div className="flex items-center gap-x-1 flex-col">
      <p className="text-xs/6 font-bold text-forejground">Toon:</p>
      <HoverCard openDelay={300}>
        <HoverCardTrigger asChild>
          {item.analysis?.generalSentiment.sentiment === 'positief' ? (
            <Badge size="sm" variant="positive">
              {item.analysis?.generalSentiment.sentiment}
            </Badge>
          ) : item.analysis?.generalSentiment.sentiment === 'negatief' ? (
            <Badge size="sm" variant="negative">
              {item.analysis?.generalSentiment.sentiment}
            </Badge>
          ) : (
            <Badge size="sm" variant="neutral">
              {item.analysis?.generalSentiment.sentiment}
            </Badge>
          )}
        </HoverCardTrigger>
        <HoverCardContent className="w-80">
          <div className="flex justify-between gap-4">
            <div className="space-y-2">
              <h2 className="text-sm font-semibold">
                De toon of het sentiment van deze paragraaf.
              </h2>
              <h4
                className={cn(
                  'text-sm font-semibold',
                  item.analysis?.generalSentiment.sentiment === 'positief'
                    ? 'text-green-500'
                    : item.analysis?.generalSentiment.sentiment === 'negatief'
                      ? 'text-red-500'
                      : 'text-gray-500',
                )}
              >
                {item.analysis?.generalSentiment.sentiment}
              </h4>
              <p className="text-sm">
                {item.analysis?.generalSentiment.explanation}
              </p>
            </div>
          </div>
        </HoverCardContent>
      </HoverCard>
    </div>
  )
}
