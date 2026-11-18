import { agentworkApi } from './agentwork-api'
import { collectionsApi } from './collections-api'
import { hubsApi } from './hubs-api'
import { networkApi } from './network-api'
import { websiteScrapersApi } from './website-scrapers-api'
import { naukriApi } from './naukri-api'
import { peopleApi } from './people-api'

/** The self-contained bridges, so the preload entry stays small. */
export const extraApis = { network: networkApi, agentwork: agentworkApi, collections: collectionsApi, hubs: hubsApi, websiteScrapers: websiteScrapersApi, naukri: naukriApi, people: peopleApi }
