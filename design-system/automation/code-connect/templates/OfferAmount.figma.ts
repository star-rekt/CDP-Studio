// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=163-1422
// source=design-system/automation/runtime/components.ts
// component=OfferAmount
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getString("Value")
const p1 = instance.getString("Unit")
const p2 = instance.getBoolean("Show unit")
const p3 = instance.getEnum("Size", {"L": "L", "XL": "XL"})
const p4 = instance.getEnum("Tone", {"Ink": "Ink", "Cream": "Cream"})
export default {
  example: figma.code`OfferAmount({
    "Value": ${JSON.stringify(p0)},
    "Unit": ${JSON.stringify(p1)},
    "Show unit": ${p2 ? 'true' : 'false'},
    "Size": ${JSON.stringify(p3)},
    "Tone": ${JSON.stringify(p4)}
  }, {
    
  })`,
  id: "sac-offeramount",
  imports: ["import { OfferAmount } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
