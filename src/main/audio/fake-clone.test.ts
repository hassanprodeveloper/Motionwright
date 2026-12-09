import { runCloneContract } from './contract-clone'
import { createFakeClone } from './fake-clone'

runCloneContract('FakeClone', createFakeClone)
