import { api } from 'convex/_generated/api'
import { FunctionReturnType } from 'convex/server'

export type GetNosArticleList = NonNullable<
  FunctionReturnType<typeof api.nosArticle.list>
>
export type GetNosArticle = NonNullable<
  FunctionReturnType<typeof api.nosArticle.get>
>
export type GetNosArticleData = NonNullable<GetNosArticle['data']>
