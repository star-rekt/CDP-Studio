// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-2412
// source=design-system/automation/runtime/components.ts
// component=OfferCopy
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getString("Text")
const p1 = instance.getEnum("Role", {"Prefix": "Prefix", "Suffix": "Suffix", "Qualifier": "Qualifier", "Date": "Date", "Support": "Support"})
const p2 = instance.getEnum("Tone", {"Ink": "Ink", "Cream": "Cream"})
export default {
  example: figma.code`OfferCopy({
    "Text": ${JSON.stringify(p0)},
    "Role": ${JSON.stringify(p1)},
    "Tone": ${JSON.stringify(p2)}
  }, {
    
  })`,
  id: "sac-offercopy",
  imports: ["import { OfferCopy } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
