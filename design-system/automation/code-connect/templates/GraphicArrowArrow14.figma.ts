// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=163-1675
// source=design-system/automation/runtime/components.ts
// component=GraphicArrowArrow14
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getEnum("Color", {"Ink": "Ink", "Cream": "Cream", "Orange": "Orange", "Green": "Green"})
export default {
  example: figma.code`GraphicArrowArrow14({
    "Color": ${JSON.stringify(p0)}
  }, {
    
  })`,
  id: "sac-graphicarrowarrow14",
  imports: ["import { GraphicArrowArrow14 } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
