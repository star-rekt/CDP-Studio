// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=163-1704
// source=design-system/automation/runtime/components.ts
// component=GraphicArrowArrow16
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getEnum("Color", {"Ink": "Ink", "Cream": "Cream", "Orange": "Orange", "Green": "Green"})
export default {
  example: figma.code`GraphicArrowArrow16({
    "Color": ${JSON.stringify(p0)}
  }, {
    
  })`,
  id: "sac-graphicarrowarrow16",
  imports: ["import { GraphicArrowArrow16 } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
