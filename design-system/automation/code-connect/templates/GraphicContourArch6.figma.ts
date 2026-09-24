// url=https://www.figma.com/design/ioB3sP8LwBiTUPQN7jlF81/Figma_Automation_tests?node-id=163-1985
// source=design-system/automation/runtime/components.ts
// component=GraphicContourArch6
import figma from 'figma'
const instance = figma.selectedInstance
const p0 = instance.getEnum("Color", {"Ink": "Ink", "Cream": "Cream", "Orange": "Orange", "Green": "Green"})
export default {
  example: figma.code`GraphicContourArch6({
    "Color": ${JSON.stringify(p0)}
  }, {
    
  })`,
  id: "sac-graphiccontourarch6",
  imports: ["import { GraphicContourArch6 } from \"./design-system/automation/runtime/components\";"],
  metadata: { nestable: true }
}
