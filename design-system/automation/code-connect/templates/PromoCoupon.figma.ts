// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-2425
// source=design-system/automation/runtime/components.ts
// component=PromoCoupon
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getString("Prefix")
const p1 = instance.getBoolean("Show prefix")
const p2 = instance.getString("Code")
const p3 = instance.getEnum("Layout", {"Inline": "Inline", "Stacked": "Stacked"})
const p4 = instance.getEnum("Tone", {"Ink": "Ink", "Cream": "Cream"})
export default {
  example: figma.code`PromoCoupon({
    "Prefix": ${JSON.stringify(p0)},
    "Show prefix": ${p1 ? 'true' : 'false'},
    "Code": ${JSON.stringify(p2)},
    "Layout": ${JSON.stringify(p3)},
    "Tone": ${JSON.stringify(p4)}
  }, {
    
  })`,
  id: "sac-promocoupon",
  imports: ["import { PromoCoupon } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
