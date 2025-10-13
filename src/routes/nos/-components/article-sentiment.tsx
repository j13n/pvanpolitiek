import { Badge } from '@/components/ui/badge'
import { GetNosArticleData } from '@/lib/types'

type ArticleSentimentProps = {
  nosArticleData: GetNosArticleData
}

export function ArticleSentiment({ nosArticleData }: ArticleSentimentProps) {
  if (nosArticleData.analysis) {
    return (
      <div>
        <p>Algemene toon: {nosArticleData.analysis.generalSummary.label}</p>
        <p>Politieke toon: {nosArticleData.analysis.politicalSummary.label}</p>
        <div>
          Gericht sentiment:
          <ul className="list-none list-inside space-y-2">
            {Object.values(nosArticleData.analysis.targetedSummary).map(
              (item) => (
                <li key={item.keyword} className="space-x-1">
                  <Badge className="capitalize">{item.keyword}</Badge>
                  {item.label === 'positief' ? (
                    <Badge size="sm" variant="positive">
                      {item.label}
                    </Badge>
                  ) : item.label === 'negatief' ? (
                    <Badge size="sm" variant="negative">
                      {item.label}
                    </Badge>
                  ) : (
                    <Badge size="sm" variant="neutral">
                      {item.label}
                    </Badge>
                  )}{' '}
                  {item.explanation}
                </li>
              ),
            )}
          </ul>
        </div>
      </div>
    )
  }
  return null
}
