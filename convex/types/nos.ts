type Bios = {
  id: string
  name: string
  description: string
  imagesByRatio: any
  socials: {
    label: string
    type: string
    href: string
  }[]
}

export type NosArticleData = {
  id: number
  bios: Bios[]
  type: string
  keywords: string[]
  title: string
  description: string
  pills: any[] // May need to define Pill type if you have examples
  publishedAt: string
  modifiedAt: string
  shareImageSrc: string
  items: ArticleItem[]
  categories: Category[]
  collections: any[]
  systemTag: string | null
  owner: string
  supplyChannelName: string
  image: ArticleImage
  sterAdUrl: string
  banners: any | null
  url: string
}

type ArticleItem =
  | TextItem
  | ImageItem
  | VideoItem
  | LinkContainerItem
  | TitleItem

type TitleItem = {
  id: string
  type: 'title'
  title: string
}

export type TextItem = {
  id: string
  type: 'text'
  text: string
}

type ImageItem = {
  id: string
  type: 'image'
  image: ImageData
}

type VideoItem = {
  id: string
  hasCoreId: boolean
  type: 'video'
  title: string
  geoprotection: boolean
  description: string
  imagesByRatio: ImagesByRatio
  source: VideoSource
  adConfig: string
  duration: string
}

type LinkContainerItem = {
  id: string
  type: 'link_container'
  items: InternalLinkItem[]
}

type InternalLinkItem = {
  type: 'internal_link'
  item: RelatedArticle
}

type RelatedArticle = {
  id: number
  title: string
  systemTag: string | null
  imagesByRatio: ImagesByRatio
  type: string
  description: string
  owner: string
  collections: any[]
  publishedAt: string
  modifiedAt: string
}

type ImageData = {
  imagesByRatio: ImagesByRatio
  description: string
  copyright: string
  sizes: string
  display?: string
}

type ImagesByRatio = {
  '4:3'?: ImageSize[]
  '16:9'?: ImageSize[]
}

type ImageSize = {
  width: number
  height: number
  url: {
    jpg: string
  }
}

type VideoSource = {
  aspectRatio: string
  url: string
  mimetype: string
}

type Category = {
  name: string
  label: string
  mainCategory: string
}

type ArticleImage = {
  id: string
  type: 'image'
  image: ImageData
}
