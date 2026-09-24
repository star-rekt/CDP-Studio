// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=172-2434
// source=design-system/automation/runtime/components.ts
// component=PromoUrgency
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getString("Label")
const p1 = instance.getEnum("Treatment", {"PlainInk": "PlainInk", "PlainCream": "PlainCream", "OrangeRibbon": "OrangeRibbon", "GreenRibbon": "GreenRibbon"})
export default {
  example: figma.code`PromoUrgency({
    "Label": ${JSON.stringify(p0)},
    "Treatment": ${JSON.stringify(p1)}
  }, {
    
  })`,
  id: "sac-promourgency",
  imports: ["import { PromoUrgency } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
