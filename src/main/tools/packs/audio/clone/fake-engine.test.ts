import { runCloneContract } from './contract'
import { createFakeClone } from './fake-engine'

runCloneContract('FakeClone', createFakeClone)
