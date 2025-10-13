import { Badge } from '@/components/ui/badge'
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
import { GetNosArticleData } from '@/lib/types'
import { cn } from '@/lib/utils'

type ItemBiasProps = {
  item: GetNosArticleData['items'][number]
}

export function ItemBias({ item }: ItemBiasProps) {
  return (
    <div className="flex items-center gap-x-1 flex-col">
      <p className="text-xs/6 font-bold text-foreground">Kleur:</p>
      <HoverCard openDelay={300}>
        <HoverCardTrigger asChild>
          {item.analysis?.politicalBias.sentiment === 'links' ? (
            <Badge size="sm" variant="left">
              {item.analysis?.politicalBias.sentiment}
            </Badge>
          ) : item.analysis?.politicalBias.sentiment === 'rechts' ? (
            <Badge size="sm" variant="right">
              {item.analysis?.politicalBias.sentiment}
            </Badge>
          ) : (
            <Badge size="sm" variant="neutral">
              {item.analysis?.politicalBias.sentiment}
            </Badge>
          )}
        </HoverCardTrigger>
        <HoverCardContent className="w-80">
          <div className="flex justify-between gap-4">
            <div className="space-y-2">
              <h2 className="text-sm font-semibold">
                De politieke richting of ideologische toon van deze paragraaf.
              </h2>
              <h4
                className={cn(
                  'text-sm font-semibold',
                  item.analysis?.politicalBias.sentiment === 'links'
                    ? 'text-blue-500'
                    : item.analysis?.politicalBias.sentiment === 'rechts'
                      ? 'text-red-500'
                      : 'text-gray-500',
                )}
              >
                {item.analysis?.politicalBias.sentiment}
              </h4>
              <p className="text-sm">
                {item.analysis?.politicalBias.explanation}
              </p>
            </div>
          </div>
        </HoverCardContent>
      </HoverCard>
    </div>
  )
}
