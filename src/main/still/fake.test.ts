import { runStillContract } from './contract-suite'
import { createFakeStillExporter } from './fake'

runStillContract('FakeStillExporter', {
  normal: () => createFakeStillExporter('normal'),
  hanging: () => createFakeStillExporter('hanging'),
  failing: () => createFakeStillExporter('failing'),
})
