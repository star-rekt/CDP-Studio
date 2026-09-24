// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=163-1760
// source=design-system/automation/runtime/components.ts
// component=GraphicUnderlineLine1
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getEnum("Color", {"Ink": "Ink", "Cream": "Cream", "Orange": "Orange", "Green": "Green"})
export default {
  example: figma.code`GraphicUnderlineLine1({
    "Color": ${JSON.stringify(p0)}
  }, {
    
  })`,
  id: "sac-graphicunderlineline1",
  imports: ["import { GraphicUnderlineLine1 } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
