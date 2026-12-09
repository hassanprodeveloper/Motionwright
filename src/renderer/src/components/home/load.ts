/** What a dashboard section needs to know about one data source. */
export type Load<T> = {
  data: T
  isLoaded: boolean
  error: string | null
  retry: () => void
}
