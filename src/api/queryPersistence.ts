import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister'
import { isPersistableQuery } from './queryClient'

export const publicCachePersister = createSyncStoragePersister({
  storage: typeof window === 'undefined' ? undefined : window.localStorage,
  key: 'kedaimbo_public_query_cache_v1',
})

export const publicCacheOptions = {
  persister: publicCachePersister,
  maxAge: 10 * 60 * 1000,
  buster: 'public-v1',
  dehydrateOptions: { shouldDehydrateQuery: isPersistableQuery },
}
